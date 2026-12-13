(() => {
  const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
  const money=n=>(n/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
  function plan(rows){
    const day=today(), items=[];
    for(const [kind,key,label] of [['receivable','tahsilat','Vadesi gelen alacakları kontrol et'],['supply_order','teslimtakip','Teslimatı tedarikçiyle doğrula']]){
      const due=rows.filter(r=>r.kind===kind&&r.data.due&&r.data.due<=day)
        .map(({data:d})=>Math.max(0,d.total-d.events.reduce((s,e)=>s+e.amount,0))).filter(Boolean);
      const n=due.reduce((a,b)=>a+b,0);
      if(n)items.push([key,label,due.length+' kayıt · '+(key==='tahsilat'?money(n):n+' adet')]);
    }
    const tasks=rows.filter(r=>r.kind==='crm_contact').flatMap(r=>r.data.history||[])
      .filter(h=>['Görev','Randevu'].includes(h.type)&&!h.done&&h.day&&h.day<=day);
    if(tasks.length)items.push(['crm','Müşteri takiplerini tamamla',tasks.length+' açık görev veya randevu']);
    const expenses=rows.filter(r=>r.kind==='expense'&&!r.data.paid&&r.data.day<=day);
    if(expenses.length)items.push(['gider','Ödenmemiş giderleri incele',expenses.length+' kayıt · '+money(expenses.reduce((s,r)=>s+r.data.cents,0))]);
    return items;
  }
  function install(app,demo){
    const anchor=document.querySelector('.sb-nav a[data-v="genel"],.sb-nav a[data-v="ozet"]');
    if(anchor){
      const a=anchor.cloneNode(true);
      a.removeAttribute('id');a.removeAttribute('aria-current');a.className='';
      a.dataset.v='mudur';a.href='#mudur';a.querySelector('span').textContent='AI Genel Müdür';anchor.after(a);
    }
    const {view}=app;
    let items=[],store;
    function draw(rows){
      items=plan(rows);
      return '<h1>AI Genel Müdür</h1><p>'+new Date().toLocaleDateString('tr-TR',{dateStyle:'long',timeZone:'Europe/Istanbul'})+
        (demo?' · Örnek veriler':' · Seçili mağaza')+'</p><section class="box" style="padding:22px;margin:18px 0"><h2>Bugünün öncelikleri</h2>'+
        items.map(([key,title,detail],i)=>'<a style="display:block;color:inherit;padding:16px 0;border-bottom:1px solid #8883" href="#'+key+'"><b>'+(i+1)+'. '+title+' →</b><br>'+detail+'</a>').join('')+
        (!items.length?(rows.length?'Bugüne kadar takip gerektiren açık iş bulunamadı.':'Henüz kayıt yok. <a href="#crm">CRM’den müşteri ekle</a>') :
        '<p style="margin:18px 0">Plan kurallarla sıralanır. Hiçbir işlem otomatik yapılmaz.</p><button class="btn pri" data-director>'+(demo?'Örnek planı göster':'AI ile günümü planla')+'</button><p style="white-space:pre-wrap;margin-top:16px" role="status" data-plan></p>')+'</section>';
    }
    if(demo)app.V.mudur=()=>{
      const ds=app.DS;
      return draw(['receivable','supply_order'].flatMap((kind,i)=>
        (ds[kind]??[{data:{total:i?180:1050000,events:[],due:today()}}]).map(r=>({...r,kind})))
        .concat((ds.crmContacts||[]).map(data=>({kind:'crm_contact',data})),window.CalfaExpenses.examples(ds).map(data=>({kind:'expense',data}))));
    };
    else app.VIEWS.mudur=async()=>{
      if(app.needStore())return;
      const id=store=app.S.store.id,loader=document.createElement('p');
      loader.textContent='İşler kontrol ediliyor…';view.replaceChildren(loader);
      try{
        const rows=[];
        while(loader.isConnected){
          const {data,error}=await app.sb.from('biz_records').select('kind,data').eq('store_id',id)
            .in('kind',['receivable','supply_order','crm_contact','expense']).order('id').range(rows.length,rows.length+499);
          if(error)throw error;
          rows.push(...data);
          if(data.length<500)break;
        }
        if(loader.isConnected&&id===app.S.store?.id)view.innerHTML=draw(rows);
      }catch{loader.textContent='Plan yüklenemedi. Sayfayı yenileyerek tekrar dene.'}
    };
    view.addEventListener('click',async e=>{
      const btn=e.target.closest('[data-director]');
      if(!btn||btn.disabled||(!demo&&app.S.store?.id!==store))return;
      const out=view.querySelector('[data-plan]');
      const summary=items.map(([,label,detail])=>label+' ('+detail+')').join('\n');
      if(demo){out.textContent=items.map(([,label],i)=>(9+i)+'.00 · '+label).join('\n');return}
      btn.disabled=true;out.textContent='Plan hazırlanıyor…';
      try{
        const {data,error}=await app.sb.functions.invoke('ai-tool',{body:{store_id:store,action:'ask',question:'Sadece bu işleri gerekçeleriyle sabah ve öğleden sonraya böl. Yeni sayı uydurma. '+summary}});
        if(error||!data?.answer)throw Error();
        out.textContent=data.answer;
      }catch{out.textContent='AI yanıt vermedi. Yukarıdaki öncelik listesinden devam edebilirsin.'}
      finally{btn.disabled=false}
    });
  }
  (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
  document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
