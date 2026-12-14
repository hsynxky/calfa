(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const money=x=>x.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const now=()=>new Date(Date.now()+10800000).toISOString().slice(0,16);
 const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
 const monday=d=>add(d,-((new Date(d).getUTCDay()+6)%7));
 const cost=r=>Math.round((r.km*(r.liters*r.fuel/100+r.rate)+r.extra)*100)/100;
 const id=()=>crypto.randomUUID();
 function sample(){
   const vehicles=[{name:'Panelvan 01',liters:8,rate:2},{name:'Kamyonet 02',liters:11,rate:3}],drivers=['Deniz','Ece'];
   const jobs=['S-101','S-102','S-103'].map((ref,i)=>({id:id(),ref,place:['Merkez','Kuzey şube','Atölye'][i],driver:drivers[0],vehicle:vehicles[0].name,liters:8,rate:2,km:[25,40,35][i],fuel:50,extra:0,revenue:400,seq:i+1,due:now().slice(0,10)+'T'+['06:00','13:00','17:00'][i],state:i===0?1:0}));
   return {vehicles,drivers,jobs};
 }
 function install(app,demo){
   const {view}=app;
   const a=document.querySelector('.sb-nav a[data-v="nakit"]');
   if(a){const link=a.cloneNode(true);link.href='#lojistik';link.dataset.v='lojistik';link.removeAttribute('data-m');link.hidden=false;link.querySelector('span').textContent='Lojistik Merkezi';a.after(link)}
   function start(root,db,store,version){
     const write=demo||app.canWrite(),valid=()=>root.isConnected&&(demo||app.S.store===store);
     let week=monday(now().slice(0,10)),busy=false,filter='',editing='';
     const field=(k,l,v='',type='text')=>'<label>'+l+'<input name="'+k+'" required maxlength="90" type="'+type+'" value="'+esc(v)+'" '+(type==='number'?'min="0" max="10000000" step="0.01"':'')+'></label>';
     const num=(k,l,v)=>field(k,l,v,'number');
     const select=(k,l,arr,v)=>'<label>'+l+'<select name="'+k+'" required>'+arr.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>';
     const late=r=>(r.finished||now())>r.due;
     const display=d=>d.slice(0,10).split('-').reverse().join('.')+' '+d.slice(11);
     function draw(msg=''){
       const end=add(week,6),all=db.jobs.filter(x=>x.due.slice(0,10)>=week&&x.due.slice(0,10)<=end);
       const rows=all.filter(x=>!filter||(filter==='Geciken'?late(x)&&!x.finished:x.state===2)).sort((a,b)=>a.due.slice(0,10).localeCompare(b.due.slice(0,10))||a.vehicle.localeCompare(b.vehicle)||a.seq-b.seq||a.due.localeCompare(b.due));
       const total=fn=>all.reduce((n,x)=>n+fn(x),0),expense=total(cost),done=all.filter(x=>x.finished);
       const old=db.jobs.find(x=>x.id===editing)||{};
       root.innerHTML='<div class="row"><h1>Lojistik Merkezi</h1><button data-print>Yazdır / PDF</button></div><p>'+(demo?'Örnek filo · ':'')+'Teslim tarihine göre haftalık plan · Türkiye saati. Müşteri adresi yerine durak kodu kullan.</p><div role="status">'+esc(msg)+'</div>'+
       '<div class="tabs"><button data-week="-1">← Önceki</button><b>'+display(week)+' – '+display(end)+'</b><button data-week="1">Sonraki →</button></div>'+
       '<div class="metrics">'+[['Teslim edilen',done.length+' / '+all.length],['Geciken açık',all.filter(r=>!r.finished&&late(r)).length],['Planlanan maliyet',money(expense)],['Tahmini katkı',money(total(x=>x.revenue)-expense)]].map(([k,v])=>'<article><small>'+k+'</small><b>'+v+'</b></article>').join('')+'</div>'+
       '<section><h2>Haftalık lojistik raporu</h2><p>'+total(x=>x.km).toFixed(1)+' km · '+total(x=>x.km*x.liters/100).toFixed(1)+' litre · Yakıt '+money(total(x=>x.km*x.liters*x.fuel/100))+' · Diğer giderler '+money(total(x=>x.extra+x.km*x.rate))+'</p><p>Teslimat geliri '+money(total(x=>x.revenue))+' · Zamanında teslim '+done.filter(x=>!late(x)).length+' / '+done.length+'. Katkı, teslimat gelirinden girilen taşıma giderleri düşülerek hesaplanır.</p></section>'+
       (write?'<details '+(!db.vehicles.length||!db.drivers.length?'open':'')+'><summary>Araç ve sürücü ekle</summary><form class="grid" data-type="vehicle">'+field('name','Araç kodu')+num('liters','Litre / 100 km',8)+num('rate','Yakıt dışı TL / km',0)+'<button>Araç ekle</button></form><form class="grid" data-type="driver">'+field('name','Sürücü adı veya kodu')+'<button>Sürücü ekle</button></form></details>':'')+
       (write&&db.vehicles.length&&db.drivers.length?'<details '+(editing?'open':'')+'><summary>'+(editing?'Sevkiyatı düzenle':'Yeni sevkiyat planla')+'</summary><form class="grid" data-type="job">'+field('ref','Sipariş kodu',old.ref)+field('place','Durak',old.place)+select('vehicle','Araç',db.vehicles.map(v=>v.name),old.vehicle)+select('driver','Sürücü',db.drivers,old.driver)+field('due','Teslim zamanı',old.due||week+'T12:00','datetime-local')+num('seq','Durak sırası',old.seq??1)+num('km','Bu etabın km değeri',old.km)+num('fuel','TL / litre',old.fuel)+num('extra','Ek gider TL',old.extra??0)+num('revenue','Teslimat geliri TL',old.revenue)+'<button class="primary">Sevkiyatı kaydet</button></form></details>':'')+
       '<div class="tabs">'+['','Geciken','Teslim edildi'].map(f=>'<button data-filter="'+f+'" aria-current="'+(f===filter)+'">'+(f||'Tüm duraklar')+'</button>').join('')+'</div>'+
       (rows.map(r=>'<article><div class="row"><h2>'+r.seq+' · '+esc(r.place)+' / '+esc(r.ref)+'</h2><b class="'+(late(r)?'late':'')+'">'+['Planlandı','Yolda','Teslim edildi'][r.state]+(late(r)?' · Gecikmeli':'')+'</b></div><p>'+display(r.due)+' · '+esc(r.vehicle)+' · '+esc(r.driver)+'</p><p>'+r.km+' km · Maliyet '+money(cost(r))+' · Katkı '+money(r.revenue-cost(r))+'</p>'+
       (r.finished?'<p>'+display(r.finished)+' · Belge '+esc(r.proof)+' · '+esc(r.approval)+'</p>':!write?'':r.state===0?'<button data-edit="'+r.id+'">Düzenle</button> <button class="primary" data-start="'+r.id+'">Yola çıkar</button>':'<form class="grid" data-type="finish" data-id="'+r.id+'">'+field('proof','Teslim belgesi numarası')+select('approval','Müşteri onayı',['Onay bekliyor','Onay alındı','İtiraz var'])+'<button>Teslimatı kaydet</button></form>')+
       (write&&r.finished&&r.approval!=='Onay alındı'?'<button data-confirm="'+r.id+'">Alınan onayı kaydet</button>':'')+'</article>').join('')||'<p>Bu görünümde sevkiyat yok.</p>')+
       '<p>Belge numarası ve onay durumu ekip tarafından kaydedilir. Otomatik mesaj gönderilmez. <a href="#depo">Depo Yönetimi →</a></p>';
     }
     const note=m=>{const n=root.querySelector('[role=status]');n.textContent=m;n.scrollIntoView({block:'nearest'})};
     async function save(next){
       if(!valid()||!write||busy)return;
       busy=true;root.inert=true;
       try{
         if(demo){app.DS.logistics=next;app.dsave()}
         else{
           const t=app.sb.from('biz_records');
           const q=version?t.update({data:next}).eq('id',version.id).eq('store_id',store.id).eq('kind','logistics').eq('updated_at',version.updated_at):t.insert({store_id:store.id,kind:'logistics',title:'Lojistik Merkezi',data:next});
           const r=await q.select('id,updated_at').single();if(r.error)throw Error('Kayıt yapılamadı. Yetki ve güncel kayıtları kontrol et.');version=r.data;
         }
         db=next;editing=filter='';draw('Kaydedildi.');
       }catch(e){note(e.message)}finally{busy=false;root.inert=false}
     }
     root.onclick=e=>{
       const b=e.target.closest('button');if(!b||busy)return;
       const d=b.dataset;
       if('print'in d)return window.print();
       if(d.week){week=add(week,7*Number(d.week));editing='';return draw()}
       if('filter'in d){filter=d.filter;return draw()}
       if(!write)return;
       if(d.edit){editing=d.edit;draw();root.querySelector('[data-type="job"]').scrollIntoView({block:'center'});return}
       const next=structuredClone(db),r=next.jobs.find(x=>x.id===(d.start||d.confirm));
       if(!r)return;
       if(d.start&&r.state===0)r.state=1;
       else if(d.confirm&&r.finished)r.approval='Onay alındı';else return;
       save(next);
     };
     root.onsubmit=e=>{
       e.preventDefault();if(!valid()||!write||busy)return;
       const f=e.target,v=Object.fromEntries([...new FormData(f)].map(([k,x])=>[k,x.trim()])),next=structuredClone(db);
       if(Object.values(v).some(x=>!x))return note('Tüm alanları doldur.');
       const same=(a,b)=>a.toLocaleLowerCase('tr')===b.toLocaleLowerCase('tr');
       switch(f.dataset.type){
         case 'driver':
           if(next.drivers.some(x=>same(x,v.name)))return note('Sürücü zaten kayıtlı.');
           next.drivers.push(v.name);break;
         case 'vehicle':
           if(next.vehicles.some(x=>same(x.name,v.name)))return note('Araç zaten kayıtlı.');
           next.vehicles.push({name:v.name,liters:+v.liters,rate:+v.rate});break;
         case 'job':{
           for(const key of ['km','seq','fuel','revenue','extra'])v[key]=Number(v[key]);
           if(!Number.isInteger(v.seq)||v.seq<1)return note('Durak sırası pozitif tam sayı olmalı.');
           const vehicle=next.vehicles.find(x=>x.name===v.vehicle);
           if(next.jobs.some(x=>x.id!==editing&&(same(x.ref,v.ref)||(x.vehicle===v.vehicle&&x.due.slice(0,10)===v.due.slice(0,10)&&x.seq===v.seq)||(x.due===v.due&&(x.driver===v.driver||x.vehicle===v.vehicle)))))return note('Sipariş, araç sırası veya teslim saati çakışıyor.');
           next.jobs=next.jobs.filter(x=>x.id!==editing);
           next.jobs.push({...v,liters:vehicle.liters,rate:vehicle.rate,id:editing||id(),state:0});week=monday(v.due.slice(0,10));break;
         }
         case 'finish':{
           const r=next.jobs.find(x=>x.id===f.dataset.id);if(!r||r.state!==1)return;
           Object.assign(r,v,{state:2,finished:now()});break;
         }
         default:return;
       }
       save(next);
     };
     draw();
   }
   if(demo)app.V.lojistik=()=>{
     const key=id();queueMicrotask(()=>{const el=view.querySelector('[data-fleet="'+key+'"]');if(el)start(el,app.DS.logistics||=sample())});
     return '<div class="crm" data-fleet="'+key+'"></div>';
   };
   else app.VIEWS.lojistik=async()=>{
     if(app.needStore())return;
     const store=app.S.store,el=document.createElement('div');el.className='crm';el.textContent='Sevkiyatlar yükleniyor…';view.replaceChildren(el);
     const {data,error}=await app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind','logistics').maybeSingle();
     if(!el.isConnected||store!==app.S.store)return;
     if(error){el.textContent='Sevkiyatlar alınamadı.';return}
     start(el,data?.data||{jobs:[],vehicles:[],drivers:[]},store,data);
   };
 }
 (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
 document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
