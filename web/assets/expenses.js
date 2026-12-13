(() => {
  const categories = ['Kira','Reklam','Personel','Yazılım','Faturalar','Ambalaj','Diğer'];
  const date = ms => new Date(ms).toISOString().slice(0,10);
  const today = () => date(Date.now()+10800000);
  function monday(day) {
    const d = new Date(day);
    return date(+d - ((d.getUTCDay()+6)%7)*86400000);
  }
  const previous = () => date(Date.parse(monday(today()))-604800000);
  const money = cents => (cents/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
  const sum = rows => rows.reduce((s,r)=>s+r.cents,0);
  const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const names = ['Örnek Ev','Örnek Yaşam','Örnek Atölye'];
  function examples(ds) {
    return ds.expenses ||= names.map((name,i)=>({id:'example'+i,store:String(i),day:previous(),category:categories[i],note:['Depo kirası','Kampanya','Ek vardiya'][i],paid:i!==2,cents:[340000,89000,125000][i]}));
  }
  async function fetchRows(app, store, week) {
    const rows=[];
    for (;;) {
      let q=app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store).eq('kind','expense').order('id');
      if(week) q=q.eq('data->>week',week);
      const {data,error}=await q.range(rows.length,rows.length+499);
      if(error)throw error;
      rows.push(...data.map(r=>({...r.data,id:r.id,version:r.updated_at})));
      if(data.length<500)return rows;
    }
  }
  function totals(rows) {
    return {total:sum(rows),paid:sum(rows.filter(r=>r.paid)),count:rows.length,
      categories:categories.map(name=>[name,sum(rows.filter(r=>r.category===name))]).filter(x=>x[1])};
  }
  function report(stores,kit) {
    const rows=stores.map(s=>{
      const x=s.expenses;
      return [s.name,x?String(x.count):'—',x?money(x.total):'—',x?money(x.paid):'—',x?money(x.total-x.paid):'—',
        x && s.measured ? money(Math.round(s.netProfit*100)-x.total):'—'];
    });
    const breakdown=stores.flatMap(s=>(s.expenses?.categories||[]).map(([category,cents])=>[s.name,category,money(cents)]));
    return kit.section('İşletme giderleri',kit.table(['Mağaza','Kayıt','Gider','Ödenen','Bekleyen','Gider sonrası tahmini sonuç'],rows)+
      (breakdown.length?kit.table(['Mağaza','Kategori','Gider'],breakdown):'')+
      '<p>Giderler kayıt tarihinin haftasına aittir. Bekleyen tutarlar da düşülür. Sonuç, maliyeti bilinen satışların tahmini kârından girilen giderlerin çıkarılmasıyla bulunur. Çizgi, verisi bulunmayan alanı gösterir.</p>');
  }
  window.CalfaExpenses={examples,totals,report,monday,fetchRows};
  function install(app,demo) {
    const link=document.querySelector('.sb-nav a[data-v="nakit"]');
    if(link){
      const el=link.cloneNode(true);
      el.dataset.v='gider';el.href='#gider';el.hidden=false;el.removeAttribute('data-m');el.removeAttribute('aria-current');
      el.querySelector('span').textContent='Gider Defteri';link.after(el);
    }
    const {view}=app;
    const views=demo?app.V:app.VIEWS;
    let week=previous(),store='0',rows=[],filter='',edit='',busy=false,revision=0;
    const options=(values,current)=>values.map(([key,label])=>'<option value="'+esc(key)+'" '+(key===current?'selected':'')+'>'+esc(label)+'</option>').join('');
    const choices=categories.map(c=>[c,c]);
    const dateLabel=d=>d.split('-').reverse().join('.');
    const card=(heading,body)=>'<section class="'+(demo?'box':'pn-card')+'"><h2>'+heading+'</h2>'+body+'</section>';
    const writable=()=>demo||app.canWrite();
    const active=()=>view.querySelector('[data-expenses]');
    function draw(){
      const all=rows.filter(r=>(!demo||r.store===store)&&monday(r.day)===week);
      const list=all.filter(r=>!filter||r.category===filter).sort((a,b)=>b.day.localeCompare(a.day));
      const summary=totals(all);
      const x=rows.find(r=>r.id===edit);
      const cards=[['Haftalık gider',money(summary.total),summary.count+' kayıt'],['Ödenen',money(summary.paid),'Gerçekleşen ödemeler'],['Ödenecek',money(summary.total-summary.paid),'Açık bakiye']];
      const fields='<form class="ex-controls"><label>Tarih<input type="date" required name="day" value="'+(x?.day||week)+'"></label><label>Kategori<select name="category">'+options(choices,x?.category)+'</select></label>'+
        '<label>Açıklama<input maxlength="120" required name="note" value="'+esc(x?.note||'')+'"></label><label>Tutar (TL)<input type="number" min="0.01" max="999999999" step="0.01" required name="value" value="'+(x?x.cents/100:'')+'"></label>'+
        '<label>Durum<select name="paid">'+options([['0','Bekliyor'],['1','Ödendi']],x?.paid?'1':'0')+'</select></label><button class="btn pri">'+(x?'Güncelle':'Gider ekle')+'</button>'+(x?'<button type="button" data-cancel class="btn">Vazgeç</button>':'')+'</form>';
      const body=list.map(r=>'<tr><td>'+dateLabel(r.day)+'</td><td>'+esc(r.category)+'</td><td>'+esc(r.note)+'</td><td>'+money(r.cents)+'</td><td>'+(r.paid?'Ödendi':'Bekliyor')+'</td><td>'+(writable()?'<button class="btn sm" data-edit="'+esc(r.id)+'">Düzenle</button>':'')+'</td></tr>').join('');
      return '<div data-expenses><style>[data-expenses] .ex-controls{display:flex;align-items:end;gap:12px;flex-wrap:wrap;margin:16px 0}[data-expenses] label{display:grid;gap:6px;font-size:13px}[data-expenses] input,[data-expenses] select{padding:10px;border:1px solid #d9e3dc;border-radius:10px;background:white;color:#14532d;font:inherit;max-width:100%}[data-expenses] section{margin:16px 0;padding:20px}[data-expenses] table{width:100%;border-collapse:collapse}[data-expenses] td,[data-expenses] th{text-align:left;padding:12px 8px;border-bottom:1px solid #e4ebe6;white-space:nowrap}[data-expenses] h2{font-size:18px;margin:0 0 12px}</style>'+
        '<div class="vh pn-head"><h1 class="pn-h">Gider Defteri</h1><a class="btn sm" href="#rapor-arsivi">Haftalık rapor</a></div>'+
        '<div class="ex-controls">'+(demo?'<label>Örnek mağaza<select data-shop>'+options(names.map((n,i)=>[String(i),n]),store)+'</select></label>':'')+
        '<label>Haftadan bir gün seç<input data-week type="date" value="'+week+'"></label><b>'+dateLabel(week)+' – '+dateLabel(date(Date.parse(week)+518400000))+'</b></div>'+
        (demo?app.cards(cards):'<div class="pn-kpis">'+cards.map(c=>app.kpi(...c)).join('')+'</div>')+
        (writable()?card(x?'Gideri düzenle':'Yeni gider',fields+'<p class="pn-sm">Satış kârında zaten düşülen maliyetleri tekrar girme. Kaydedilmiş haftalık raporlar ilk haliyle saklanır.</p>'):'')+
        card('Kategori dağılımı',summary.categories.map(([k,v])=>'<p>'+k+' · <b>'+money(v)+'</b></p><div style="height:8px;background:#eef3ee;border-radius:8px"><div style="height:100%;background:#14532d;border-radius:8px;width:'+100*v/summary.total+'%"></div></div>').join('')||'Bu haftaya gider eklenmedi.')+
        card('Gider hareketleri','<div class="ex-controls"><select data-filter aria-label="Kategori filtresi">'+options([['','Tüm kategoriler'],...choices],filter)+'</select><span>Seçili toplam · '+money(sum(list))+'</span></div>'+(body?'<div style="overflow:auto"><table class="pn-tbl"><thead><tr><th>Tarih</th><th>Kategori</th><th>Açıklama</th><th>Tutar</th><th>Durum</th><th></th></tr></thead><tbody>'+body+'</tbody></table></div>':'Kayıt yok.'))+'</div>';
    }
    views.gider=demo?()=>{rows=examples(app.DS);edit='';return draw()}:async()=>{
      if(app.needStore())return;
      const turn=++revision;store=app.S.store.id;edit='';rows=[];
      const loader=document.createElement('p');loader.textContent='Giderler yükleniyor…';view.replaceChildren(loader);
      try{
        const data=await fetchRows(app,store);
        if(turn===revision&&loader.isConnected){rows=data;view.innerHTML=draw()}
      }catch(err){loader.textContent=err.message}
    };
    view.addEventListener('change',e=>{
      const t=e.target;if(!active()?.contains(t)||busy)return;
      if(t.matches('[data-week]')&&t.value)week=monday(t.value);
      else if(t.matches('[data-shop]'))store=t.value;
      else if(t.matches('[data-filter]'))filter=t.value;
      else return;
      edit='';view.innerHTML=draw();
    });
    view.addEventListener('click',e=>{
      const t=e.target.closest('[data-edit],[data-cancel]');if(!t||!active()?.contains(t)||busy)return;
      edit=t.dataset.edit||'';view.innerHTML=draw();active().querySelector('form')?.scrollIntoView({block:'nearest'});
    });
    view.addEventListener('submit',async e=>{
      const root=active();if(!root?.contains(e.target))return;
      e.preventDefault();if(busy||!writable()||(!demo&&app.S.store?.id!==store))return;
      const f=new FormData(e.target),note=f.get('note').trim(),cents=Math.round(Number(f.get('value'))*100);
      if(!note||!Number.isSafeInteger(cents)||cents<1)return app.toast('Açıklamayı ve tutarı kontrol et.',true);
      const day=f.get('day'),data={note,cents,day,week:monday(day),category:f.get('category'),paid:f.get('paid')==='1'};
      const old=rows.find(r=>r.id===edit);
      busy=true;
      try{
        let record;
        if(demo)record={...data,store,id:old?.id||crypto.randomUUID()};
        else {
          const db=app.sb.from('biz_records');
          const payload={title:note,data,amount:cents/100,status:data.paid?'bitti':'acik'};
          const q=old?db.update(payload).eq('store_id',store).eq('kind','expense').eq('id',old.id).eq('updated_at',old.version):db.insert({...payload,store_id:store,kind:'expense'});
          const result=await q.select('id,updated_at').single();
          if(result.error)throw result.error;
          if(!root.isConnected)return;
          record={...data,id:result.data.id,version:result.data.updated_at};
        }
        if(old)rows[rows.indexOf(old)]=record;else rows.push(record);
        if(demo)app.dsave();
        week=data.week;edit='';filter='';view.innerHTML=draw();
      }catch(err){app.toast(err.message,true)}finally{busy=false}
    });
  }
  (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
  document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
