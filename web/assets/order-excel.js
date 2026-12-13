// Sipariş belgesi yalnızca tarayıcıda işlenir.
(() => {
  const MAX_ROWS = 2000;
  const header = 'Ürün Kodu\tÜrün Adı\tAdet\tBirim Fiyat\tBirim';
  let loading;
  function spreadsheet() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (!loading) loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
      script.onload = () => window.XLSX ? resolve(window.XLSX) : reject(new Error('Excel okuyucu başlatılamadı.'));
      script.onerror = () => { script.remove(); reject(new Error('Excel okuyucu yüklenemedi. Bağlantını kontrol et veya hücreleri yapıştır.')); };
      document.head.append(script);
    }).catch((error) => { loading = null; throw error; });
    return loading;
  }
  const key = (value) => String(value ?? '').toLocaleLowerCase('tr')
    .normalize('NFKD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/[^a-z0-9]/g, '');
  const fields = {
    code: ['kod', 'urunkodu', 'stokkodu', 'sku', 'barkod', 'barcode', 'itemcode', 'productcode', 'code'],
    name: ['ad', 'urun', 'urunadi', 'aciklama', 'product', 'productname', 'description', 'name'],
    qty: ['adet', 'miktar', 'siparisadedi', 'quantity', 'qty', 'koliadedi'],
    price: ['fiyat', 'birimfiyat', 'birimfiyati', 'unitprice', 'price'],
    unit: ['birim', 'unit', 'olcubirimi'],
  };

  function readRows(rows) {
    let headerIndex = -1, columns;
    for (let i = 0; i < Math.min(20, rows.length); i++) {
      const headings = rows[i].map(key);
      const found = Object.fromEntries(Object.entries(fields).map(([field, aliases]) =>
        [field, headings.findIndex((heading) => aliases.includes(heading))]));
      if (found.qty >= 0 && (found.code >= 0 || found.name >= 0)) {
        columns = found;
        headerIndex = i;
        break;
      }
    }
    if (!columns) return [];
    const tidy = (value) => String(value ?? '').replace(/[\r\n\t]/g, ' ').trim();
    const result = [];
    for (const row of rows.slice(headerIndex + 1)) {
      const [code, name, qty, price, unit] = ['code', 'name', 'qty', 'price', 'unit'].map((field) => tidy(row[columns[field]]));
      if (!code && !name) continue;
      const caseColumn = key(rows[headerIndex][columns.qty]) === 'koliadedi';
      result.push([code, name, qty, price, caseColumn ? 'koli' : unit].join('\t'));
    }
    return result;
  }

  function fileControl(id) {
    return '<label class="btn sm" for="' + id + '">Excel yükle (.xlsx)</label>' +
      '<input type="file" class="calfa-excel-input" id="' + id + '" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="Excel yükle (.xlsx)" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">' +
      '<select aria-label="Excel çalışma sayfası" data-excel-sheet="' + id + '" hidden></select><span class="pn-sm muted" role="status" data-excel-status="' + id + '"></span>';
  }

  function bind(root, id, apply, notify) {
    const input = root.querySelector('#' + id);
    if (!input) return;
    const select = root.querySelector('[data-excel-sheet="' + id + '"]');
    const status = root.querySelector('[data-excel-status="' + id + '"]');
    let sheets = [];
    let revision = 0;
    input.addEventListener('focus', () => input.previousElementSibling?.classList.add('pri'));
    input.addEventListener('blur', () => input.previousElementSibling?.classList.remove('pri'));
    function choose(index) {
      const sheet = sheets[index];
      if (!sheet) return;
      apply([header, ...sheet.rows].join('\n'));
      status.textContent = sheet.name + ' · ' + sheet.rows.length + ' satır hazır.';
    }
    select.addEventListener('change', () => choose(Number(select.value)));
    input.addEventListener('change', async () => {
      const file = input.files[0];
      input.value = '';
      if (!file) return;
      const request = ++revision;
      sheets = [];
      select.hidden = true;
      status.textContent = 'Excel okunuyor…';
      try {
        if (!/\.xlsx$/i.test(file.name) || file.size > 2000000) throw new Error('2 MB veya daha küçük bir .xlsx dosyası seç.');
        const [XLSX, bytes] = await Promise.all([spreadsheet(), file.arrayBuffer()]);
        const book = XLSX.read(bytes, { cellFormula: false, sheetRows: MAX_ROWS + 21 });
        const all = book.SheetNames.map((name) => {
          const sheet = book.Sheets[name];
          const range = sheet['!fullref'] || sheet['!ref'];
          if (range) {
            const span = XLSX.utils.decode_range(range);
            if (span.e.r - span.s.r + 1 > MAX_ROWS + 20 || span.e.c - span.s.c + 1 > 100) {
              return { name, rows: [], large: true };
            }
          }
          return { name, rows: readRows(XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' })) };
        });
        if (request !== revision || !input.isConnected) return;
        sheets = all.filter((sheet) => sheet.rows.length && sheet.rows.length <= MAX_ROWS);
        if (!sheets.length) throw new Error(all.some((sheet) => sheet.large || sheet.rows.length > MAX_ROWS) ?
          'Dosyayı en çok 2.000 ürün satırı ve 100 sütun içeren sayfalara böl.' :
          'Adet ile birlikte Ürün Kodu, Barkod veya Ürün Adı başlığı olan bir sayfa bulunamadı.');
        select.replaceChildren(...sheets.map((sheet, index) => new Option(sheet.name, String(index))));
        select.hidden = sheets.length < 2;
        choose(0);
      } catch (error) {
        if (request !== revision || !input.isConnected) return;
        status.textContent = error.message || 'Excel okunamadı.';
        notify(status.textContent, true);
      }
    });
  }
  async function downloadSample() {
    const XLSX = await spreadsheet();
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([
      header.split('\t'), ['K-10', 'Koli bandı', 25, 40, 'adet'],
      ['S-20', 'Streç film', 1, 120, 'koli'], ['MK-07B', 'Mukavva kutu beyaz küçük', 10, 8, 'adet'],
    ]), 'Sipariş');
    XLSX.writeFile(book, 'ornek-bayi-siparisi.xlsx');
  }
  window.CALFA_ORDER_EXCEL = { fileControl, bind, readRows, downloadSample };
})();
