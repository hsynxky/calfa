// Mağaza bazlı haftalık raporlar. Arşivdeki hesap sonuçları sonradan değişmez.
(() => {
  const P = window.CALFA_PANEL, W = window.CALFA_WEEK;
  if (!P || !W) return;
  const { sb, S, view, esc, kpi, headNo, toast, VIEWS, profit, finSigned } = P;
  const title = 'Haftalık İşletme Raporu';
  const kit = {
    section: (label, content) => '<section class="pn-card"><h2>' + esc(label) + '</h2>' + content + '</section>',
    kpis: (cards) => '<div class="pn-kpis">' + cards.map(([label, value, hint]) => kpi(esc(label), esc(value), esc(hint))).join('') + '</div>',
    table: (head, rows) => rows.length ? '<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr>' +
      head.map((cell) => '<th scope="col">' + esc(cell) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((row) => '<tr>' + row.map((cell) => '<td>' + esc(cell) + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div>' : '<p class="pn-p">Bu bölümde kayıt yok.</p>',
  };
  const tables = [
    ['order_lines', 'order_date', ['line_key'], 'line_key,order_number,package_id,order_date,status,barcode,product_name,qty,gross,seller_discount,revenue,commission,vat_rate,cargo_provider'],
    ['claims', 'claim_date', ['item_id'], 'item_id,claim_id,reason'],
    ['settlements', 'tx_date', ['tx_type', 'tx_id'], 'tx_id,tx_type,tx_date,kind,credit,debt,description,seller_revenue,commission_amount'],
    ['questions', 'asked_at', ['id'], 'id,asked_at,drafts(sent_at)'],
    ['variants', null, ['barcode'], 'barcode,title,stock,cost,commission,vat_rate,cargo_cost,other_cost'],
  ];
  const PAGE = 500;
  let chosenWeek = '', chosenStore = '';
  async function read(query) {
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }
  async function page(query) {
    let data = [], next;
    do {
      next = await read(query().range(data.length, data.length + PAGE - 1));
      data = data.concat(next);
    } while (next.length === PAGE);
    return data;
  }
  function byWeek(store, day, [table, field, keys, columns]) {
    return page(() => {
      let q = sb.from(table).select(columns).eq('store_id', store.id);
      if (field) q = q.gte(field, W.iso(W.start(day))).lt(field, W.iso(W.start(W.step(day, 1))));
      for (const key of keys) q = q.order(key);
      return q;
    });
  }
  function covers(rows, synced, day) {
    const ms = Date.parse(synced);
    const knownWindow = Number.isFinite(ms) && W.start(day) >= ms - 30 * 86400000 &&
      W.start(W.step(day, 1)) <= ms;
    return rows.length || knownWindow ? synced : null;
  }
  async function dates(store, archived) {
    const results = await Promise.all(tables.filter(([, field]) => field).map(async ([table, field]) => {
      const base = () => sb.from(table).select(field).eq('store_id', store.id);
      const [first, last] = await Promise.all([
        read(base().order(field).limit(1)),
        read(base().order(field, { ascending: false }).limit(1)),
      ]);
      return [Date.parse(first[0]?.[field]), Date.parse(last[0]?.[field])];
    }));
    const found = new Set(archived.filter((r) => r.store_id === store.id).map((r) => r.week_start));
    const now = W.monday(Date.now());
    // Depodaki ilk ve son kayıt arasındaki her hafta seçilebilir; eksik veri raporda ayrıca gösterilir.
    const ends = results.flat().filter(Number.isFinite);
    if (ends.length) {
      const first = W.monday(Math.min(...ends)), last = W.monday(Math.max(...ends));
      for (let day = last; day >= first; day = W.step(day, -1)) {
        if (day < now) found.add(day);
      }
    }
    if (store.orders_synced_at || store.finance_synced_at) found.add(W.step(now, -1));
    return [...found];
  }
  async function calculate(store, week, variants) {
    const [lines, claims, finance, questions, products] = await Promise.all([
      ...tables.slice(0, 4).map((table) => byWeek(store, week, table)), variants,
    ]);
    if (!(lines.length || claims.length || finance.length || questions.length ||
      covers(lines, store.orders_synced_at, week) || covers(finance, store.finance_synced_at, week))) return null;
    const report = W.summarize({ id: store.id, name: store.name, lines, claims, finance, questions, variants: products,
      financeSynced: covers(finance, store.finance_synced_at, week), ordersSynced: covers(lines, store.orders_synced_at, week) }, profit, finSigned);
    report.expenses = window.CalfaExpenses.totals(await window.CalfaExpenses.fetchRows(P,store.id,week));
    if(week===W.step(W.monday(Date.now()),-1)){
      const stock=new Map(products.map(p=>[p.barcode,p.stock]));
      if(report.products.every(p=>Number.isFinite(stock.get(p.code)))){
        report.stockCount=report.products.length;
        report.stockReady=report.products.filter(p=>stock.get(p.code)>=p.qty).length;
      }
    }
    try{
      const answers=await page(()=>sb.from('biz_records').select('id,data').eq('store_id',store.id).eq('kind','nps_reply')
        .gte('created_at',W.iso(W.start(week))).lt('created_at',W.iso(W.start(W.step(week,1)))).order('id'));
      const scores=answers.map(r=>r.data?.score).filter(v=>Number.isInteger(v)&&v>=0&&v<=10);
      report.surveyCount=scores.length;
      report.surveySum=scores.reduce((sum,v)=>sum+v,0);
    }catch{report.surveyCount=null;report.surveySum=null}
    return report;
  }
  function options(values, selected) {
    return values.map(([value, label]) => '<option value="' + esc(value) + '"' +
      (value === selected ? ' selected' : '') + '>' + esc(label) + '</option>').join('');
  }
  async function showReport() {
    const stores = S.stores.filter((s) => s.owner_id === S.user?.id && s.connected_at && s.marketplace === 'trendyol');
    view.innerHTML = headNo(title, 'Pazartesi–pazar döneminde her mağazanın satış, kargo, hakediş ve kârını incele.');
    const root = document.createElement('div');
    view.append(root);
    if (!stores.length) {
      root.innerHTML = kit.section('Bağlı mağaza gerekli', '<p class="pn-p">İşletme raporu mağaza sahibine açıktır. Örnek raporu demo panelde inceleyebilirsin.</p><a class="btn" href="dashboard.html#rapor-arsivi">Demo raporu aç</a>');
      return;
    }
    root.textContent = 'Rapor haftaları yükleniyor…';
    try {
      const ids = stores.map((s) => s.id);
      const index = await page(() => sb.from('weekly_reports').select('store_id,week_start').in('store_id', ids).order('store_id').order('week_start'));
      const allDates = await Promise.all(stores.map((store) => dates(store, index)));
      if (!root.isConnected) return;
      const storeWeeks = new Map(stores.map((store, i) => [store.id, allDates[i]]));
      const weeks = [...new Set(allDates.flat())].sort().reverse();
      if (!weeks.length) {
        root.innerHTML = kit.section('Rapor oluşturmak için veri gerekli', '<p class="pn-p">Mağazanın siparişlerini ve cari hesap ekstresini ilk kez güncelledikten sonra haftaları burada seçebilirsin.</p><a class="btn" href="#hakedis">Hakediş kontrolünü aç</a>');
        return;
      }
      if (!weeks.includes(chosenWeek)) chosenWeek = weeks[0];
      if (!ids.includes(chosenStore)) chosenStore = '';
      root.innerHTML = '<section class="pn-card"><div class="pn-row pn-tools" style="flex-wrap:wrap">' +
        '<label>Rapor haftası <select id="wr-week">' + options(weeks.map((w) => [w, W.weekLabel(w)]), chosenWeek) + '</select></label>' +
        '<label>Mağaza <select id="wr-store">' + options([['', 'Tüm mağazalar'], ...stores.map((s) => [s.id, s.name])], chosenStore) + '</select></label>' +
        '<button class="btn sm" type="button" id="wr-save" disabled>Bu haftayı arşivle</button>' +
        '<button class="btn sm" type="button" id="wr-print" disabled>Yazdır / PDF</button></div><p class="pn-sm" id="wr-state" role="status"></p></section><div class="pn-report" id="wr-body"></div>';
      const weekSelect = root.querySelector('#wr-week'), storeSelect = root.querySelector('#wr-store');
      const info = root.querySelector('#wr-state'), body = root.querySelector('#wr-body');
      const save = root.querySelector('#wr-save'), print = root.querySelector('#wr-print');
      let request = 0;
      const variants = new Map();
      const productData = (s) => {
        if (!variants.has(s.id)) variants.set(s.id, byWeek(s, chosenWeek, tables[4]).catch((error) => {
          variants.delete(s.id);
          throw error;
        }));
        return variants.get(s.id);
      };
      async function fetchWeek(day, list) {
        if (!list.length) return [];
        const snapshots = await read(sb.from('weekly_reports').select('store_id,report,created_at').eq('week_start', day).in('store_id', list.map((s) => s.id)));
        const saved = new Map(snapshots.map((r) => [r.store_id, r]));
        const output = await Promise.all(list.map(async (s) => {
          const cached = saved.get(s.id);
          if (cached) return { ...cached.report, id: s.id, name: s.name, archivedAt: cached.created_at };
          if (!storeWeeks.get(s.id).includes(day)) return null;
          return calculate(s, day, productData(s));
        }));
        return output.filter(Boolean);
      }
      async function render() {
        const turn = ++request;
        const week = chosenWeek = weekSelect.value;
        chosenStore = storeSelect.value;
        const list = stores.filter((s) => !chosenStore || s.id === chosenStore);
        body.replaceChildren();
        info.textContent = 'Haftalık rapor hazırlanıyor…';
        save.disabled = print.disabled = true;
        save.onclick = null;
        try {
          const [current, prior] = await Promise.all([fetchWeek(week, list), fetchWeek(W.step(week, -1), list)]);
          if (!root.isConnected || turn !== request) return;
          const fresh = current.filter((s) => !s.archivedAt);
          for(const s of fresh){
            const baseline=prior.find(p=>p.id===s.id&&p.ordersSynced);
            s.healthBaseline=baseline?.revenue??null;
          }
          info.textContent = !current.length ? 'Bu hafta için kayıt bulunamadı.' :
            fresh.length ? 'Taslak · ' + fresh.length + ' mağazanın raporu henüz arşivlenmedi. Arşivlenen hesap sonuçları sabit kalır.' :
              'Arşiv · ' + current.length + ' mağazanın kayıtlı haftalık raporu.';
          body.innerHTML = '<h2>' + esc(W.weekLabel(week)) + '</h2>' + W.sections(current, prior, kit);
          save.disabled = !fresh.length;
          print.disabled = !current.length;
          print.onclick = () => window.print();
          save.onclick = async () => {
            save.disabled = true;
            try {
              const rows = fresh.map((s) => ({ store_id: s.id, week_start: week, report: s }));
              const { error } = await sb.from('weekly_reports').upsert(rows, { onConflict: 'store_id,week_start', ignoreDuplicates: true });
              if (error) throw error;
              if (root.isConnected && turn === request) {
                toast('Haftalık rapor arşive kaydedildi.');
                await render();
              }
            } catch (error) {
              if (root.isConnected && turn === request) {
                toast('Rapor kaydedilemedi: ' + error.message, true);
                save.disabled = false;
              }
            }
          };
        } catch (error) {
          if (root.isConnected && turn === request) info.textContent = 'Rapor okunamadı: ' + error.message;
        }
      }
      weekSelect.addEventListener('change', render);
      storeSelect.addEventListener('change', render);
      await render();
    } catch (error) {
      if (root.isConnected) root.textContent = 'Rapor arşivi açılamadı: ' + error.message;
    }
  }
  VIEWS['rapor-arsivi'] = showReport;
  if (location.hash === '#rapor-arsivi' && S.user && document.querySelector('#shell')?.hidden === false) P.route();
})();
