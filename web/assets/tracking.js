(() => {
  const config = {
    teslimtakip: ['Tedarikçi siparişleri', 'Tedarikçi', 'Ürün ve sipariş no.', 'Sipariş adedi', 'Teslim tarihi', 'Teslim al', 'Teslim alınan'],
    tahsilat: ['Tahsilat takibi', 'Müşteri', 'İş veya fatura no.', 'Alacak (TL)', 'Vade', 'Tahsilat ekle', 'Tahsil edilen']
  };
  const today = (offset = 0) => new Date(Date.now() + 10800000 + offset * 86400000).toISOString().slice(0, 10);
  const date = (d) => d.split('-').reverse().join('.');
  const sample = {
    teslimtakip: [['Örnek Ambalaj','Kraft kutu · S-26',500,320,-2],['Örnek Tekstil','Lacivert havlu · S-27',120,0,3],['Örnek Cam','Cam vazo · S-25',60,60,-4]],
    tahsilat: [['Örnek Atölye','Vitrin tasarımı · F-41',18500,8000,-3],['Örnek Mobilya','Ürün çekimi · F-42',7200,0,2],['Örnek Ev','Kurulum · F-40',4800,4800,-1]]
  };
  function nav() {
    const anchor = document.querySelector('.sb-nav [data-v="nakit"]');
    if (!anchor || document.querySelector('.sb-nav [data-v="teslimtakip"]')) return;
    for (const [key, labels] of Object.entries(config).reverse()) {
      const link = anchor.cloneNode(true);
      link.removeAttribute('data-m');
      link.removeAttribute('aria-current');
      link.hidden = false;
      link.href = '#' + key;
      link.dataset.v = key;
      link.querySelector('span').textContent = labels[0];
      anchor.after(link);
    }
  }
  function install(app, demo) {
    nav();
    const style = document.createElement('style');
    style.textContent = '[data-track] summary{color:#14532d;font-weight:600}[data-track] form{display:flex;flex-wrap:wrap;gap:12px;align-items:end}[data-track] label{display:grid;gap:5px;font-size:13px}[data-track] input,[data-track] select{border:1px solid var(--line,#cddad1);border-radius:9px;padding:9px;background:white;font:inherit;color:inherit;max-width:100%}[data-track] table{width:100%;border-collapse:collapse}[data-track] td,[data-track] th{padding:12px 9px;border-bottom:1px solid var(--line,#eee);text-align:left;white-space:nowrap}[data-track] h2{font-size:18px;margin:0 0 12px}[data-track] .bad{color:#982d20}[data-track] .ok{color:#14532d}[data-track] .box{margin:18px 0;padding:20px}[data-track] .filters{margin-bottom:12px}';
    document.head.append(style);
    const { view, esc, toast } = app;
    const views = demo ? app.V : app.VIEWS;
    for (const [key, labels] of Object.entries(config)) {
      const [title, party, description, totalLabel, dueLabel, action, progress] = labels;
      const cash = key === 'tahsilat';
      const scale = cash ? 100 : 1;
      const kind = cash ? 'receivable' : 'supply_order';
      const unit = (value) => (value / scale).toLocaleString('tr-TR', {minimumFractionDigits:cash ? 2 : 0}) + (cash ? ' TL' : ' adet');
      const paid = (row) => row.data.events.reduce((sum, event) => sum + event.amount, 0);
      const remaining = (row) => row.data.total - paid(row);
      const late = (row) => remaining(row) > 0 && row.data.due < today();
      const section = (heading, body) => '<section class="' + (demo ? 'box' : 'pn-card') + '"><h2>' + heading + '</h2>' + body + '</section>';
      const input = (label, name, attrs = 'maxlength="110"') => '<label class="lbl-in">' + label + '<input required name="' + name + '" ' + attrs + '></label>';
      const amountInput = (label, max = 999999999) => input(label,'amount','type="number" min="' + 1/scale + '" step="' + 1/scale + '" max="' + max + '"');
      const button = (label) => '<button type="submit" class="btn pri sm">' + label + '</button>';
      const heading = '<div class="' + (demo ? 'vh' : 'pn-head') + '"><h1 class="pn-h">' + title + '</h1></div>';
      const formClass = demo ? 'filters' : 'pn-form pn-row';
      let rows = [], filter = 'all', store, busy = false;
      function draw() {
        const open = rows.filter(remaining);
        const sum = (items) => unit(items.reduce((s,r) => s + remaining(r),0));
        const overdue = open.filter(late);
        const cards = [['Açık kayıt',open.length,'Kısmi işlemler dahil'],[cash ? 'Kalan alacak' : 'Beklenen ürün',sum(open),'Toplam bakiye'],['Geciken',sum(overdue),overdue.length + ' kayıt'],['Tamamlanan',rows.length-open.length,'Tüm dönemler']];
        const selected = rows.filter((r) => filter === 'all' || (filter === 'late' ? late(r) : filter === 'open' ? remaining(r) : !remaining(r)));
        const write = demo || app.canWrite();
        const status = (r) => !remaining(r) ? 'Tamamlandı' : late(r) ? 'Gecikti' : paid(r) ? 'Kısmi' : 'Bekliyor';
        const list = selected.map((r) => {
          const d = r.data;
          const events = d.events.map((e) => '<li>' + date(e.day) + ' · ' + unit(e.amount) + '</li>').join('');
          const record = write && remaining(r) ? '<form class="' + formClass + '" data-track-id="' + esc(r.id) + '">' + amountInput(progress, remaining(r)/scale) + button(action) + '</form>' : '';
          return '<tr><td><b>' + esc(r.title) + '</b><br>' + esc(d.ref) + (!cash&&d.sku?'<br>'+esc(d.sku)+' · '+(d.unitCents/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'}):'') + '</td><td>' + date(d.due) + '</td><td>' + unit(d.total) + '</td><td>' + unit(paid(r)) + '</td><td><b>' + unit(remaining(r)) + '</b></td><td><span class="pn-tag ' + (late(r) ? 'bad' : remaining(r) ? 'wait' : 'ok') + '">' + status(r) + '</span></td><td><details><summary style="cursor:pointer">' + (record ? action + ' / ' : '') + 'Geçmiş</summary><ul>' + events + '</ul>' + record + '</details></td></tr>';
        }).join('');
        const table = '<div class="pn-tbl-w" style="overflow:auto"><table class="pn-tbl"><thead><tr>' + [party,dueLabel,totalLabel,progress,'Kalan','Durum','İşlemler'].map(x=>'<th>' + x + '</th>').join('') + '</tr></thead><tbody>' + list + '</tbody></table></div>';
        const controls = '<div class="filters pn-row"><label>Durum <select data-track-filter>' + [['all','Tümü'],['open','Açık'],['late','Geciken'],['done','Tamamlanan']].map(([value,label])=>'<option value="' + value + '"' + (value === filter ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label></div>';
        const create = '<form class="' + formClass + '" style="flex-wrap:wrap" data-track-id="">' + input(party,'party') + input(description,'ref') + amountInput(totalLabel) + input(dueLabel,'due','type="date" value="' + today() + '"') + (cash?'':'<label class="lbl-in">Ürün kodu (isteğe bağlı)<input name="sku" maxlength="70"></label><label class="lbl-in">Birim fiyat (TL, isteğe bağlı)<input name="unitPrice" type="number" min="0.01" max="999999999" step="0.01"></label>') + button('Kaydet') + '</form>' + (cash?'':'<a href="#kiyas">Tedarikçi Performans Karnesi →</a>');
        return '<div data-track="' + key + '">' + heading + (demo ? '<p>Örnek kayıtlar · Değişiklikler bu tarayıcıda saklanır.</p>' : '') +
          (demo ? app.cards(cards) : '<div class="pn-kpis">' + cards.map(c=>app.kpi(...c)).join('') + '</div>') +
          (write ? section(cash ? 'Yeni alacak' : 'Yeni sipariş',create) : '') +
          (cash?'':'<p><a href="#kalite">Teslimatları kalite kontrolünde incele →</a></p>')+section('Kayıtlar',controls + (list ? table : '<p>Bu görünümde kayıt yok.</p>')) + '</div>';
      }
      function refresh() {
        rows.sort((a,b) => a.data.due.localeCompare(b.data.due));
        view.innerHTML = draw();
      }
      const active = () => view.querySelector('[data-track="' + key + '"]');
      if (demo) {
        views[key] = () => {
          rows = app.DS[kind] ||= sample[key].map(([name,ref,total,amount,due],i) => ({
            id:String(i), title:name, data:{ref,total:total*scale,due:today(due),events:amount ? [{amount:amount*scale,day:today(-5)}] : []}
          })).sort((a,b)=>a.data.due.localeCompare(b.data.due));
          return draw();
        };
      } else {
        views[key] = async () => {
          if (app.needStore()) return;
          store = app.S.store;
          view.innerHTML = heading + '<p>Yükleniyor…</p>';
          const loading = view.lastElementChild;
          const records = [];
          for (;;) {
            const {data,error} = await app.sb.from('biz_records').select('id,title,data,updated_at').eq('store_id',store.id).eq('kind',kind).order('id').range(records.length,records.length+499);
            if (!loading.isConnected || app.S.store !== store) return;
            if (error) { loading.textContent = error.message; return; }
            records.push(...data);
            if (data.length < 500) break;
          }
          rows = records;
          refresh();
        };
      }
      view.addEventListener('change', (event) => {
        if (!active()?.contains(event.target) || !event.target.matches('[data-track-filter]')) return;
        filter = event.target.value;
        refresh();
      });
      view.addEventListener('submit', async (event) => {
        const form = event.target;
        if (!active()?.contains(form) || !form.matches('[data-track-id]')) return;
        event.preventDefault();
        if (busy || (!demo && (!app.canWrite() || store !== app.S.store))) return;
        const values = new FormData(form);
        const amount = Math.round(Number(values.get('amount')) * scale);
        const id = form.dataset.trackId;
        const old = rows.find(r=>r.id === id);
        if (!Number.isSafeInteger(amount) || amount <= 0 || (id && (!old || amount > remaining(old)))) return toast('Miktarı kontrol et.',true);
        const row = old ? {...old,data:{...old.data,events:[...old.data.events,{amount,day:today()}]}} :
          {id:crypto.randomUUID(),title:values.get('party').trim(),data:{ref:values.get('ref').trim(),due:values.get('due'),total:amount,events:[]}};
        if(!cash&&!old){
          const sku=String(values.get('sku')||'').trim(), price=Number(values.get('unitPrice'));
          if(Boolean(sku)!==Boolean(price))return toast('Ürün kodu ve birim fiyatı birlikte gir veya ikisini de boş bırak.',true);
          if(sku)Object.assign(row.data,{sku,unitCents:Math.round(price*100),ordered:today()});
        }
        if (!row.title || !row.data.ref) return toast('İsim ve açıklama gerekli.',true);
        busy = true;
        const root = active();
        const submit = form.querySelector('button');
        submit.disabled = true;
        try {
          if (!demo) {
            const table = app.sb.from('biz_records');
            const status = remaining(row) ? 'acik' : 'bitti';
            const query = old ? table.update({data:row.data,status}).eq('store_id',store.id).eq('id',id).eq('updated_at',old.updated_at) :
              table.insert({...row,store_id:store.id,kind,status});
            const result = await query.select('id,title,data,updated_at').maybeSingle();
            if (result.error) throw result.error;
            if (!root.isConnected) { if (active() && result.data) views[key](); return; }
            if (!result.data) { toast('Kayıt değişmiş. Güncel bakiyeyi kontrol et.',true); views[key](); return; }
            Object.assign(row,result.data);
          }
          if (old) rows[rows.indexOf(old)] = row;
          else { rows.push(row); filter = 'all'; }
          if (demo) app.dsave();
          if (root.isConnected) refresh();
        } catch (error) { toast(error.message,true); }
        finally { busy = false; submit.disabled = false; }
      });
    }
  }
  (window.CALFA_DASH_EXT ||= []).push((app) => install(app,true));
  document.addEventListener('DOMContentLoaded', () => {
    if (window.CALFA_PANEL) {
      install(window.CALFA_PANEL,false);
      if (config[location.hash.slice(1)] && !document.querySelector('#shell')?.hidden) window.CALFA_PANEL.route();
    }
  });
})();
