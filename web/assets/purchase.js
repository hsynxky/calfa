(() => {
  const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
  const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const money=c=>(c/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
  const cents=x=>Math.round(x*100);
  function quote(f,offer){
    const speed=(f.week/7+f.month/30)/2;
    const need=Math.max(0,(f.fixed||Math.ceil(speed*(offer.days+f.cover)-1e-9))-f.stock-f.transit);
    const price=cents(offer.price),budget=cents(f.budget);
    const reduced=Math.max(1,Math.round(price*(1-offer.discount/100)));
    const threshold=offer.bulk&&offer.discount?offer.bulk:Infinity;
    const qty=Math.min(need,Math.floor(budget/reduced)>=threshold?Math.floor(budget/reduced):Math.floor(budget/price));
    const cost=qty*(qty>=threshold?reduced:price);
    const bulkQty=Math.max(need,threshold);
    return {...offer,speed,need,qty,cost,price,bulkQty,bulkCost:bulkQty*reduced,
      idle:f.fixed?Math.max(0,f.stock+f.transit-f.fixed)*price:Math.max(0,f.stock+f.transit-Math.ceil(speed*(offer.days+f.cover)-1e-9))*price,
      gap:f.fixed?0:Math.max(0,Math.ceil(speed*offer.days-1e-9)-f.stock)};
  }
  function history(orders,name){
    const list=orders.filter(o=>o.title.trim().toLocaleLowerCase('tr')===name.trim().toLocaleLowerCase('tr'));
    let n=0,ok=0;
    for(const {data:d} of list){
      const sum=until=>d.events.reduce((s,e)=>s+(e.day<=until?e.amount:0),0);
      if(d.due<today()||sum(today())>=d.total){n++;if(sum(d.due)>=d.total)ok++}
    }
    return n?ok+'/'+n+' zamanında':'Teslimat geçmişi yok';
  }
  async function load(app,id){
    async function all(table,fields,key,filter=x=>x){
      const rows=[];
      for(;;){
        const {data,error}=await filter(app.sb.from(table).select(fields).eq('store_id',id)).order(key).range(rows.length,rows.length+499);
        if(error)throw error;
        rows.push(...data);if(data.length<500)return rows;
      }
    }
    const now=Date.now(),day=86400000;
    const [products,lines,suppliers,links,records]=await Promise.all([
      all('variants','barcode,title,stock,cost','barcode'),
      all('order_lines','barcode,qty,status,order_date','line_key',q=>q.gte('order_date',new Date(now-30*day).toISOString())),
      all('suppliers','id,name,lead_days','id'),
      all('supplier_items','supplier_id,barcode','barcode'),
      all('biz_records','title,kind,data','id',q=>q.in('kind',['cash_plan','supply_order']))]);
    const sales=new Map();
    for(const l of lines){
      if(['Cancelled','UnSupplied','Returned','UnDelivered'].includes(l.status))continue;
      const x=sales.get(l.barcode)||{month:0,week:0};
      x.month+=Number(l.qty);if(Date.parse(l.order_date)>=now-7*day)x.week+=Number(l.qty);
      sales.set(l.barcode,x);
    }
    const byCode=new Map(links.map(x=>[x.barcode,x.supplier_id]));
    for(const p of products)Object.assign(p,sales.get(p.barcode)||{week:0,month:0},{supplier:suppliers.find(s=>s.id===byCode.get(p.barcode))});
    return {products,suppliers,orders:records.filter(r=>r.kind==='supply_order'),cash:records.find(r=>r.kind==='cash_plan')?.data};
  }
  function install(app,demo){
    const link=document.querySelector('.sb-nav a[data-v="nakit"]');
    if(link){
      const a=link.cloneNode(true);
      a.removeAttribute('data-m');a.removeAttribute('aria-current');a.hidden=false;
      a.dataset.v='satinal';a.href='#satinal';a.querySelector('span').textContent='Satın Alma Asistanı';link.after(a);
    }
    const {view}=app;
    let db,store;
    const input=(label,key,val='',type='number',min=0,max=1000000)=>'<label>'+label+'<input required name="'+key+'" type="'+type+'" value="'+esc(val)+'" '+(type==='number'?'min="'+min+'" max="'+max+'" step="'+(/price|budget|discount/i.test(key)?'0.01':'1')+'"':'maxlength="120"')+'></label>';
    function draw(){
      const B=window.CALFA_BIZ3;
      const limit=db.cash?Math.max(0,B.cashCalendar({...db.cash,start:today(),days:30,inflows:[]}).min.bal):'';
      const transfer=window.calfaMaterial;
      delete window.calfaMaterial;
      if(transfer?.store===(demo?'demo':store))db.products.unshift({...transfer,barcode:'Üretim emri',stock:0,week:0,month:0,fixed:transfer.qty});
      const p=db.products[0]||{},s=p.supplier||db.suppliers[0];
      const offer=(i,o,price)=>'<section class="box"><h2>Teklif '+(i+1)+'</h2><div class="buygrid"><label>Tedarikçi<input required maxlength="100" list="buyvendors" name="vendor'+i+'" value="'+esc(o?.name)+'"></label>'+
        input('Birim maliyet (TL)','price'+i,price,'number',0.01)+input('Teslim (gün)','days'+i,o?.lead_days??7,'number',1,180)+
        input('İndirim eşiği (adet)','bulk'+i,demo?50:0)+input('İndirim (%)','discount'+i,demo?5:0,'number',0,99)+'</div></section>';
      db.limit=limit;
      return '<div data-buy><style>[data-buy] .box{padding:20px;margin:16px 0}[data-buy] h2{font-size:17px;margin-bottom:12px}.buygrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr));gap:12px}.buygrid label{display:grid;gap:6px;font-size:13px}.buygrid input,.buygrid select,[data-buy] textarea{width:100%;min-width:0;border:1px solid var(--line,#ddd);border-radius:9px;padding:10px;font:inherit;background:transparent;color:inherit}[data-buy] p{margin:10px 0;line-height:1.55}</style>'+
        '<h1>Satın Alma Asistanı</h1><p>'+(demo?'Örnek mağaza · ':'')+'Stok hızını ve bütçeni karşılaştır, tedarikçiye ileteceğin siparişi hazırla.</p>'+
        '<form data-buy-form><section class="box"><h2>Stok ve bütçe</h2><div class="buygrid"><label>Ürün seç<select name="product">'+db.products.map((v,i)=>'<option value="'+i+'">'+esc(v.title)+' · '+esc(v.barcode)+'</option>').join('')+'<option value="">Elle gir</option></select></label>'+
        '<p data-source>'+(p.fixed?'Atölyeden aktarılan net ihtiyaç · '+p.fixed+' adet. Stok alanına yalnızca ek bulunan miktarı gir.':'')+'</p>'+input('Ürün adı','title',p.title,'text')+input('Mevcut stok','stock',p.stock)+input('Son 7 gün satışı','week',p.week)+input('Son 30 gün satışı','month',p.month)+input('Yoldaki adet','transit',0)+input('Teslim sonrası hedef (gün)','cover',14,'number',1,180)+input('Alım bütçesi (TL)','budget',demo?4000:limit,'number',0,1000000000)+'</div>'+
        '<p>'+(demo?'Deneme bütçesi 4.000 TL. ':'')+(db.cash?'Bugünkü kasadan 30 günlük planlı çıkışlar düşüldü. Beklenen girişler hariç. Önerilen sınır '+money(cents(limit))+'.':'Kayıtlı nakit planı yok. Bütçeyi elle gir.')+' <a href="#nakit">Nakit Takvimi →</a></p><p>Yalnızca zamanında ulaşacak adetleri gir. <a href="#teslimtakip">Açık siparişleri kontrol et →</a></p></section>'+
        '<datalist id="buyvendors">'+db.suppliers.map(o=>'<option value="'+esc(o.name)+'"></option>').join('')+'</datalist>'+offer(0,s,p.cost??'')+
        '<label><input type="checkbox" name="compare" '+(demo?'checked':'')+'> İkinci teklifi karşılaştır</label><fieldset style="border:0;padding:0;min-width:0" '+(demo?'':'hidden disabled')+'>'+offer(1,db.suppliers.find(x=>x!==s),demo?82:'')+'</fieldset>'+
        '<p>İndirim yoksa eşiği ve oranı sıfır bırak. Birim maliyete kargo ve ek ücretleri dahil et.</p><button class="btn pri" type="submit">Satın alma planı oluştur</button></form><div data-results aria-live="polite"></div></div>';
    }
    if(demo)app.V.satinal=()=>{
      const x=app.DS.bz3||{},suppliers=[{name:'Örnek Ambalaj',lead_days:4},{name:'Örnek Tekstil',lead_days:8}];
      db={products:[{title:'Kraft kutu',barcode:'K-26',stock:16,week:21,month:90,cost:85},{title:'Lacivert havlu',barcode:'H-27',stock:95,week:7,month:30,cost:125,supplier:suppliers[1]}],
        suppliers,orders:app.DS.supply_order||[{title:suppliers[0].name,data:{total:500,due:window.CALFA_BIZ3.addDays(today(),-2),events:[{amount:320,day:window.CALFA_BIZ3.addDays(today(),-5)}]}}],cash:{cash:x.cash??10000,outflows:String(x.out||'').split('\n').map(l=>{const [date,amount,label,repeat]=l.split(/[;\t]/).map(v=>v.trim());return {date,amount,label,repeat}})}};
      return draw();
    };
    else app.VIEWS.satinal=async()=>{
      if(app.needStore())return;
      const id=store=app.S.store.id,loading=document.createElement('p');
      view.replaceChildren(loading);loading.textContent='Stok ve nakit planı yükleniyor…';
      try{
        const data=await load(app,id);
        if(loading.isConnected&&store===id&&app.S.store?.id===id){db=data;view.innerHTML=draw()}
      }catch{loading.textContent='Veriler alınamadı. Mağaza erişimini kontrol edip sayfayı yenile.'}
    };
    view.addEventListener('input',e=>{
      const f=e.target.closest('[data-buy-form]');if(f)view.querySelector('[data-results]').replaceChildren();
    });
    view.addEventListener('change',e=>{
      const t=e.target,f=t.closest('[data-buy-form]');if(!f)return;
      const a=f.elements;
      if(t.name==='compare'){const b=f.querySelector('fieldset');b.hidden=b.disabled=!t.checked}
      if(t.name==='product'){
        const p=db.products[t.value]||{};
        for(const key of ['title','stock','week','month'])a[key].value=p[key]??'';
        f.querySelector('[data-source]').textContent=p.fixed?'Atölyeden aktarılan net ihtiyaç · '+p.fixed+' adet.':'';
        a.transit.value=0;a.price0.value=p.cost??'';a.vendor0.value=p.supplier?.name||db.suppliers[0]?.name||'';
        a.days0.value=p.supplier?.lead_days||db.suppliers[0]?.lead_days||7;
        a.compare.checked=false;f.querySelector('fieldset').hidden=f.querySelector('fieldset').disabled=true;
        for(const i of [0,1]){a['bulk'+i].value=0;a['discount'+i].value=0}
        a.price1.value='';a.vendor1.value='';
      }
      if(t.name.startsWith('vendor')){
        const s=db.suppliers.find(x=>x.name===t.value);
        if(s)a['days'+t.name.slice(-1)].value=s.lead_days||7;
      }
    });
    view.addEventListener('submit',e=>{
      const form=e.target;if(!form.matches('[data-buy-form]'))return;
      e.preventDefault();
      const out=view.querySelector('[data-results]'),values=Object.fromEntries(new FormData(form));
      const f=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,Number(v)]));
      if(!demo&&app.S.store?.id!==store){out.textContent='Mağaza değişti. Sayfayı yenile.';return}
      f.fixed=db.products[values.product]?.fixed||0;
      if(!values.title.trim()||f.week>f.month){out.textContent='Ürün adını kontrol et. Haftalık satış aylık satışı aşamaz.';return}
      const offers=[];
      for(let i=0;i<(values.compare?2:1);i++){
        const name=values['vendor'+i].trim(),bulk=f['bulk'+i],discount=f['discount'+i];
        if(!name||Boolean(bulk)!==Boolean(discount)){out.textContent='Tedarikçiyi gir. İndirim eşiğini ve oranını birlikte belirt.';return}
        offers.push(quote(f,{name,bulk,discount,days:f['days'+i],price:f['price'+i]}));
      }
      const faster=offers.slice().sort((a,b)=>a.days-b.days)[0];
      const unit=r=>r.qty?r.cost/r.qty:Infinity;
      const cheap=offers.slice().sort((a,b)=>unit(a)-unit(b))[0];
      out.innerHTML=(db.limit!==''&&f.budget>db.limit?'<p role="alert"><b>Planlanan bütçe, nakit sınırını '+money(cents(f.budget)-cents(db.limit))+' aşıyor.</b> Ödeme gününü kontrol et.</p>':'')+
        (f.fixed?'<p>Üretim emrindeki eksik miktardan ek stok ve yoldaki adetler düşüldü.</p>':'<p>Günlük satış hızı '+offers[0].speed.toFixed(2).replace('.',',')+' adet · 7 ve 30 günün günlük ortalamaları eşit ağırlıklı. Hedef, teslim süresi ve sonraki '+f.cover+' günü kapsar.</p>')+
        (offers.length===2?'<p>En kısa süre '+faster.days+' gün.'+(cheap.qty?' En düşük uygulanabilir birim maliyet '+money(unit(cheap))+'.':'')+' Teslim süreleri farklıysa ihtiyaç adetleri değişir.</p>':'')+
        offers.map((r,i)=>{
          const cards=[['İhtiyaç',r.need+' adet','Stok ve yoldakiler düşüldü'],['Bütçeye uygun',r.qty+' adet','Kalan ihtiyaç '+(r.need-r.qty)],['Alım tutarı',money(r.cost),'Kalan bütçe '+money(cents(f.budget)-r.cost)],['Hedef üstü stok',money(r.idle),'Teklif fiyatıyla tahmini değer']];
          const extra=r.bulkQty-r.need;
          const draft='Merhaba '+r.name+', '+values.title.trim()+' için '+r.qty+' adet, birim '+money(unit(r))+', toplam '+money(r.cost)+' tutarında sipariş planlıyoruz. '+window.CALFA_BIZ3.addDays(today(),r.days)+' tarihinde teslimatı ve fiyatı teyit edebilir misiniz?';
          return '<section class="box"><h2>'+esc(r.name)+' · '+r.days+' gün</h2><p>'+history(db.orders,r.name)+'</p>'+
            (demo?app.cards(cards):'<div class="pn-kpis">'+cards.map(c=>app.kpi(...c)).join('')+'</div>')+
            (r.gap?'<p>Yoldaki ürünler ulaşmazsa teslimata kadar '+r.gap+' adet açık oluşabilir.</p>':'')+
            (r.need&&r.discount?'<p>Toplu alım · '+r.bulkQty+' adet için '+money(r.bulkCost)+'. '+(extra?'İhtiyacın '+extra+' adet üzerinde. ':'')+
              (r.bulkCost>r.need*r.price?'Normal ihtiyaç tutarına göre ek harcama '+money(r.bulkCost-r.need*r.price):'İndirimsiz ihtiyaca göre tasarruf '+money(r.need*r.price-r.bulkCost))+
              (r.bulkCost>cents(f.budget)?' · Bütçeyi aşıyor.':'')+'</p>':'')+
            (r.qty?'<label>Sipariş taslağı<textarea rows="4" readonly>'+esc(draft)+'</textarea></label><button type="button" class="btn" data-copy-buy>Taslağı kopyala</button> <a href="#teslimtakip">Sipariş takibine git →</a><p>Otomatik gönderim veya kayıt yapılmaz.</p>':'<p>'+(r.need?'Bütçe bir adet için yetersiz.':'Bu hedef için yeni alım gerekmiyor.')+'</p>')+'</section>';
        }).join('');
      out.scrollIntoView({block:'start'});
    });
    view.addEventListener('click',async e=>{
      const b=e.target.closest('[data-copy-buy]');if(!b)return;
      const field=b.parentElement.querySelector('textarea');
      try{await navigator.clipboard.writeText(field.value);b.textContent='Kopyalandı'}
      catch{field.select();b.textContent='Seçili metni kopyala'}
    });
  }
  (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
  document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
