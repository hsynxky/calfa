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
  const normName=x=>x.trim().toLocaleLowerCase('tr').replace(/\s+/g,' ');
  function deadline(speed,stock,lead){
    if(!speed)return null;
    return Math.floor(stock/speed+1e-9)-lead;
  }
  const when=n=>n==null?'Satış hızı yok':n<0?'Bugün · '+(-n)+' gün gecikme riski':n===0?'Bugün':dateAt(n);
  function priorities(products){
    const rows=products.map((p,i)=>{
      const speed=(p.week/7+p.month/30)/2,lead=Number(p.supplier?.lead_days)||7;
      return {p,i,lead,d:deadline(speed,p.stock,lead),need:Math.max(0,Math.ceil(speed*(lead+14)-1e-9)-p.stock)};
    }).filter(x=>x.d!=null&&!x.p.fixed).sort((a,b)=>a.d-b.d);
    return rows;
  }
  function allocate(products,budget){
    let left=cents(budget);
    const list=priorities(products).filter(x=>x.need>0).map(x=>{
      const price=cents(x.p.cost),valid=Number.isSafeInteger(price)&&price>0;
      const qty=valid?Math.min(x.need,Math.floor(left/price)):0;
      const cost=valid?price*qty:0;
      left-=cost;
      return {...x,qty,cost,valid};
    });
    return {list,left,spent:cents(budget)-left};
  }
  function queue(products,limit){
    const rows=priorities(products);
    if(!rows.length)return '';
    return '<section class="box"><h2>Akıllı Satın Alma Planı</h2><p><b>'+rows.filter(x=>x.d<=0).length+' ürün bugün kontrol edilmeli</b> · Satışı olan '+rows.length+' ürün. İlk tahmin yoldaki stok hariç, teslim sonrası 14 gün içindir. Tedarik süresi eksikse 7 gün varsayılır.</p><details><summary style="cursor:pointer">Sipariş takvimini aç</summary>'+
      rows.map(({p,i,lead,d,need})=>'<p><button type="button" class="btn" data-plan-item="'+i+'">'+esc(p.title)+' · '+esc(p.barcode)+'</button> <b>'+when(d)+'</b> · '+esc(p.supplier?.name||'Tedarikçi seç')+' · '+lead+' gün · Bugünkü ihtiyaç '+need+' adet</p>').join('')+'</details>'+
      '<form data-share><h2>Ortak alım bütçesi</h2><div class="buygrid"><label>Toplam bütçe (TL)<input name="pool" type="number" required min="0" max="1000000000" step="0.01" value="'+esc(limit)+'"></label><button class="btn" type="submit">Bütçeyi dağıt</button></div></form><p>En erken sipariş gününden başlayarak kayıtlı birim maliyetle hesaplanır. Yoldaki ürünler, indirimler ve aşağıdaki tek ürün senaryosu bu dağılıma dahil değildir.</p><div data-split aria-live="polite"></div></section>';
  }
  function rank(offers,db,f){
    const reports=new Map(window.CALFA_BIZ2.supplierReport(db.orders,db.checks,today()).map(g=>[normName(g.name),g]));
    for(const r of offers){
      r.card=reports.get(normName(r.name));
      r.deadline=f.fixed?null:deadline(r.speed,f.stock+f.transit,r.days);
      r.short=Math.max(0,r.gap-f.transit);
    }
    const candidates=offers.filter(r=>r.qty>0);
    const reliable=candidates.length>1&&candidates.every(r=>r.card?.n>=3&&r.card.coverage===candidates[0].card.coverage&&r.card.points.every((x,i)=>(x[2]==null)===(candidates[0].card.points[i][2]==null)));
    const best=candidates.sort((a,b)=>a.short-b.short||(a.need-a.qty)-(b.need-b.qty)||(reliable?b.card.score-a.card.score:0)||a.cost/a.qty-b.cost/b.qty||a.days-b.days)[0];
    let advice=!offers.some(r=>r.need)?'Bugün alım gerekmiyor.':offers.some(r=>!r.need)?'Bir teklifin teslim süresine göre stok yeterli. Önce o teklifin sipariş tarihini kontrol et.':!best?'Bütçe yetersiz.':esc(best.name)+' · '+best.qty+' adet · '+money(best.cost);
    return '<section class="box"><h2>'+esc(f.title)+' · '+advice+'</h2><p>Öncelik sırası teslimata kadar açık, bütçeden dolayı eksik kalan adet, '+(reliable?'karne puanı, ':'')+'birim maliyet ve teslim süresi.</p>'+
      (!reliable?'<p>Karne ile sıralama için iki tedarikçide de en az üç değerlendirilmiş sipariş ve aynı göstergeler gerekir.</p>':'')+
      '<a href="#kiyas">Tedarikçi Performans Karnesi →</a></section>';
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
      all('biz_records','id,title,kind,data','id',q=>q.in('kind',['cash_plan','supply_order','production_plan']))]);
    const sales=new Map();
    for(const l of lines){
      if(['Cancelled','UnSupplied','Returned','UnDelivered'].includes(l.status))continue;
      const x=sales.get(l.barcode)||{month:0,week:0};
      x.month+=Number(l.qty);if(Date.parse(l.order_date)>=now-7*day)x.week+=Number(l.qty);
      sales.set(l.barcode,x);
    }
    const byCode=new Map(links.map(x=>[x.barcode,x.supplier_id]));
    for(const p of products)Object.assign(p,sales.get(p.barcode)||{week:0,month:0},{supplier:suppliers.find(s=>s.id===byCode.get(p.barcode))});
    return {products,suppliers,checks:records.find(r=>r.kind==='production_plan')?.data?.warehouse?.qc||[],orders:records.filter(r=>r.kind==='supply_order'),cash:records.find(r=>r.kind==='cash_plan')?.data};
  }
  const dateAt=n=>new Date(Date.parse(today())+86400000*n).toISOString().slice(0,10);
  function project(p,h){
    const y=p.daily,first=y.findIndex(n=>n>0);
    if(first<0||first>28||y.filter(n=>n>0).length<4)return null;
    const start=first===0?0:Math.min(28,Math.ceil(first/7)*7);
    const total=a=>a.reduce((s,v)=>s+v,0);
    const recent=total(y.slice(28)),prior=total(y.slice(0,28));
    const change=first<=7&&prior>0?recent/prior-1:null;
    const trend=Math.max(-.25,Math.min(.25,change||0));
    const weeks=(56-start)/7;
    const profile=Array.from({length:7},(_,i)=>{
      const values=y.slice(start).filter((_,j)=>j%7===i);
      return (total(values)/weeks+total(values.slice(-4))/4)/2;
    });
    const units=Math.round(Array.from({length:h},(_,i)=>profile[i%7]*(1+trend*Math.min(1,(i+1)/28))).reduce((a,b)=>a+b,0));
    return {units,change,recent,amount:p.price>0?Math.round(units*p.price*100):null,need:p.stock==null?null:Math.max(0,units-p.stock)};
  }
  function forecastView(products,demo,h=30){
    const eligible=products.map(p=>({p,r:project(p,h)})).filter(x=>x.r).sort((a,b)=>b.r.need-a.r.need||b.r.units-a.r.units);
    const sum=k=>eligible.reduce((n,x)=>n+(x.r[k]||0),0);
    const complete=k=>eligible.every(x=>x.r[k]!=null);
    const card=(label,value)=>'<article><small>'+label+'</small><b>'+value+'</b></article>';
    return '<div class="crm"><h1>Satış Tahmin Merkezi</h1><p>'+(demo?'Örnek mağaza · ':'')+dateAt(0)+' – '+dateAt(h-1)+' · Bugün dahil '+h+' gün</p><div class="row">'+
      [7,30,90].map(n=>'<button style="cursor:pointer" data-horizon="'+n+'" aria-pressed="'+(n===h)+'" class="'+(n===h?'primary':'')+'">'+n+' gün</button>').join('')+'</div>'+
      (eligible.length?'<div class="metrics">'+card('Tahmini talep',sum('units')+' adet')+card('Potansiyel ciro',complete('amount')?money(sum('amount')):'Fiyat eksik')+card('Ek stok ihtiyacı',complete('need')?sum('need')+' adet':'Stok eksik')+card('Tahmin yapılan ürün',eligible.length+' / '+products.length)+'</div>'+
      '<section><h2>Ürün bazında tahmin</h2><p>Potansiyel ciro, talebin tamamı güncel fiyattan karşılanırsa oluşur. Stok açığı ürün bazında hesaplanır. Yoldaki ürünler dahil değildir.</p><div class="scroll"><table><thead><tr>'+['Ürün','Son 28 gün','Önceki 28 güne göre','Tahmini adet','Potansiyel ciro','Stok','Ek ihtiyaç'].map(l=>'<th>'+l+'</th>').join('')+'</tr></thead><tbody>'+
      eligible.map(({p,r})=>'<tr><td>'+esc(p.title)+'<br><small>'+esc(p.barcode)+'</small></td><td>'+r.recent+'</td><td>'+(r.change==null?'—':(r.change*100).toLocaleString('tr-TR',{maximumFractionDigits:1})+'%')+'</td><td><b>'+r.units+'</b></td><td>'+(r.amount==null?'—':money(r.amount))+'</td><td>'+(p.stock??'—')+'</td><td><b>'+(r.need??'—')+'</b></td></tr>').join('')+
      '</tbody></table></div><a href="#satinal">Satın Alma Asistanı →</a></section>':'<section><h2>Tahmin için yeterli satış geçmişi yok</h2><p>Ürün ve sipariş kayıtlarını eşitle.</p></section>')+
      '<section><h2>Hesaplama yöntemi</h2><p>'+ (products.length-eligible.length)+' ürün kapsam dışında. Son 56 tam günde en az 4 farklı satış günü ve en az 28 gün önce bir satış gerekir. Satış olmayan günler sıfır kabul edilir.</p><p>Haftanın aynı günü için son dört haftanın ortalaması ile eldeki tam haftaların ortalaması eşit ağırlıklıdır. İlk haftada satış varsa iki 28 günlük dönemin değişimi en fazla ±%25 olarak ilk 28 günde kademeli uygulanır. Sonrasında sabit kalır.</p><p>Stok kesintileri, kampanyalar ve yıllık mevsimsellik modellenmez. 90 günlük tahmin daha belirsizdir.</p></section></div>';
  }
  async function forecastData(app,id){
    const fetchAll=async q=>{
      const rows=[];
      for(;;){
        const {data,error}=await q.range(rows.length,rows.length+499);
        if(error)throw error;
        rows.push(...data);if(data.length<500)return rows;
      }
    };
    const [vs,lines]=await Promise.all([
      fetchAll(app.sb.from('variants').select('barcode,title,stock,sale_price').eq('store_id',id).order('barcode')),
      fetchAll(app.sb.from('order_lines').select('barcode,qty,status,order_date').eq('store_id',id).gte('order_date',dateAt(-56)+'T00:00:00+03:00').lt('order_date',today()+'T00:00:00+03:00').order('line_key'))
    ]);
    const products=new Map(vs.filter(v=>v.barcode).map(v=>[v.barcode,{...v,price:Number(v.sale_price),daily:Array(56).fill(0)}]));
    const start=Date.parse(dateAt(-56)+'T00:00:00+03:00');
    for(const l of lines){
      if(['Cancelled','UnSupplied','Returned','UnDelivered'].includes(l.status))continue;
      const p=products.get(l.barcode),i=Math.floor((Date.parse(l.order_date)-start)/86400000);
      if(p&&i>=0&&i<56&&l.qty>0)p.daily[i]+=Number(l.qty);
    }
    return [...products.values()];
  }
  function install(app,demo){
    const link=document.querySelector('.sb-nav a[data-v="nakit"]');
    if(link){
      const a=link.cloneNode(true);
      a.removeAttribute('data-m');a.removeAttribute('aria-current');a.hidden=false;
      a.dataset.v='satinal';a.href='#satinal';a.querySelector('span').textContent='Satın Alma Asistanı';link.after(a);
      const forecast=a.cloneNode(true);forecast.dataset.v='tahmin';forecast.href='#tahmin';forecast.querySelector('span').textContent='Satış Tahmin Merkezi';a.after(forecast);
    }
    const {view}=app;
    let forecastProducts=[];
    if(demo)app.V.tahmin=()=>{
      forecastProducts=['Kraft kutu','Pamuklu havlu','Seramik kupa','Yeni koleksiyon'].map((title,i)=>({
        title,barcode:'CF-10'+i,price:[100,250,150,320][i],stock:[40,120,20,10][i],
        daily:Array.from({length:56},(_,j)=>i===0?3:i===1?(j<28?2:3)+(j%7===5?3:0):i===2?(j<28?2:1):Number(j>50))
      }));
      return forecastView(forecastProducts,true);
    };
    else app.VIEWS.tahmin=async()=>{
      if(app.needStore())return;
      const id=app.S.store.id,loading=document.createElement('p');
      view.replaceChildren(loading);loading.textContent='Satış geçmişi yükleniyor…';
      try{
        const data=await forecastData(app,id);
        if(loading.isConnected&&app.S.store?.id===id){forecastProducts=data;view.innerHTML=forecastView(data,false)}
      }catch{loading.textContent='Satış verileri alınamadı. Mağaza bağlantısını kontrol et.'}
    };
    view.addEventListener('click',e=>{
      const b=e.target.closest('[data-horizon]');if(!b)return;
      view.innerHTML=forecastView(forecastProducts,demo,Number(b.dataset.horizon));
      view.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    });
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
        queue(db.products,demo?4000:limit)+'<form data-buy-form><section class="box"><h2>Stok ve bütçe</h2><div class="buygrid"><label>Ürün seç<select name="product">'+db.products.map((v,i)=>'<option value="'+i+'">'+esc(v.title)+' · '+esc(v.barcode)+'</option>').join('')+'<option value="">Elle gir</option></select></label>'+
        '<p data-source>'+(p.fixed?'Atölyeden aktarılan net ihtiyaç · '+p.fixed+' adet. Stok alanına yalnızca ek bulunan miktarı gir.':'')+'</p>'+input('Ürün adı','title',p.title,'text')+input('Mevcut stok','stock',p.stock)+input('Son 7 gün satışı','week',p.week)+input('Son 30 gün satışı','month',p.month)+input('Yoldaki adet','transit',0)+input('Teslim sonrası hedef (gün)','cover',14,'number',1,180)+input('Alım bütçesi (TL)','budget',demo?4000:limit,'number',0,1000000000)+'</div>'+
        '<p>'+(demo?'Deneme bütçesi 4.000 TL. ':'')+(db.cash?'Bugünkü kasadan 30 günlük planlı çıkışlar düşüldü. Beklenen girişler hariç. Önerilen sınır '+money(cents(limit))+'.':'Kayıtlı nakit planı yok. Bütçeyi elle gir.')+' <a href="#nakit">Nakit Takvimi →</a></p><p>Yalnızca zamanında ulaşacak adetleri gir. <a href="#teslimtakip">Açık siparişleri kontrol et →</a></p></section>'+
        '<datalist id="buyvendors">'+db.suppliers.map(o=>'<option value="'+esc(o.name)+'"></option>').join('')+'</datalist>'+offer(0,s,p.cost??'')+
        '<label><input type="checkbox" name="compare" '+(demo?'checked':'')+'> İkinci teklifi karşılaştır</label><fieldset style="border:0;padding:0;min-width:0" '+(demo?'':'hidden disabled')+'>'+offer(1,db.suppliers.find(x=>x!==s),demo?82:'')+'</fieldset>'+
        '<p>İndirim yoksa eşiği ve oranı sıfır bırak. Birim maliyete kargo ve ek ücretleri dahil et.</p><button class="btn pri" type="submit">Satın alma planı oluştur</button></form><div data-results aria-live="polite"></div></div>';
    }
    if(demo)app.V.satinal=()=>{
      const x=app.DS.bz3||{},suppliers=[{name:'Örnek Ambalaj',lead_days:4},{name:'Örnek Tekstil',lead_days:8}];
      db={products:[{title:'Kraft kutu',barcode:'K-26',stock:16,week:21,month:90,cost:85},{title:'Lacivert havlu',barcode:'H-27',stock:12,week:7,month:30,cost:125,supplier:suppliers[1]}],
        suppliers,orders:app.DS.supply_order||[{title:suppliers[0].name,data:{total:500,due:window.CALFA_BIZ3.addDays(today(),-2),events:[{amount:320,day:window.CALFA_BIZ3.addDays(today(),-5)}]}}],cash:{cash:x.cash??10000,outflows:String(x.out||'').split('\n').map(l=>{const [date,amount,label,repeat]=l.split(/[;\t]/).map(v=>v.trim());return {date,amount,label,repeat}})}};
      [db.orders,db.checks]=window.CALFA_BIZ2.demoSupply(app.DS);
      db.products[0].supplier=suppliers[0];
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
    view.addEventListener('click',e=>{
      const b=e.target.closest('[data-plan-item]');if(!b)return;
      const select=view.querySelector('[data-buy-form] select');
      select.value=b.dataset.planItem;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      view.querySelector('[data-results]').replaceChildren();
      select.focus();select.scrollIntoView({block:'center'});
    });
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
    view.addEventListener('input',e=>{
      if(e.target.closest('[data-share]'))view.querySelector('[data-split]').replaceChildren();
    });
    view.addEventListener('submit',e=>{
      if(!e.target.matches('[data-share]'))return;
      e.preventDefault();
      const box=view.querySelector('[data-split]');
      if(!demo&&app.S.store?.id!==store){box.textContent='Mağaza değişti. Sayfayı yenile.';return}
      const budget=Number(e.target.elements.pool.value);
      const {list,left,spent}=allocate(db.products,budget);
      box.innerHTML=(db.limit!==''&&budget>db.limit?'<p role="alert">Girilen bütçe nakit sınırını aşıyor.</p>':'')+
        '<p><b>Planlanan '+money(spent)+' · Kalan '+money(left)+'</b> · '+list.filter(x=>x.qty<x.need).length+' üründe açık var.</p>'+
        (list.map(x=>'<p><b>'+esc(x.p.title)+' · '+esc(x.p.barcode)+'</b> · '+(x.valid?x.qty+' / '+x.need+' adet · '+money(x.cost)+' · Eksik '+(x.need-x.qty):'Birim maliyet eksik · '+x.need+' adet dağıtım dışında')+'</p>').join('')||'<p>Yeni alım gerekmiyor.</p>');
      if(list.length){
        const b=document.createElement('button');b.type='button';b.className='btn';b.textContent='Planı CSV indir';
        b.onclick=()=>{
          const table=[['Ürün','Kod','Tedarikçi','Sipariş günü','İhtiyaç','Planlanan','Eksik','Tutar TL','Durum'],...list.map(x=>[x.p.title,x.p.barcode,x.p.supplier?.name,when(x.d),x.need,x.qty,x.need-x.qty,(x.cost/100).toFixed(2).replace('.',','),x.valid?'Tahmin':'Maliyet eksik'])];
          const cell=v=>'"'+String(v??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"';
          const url=URL.createObjectURL(new Blob(['\uFEFF',table.map(row=>row.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
          const a=document.createElement('a');a.href=url;a.download='calfa-alim-'+today()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
        };box.append(b);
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
        rank(offers,db,{...f,title:values.title})+
        offers.map((r,i)=>{
          const cards=[['İhtiyaç',r.need+' adet','Stok ve yoldakiler düşüldü'],['Bütçeye uygun',r.qty+' adet','Kalan ihtiyaç '+(r.need-r.qty)],['Alım tutarı',money(r.cost),'Kalan bütçe '+money(cents(f.budget)-r.cost)],['Hedef üstü stok',money(r.idle),'Teklif fiyatıyla tahmini değer']];
          const extra=r.bulkQty-r.need;
          const draft='Merhaba '+r.name+', '+values.title.trim()+' için '+r.qty+' adet, birim '+money(unit(r))+', toplam '+money(r.cost)+' tutarında sipariş planlıyoruz. '+window.CALFA_BIZ3.addDays(today(),r.days)+' tarihinde teslimatı ve fiyatı teyit edebilir misiniz?';
          return '<section class="box"><h2>'+esc(r.name)+' · '+r.days+' gün</h2><p>'+history(db.orders,r.name)+' · Karne '+(r.card?.score!=null?r.card.score+'/100 · kapsam %'+r.card.coverage:'henüz oluşmadı')+'</p>'+
            (!f.fixed&&r.speed?'<p>Mevcut stokla tahmini tükenme '+dateAt(Math.floor(f.stock/r.speed))+' · Zamanında gelecek stok dahil son sipariş günü <b>'+when(r.deadline)+'</b></p>':'')+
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
