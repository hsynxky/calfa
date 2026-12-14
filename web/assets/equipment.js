(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const money=x=>x.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const now=()=>new Date(Date.now()+10800000).toISOString().slice(0,16);
 const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
 const id=()=>crypto.randomUUID();
 function sample(){
   const d=now().slice(0,10);
   return {equipment:['Dizüstü bilgisayar','Etiket yazıcısı','Servis aracı'].map((name,i)=>({id:id(),code:'DM-00'+(i+1),name,place:['Merkez','Depo','Şube'][i],price:[4200000,1400000,75000000][i],owner:['Ece','','Saha ekibi'][i],bought:add(d,-330),warranty:add(d,[20,35,240][i]),due:add(d,[60,-2,8][i]),history:[{date:add(d,-330),detail:'Satın alındı'},{date:add(d,-90),detail:'Periyodik bakım',cost:[120000,45000,550000][i]}]}))};
 }
 function install(app,demo){
   const {view}=app;
   const a=document.querySelector('.sb-nav a[data-v="nakit"]');
   if(a){const link=a.cloneNode(true);link.href='#demirbas';link.dataset.v='demirbas';link.removeAttribute('data-m');link.hidden=false;link.querySelector('span').textContent='Demirbaş Yönetimi';a.after(link)}
   function start(root,db,store,version){
     const write=demo||app.canWrite(),valid=()=>root.isConnected&&(demo||app.S.store===store);
     let selected=db.equipment[0]?.id,editing='',mode=selected?'':'new',busy=false;
     const today=()=>now().slice(0,10),date=d=>d?d.split('-').reverse().join('.'):'Belirtilmedi';
     const note=t=>root.querySelector('[role=status]').textContent=t;
     const current=()=>db.equipment.find(x=>x.id===selected);
     const cost=x=>x.history.reduce((a,e)=>a+(e.cost||0),0);
     const field=(name,label,value='',type='text',required=true)=>'<label>'+label+'<input name="'+name+'" maxlength="100" type="'+type+'" '+(required?'required ':'')+(type==='number'?'min="0" max="999999999" step="0.01" ':'')+'value="'+esc(value)+'"></label>';
     const alerts=x=>x.retired?[]:[[x.due,'Bakım'],[x.warranty,'Garanti']].filter(([d])=>d&&d<=add(today(),30)).map(([d,l])=>l+' · '+date(d)+(d<today()?(l==='Bakım'?' gecikti':' sona erdi'):''));
     function draw(msg=''){
       const x=mode==='new'?null:current(),items=db.equipment,active=items.filter(t=>!t.retired);
       const metrics=[['Aktif demirbaş',active.length],['Zimmetli',active.filter(t=>t.owner).length],['Aktiflerin alış bedeli',money(active.reduce((s,t)=>s+t.price,0)/100)],['Tüm bakım giderleri',money(items.reduce((s,t)=>s+cost(t),0)/100)]];
       const form=(kind,body,btn)=>'<form class="pn-form" data-kind="'+kind+'">'+body+'<button class="primary">'+btn+'</button></form>';
       root.innerHTML='<h1>Demirbaş Yönetimi</h1><p role="status">'+esc(msg)+'</p><div class="metrics">'+metrics.map(([l,n])=>'<article><small>'+l+'</small><b>'+n+'</b></article>').join('')+'</div><div class="grid"><section><h2>Envanter</h2><div class="row">'+(write?'<button data-op="new" class="primary">+ Yeni demirbaş</button>':'')+'<input aria-label="Envanterde ara" type="search" placeholder="Kod, ad, konum veya sorumlu"></div><p>Geçmiş ve önümüzdeki 30 güne ait uyarılar</p>'+
       (items.map(t=>'<article data-item><button data-id="'+esc(t.id)+'">'+esc(t.code)+' · '+esc(t.name)+'</button><p>'+esc(t.place)+' · '+esc(t.retired?'Kullanım dışı':t.owner||'Boşta')+'</p>'+alerts(t).map(a=>'<div class="call">'+esc(a)+'</div>').join('')+'</article>').join('')||'<p>Henüz kayıt yok.</p>')+'</section><section>'+
       (mode&&write?'<h2>'+(x?'Kartı düzenle':'Yeni demirbaş')+'</h2>'+form('card',field('code','Demirbaş kodu',x?.code)+field('name','Adı',x?.name)+field('place','Konum',x?.place)+field('serial','Seri numarası',x?.serial,'text',false)+field('bought','Alış tarihi',x?.bought||today(),'date')+field('price','Alış bedeli (TL)',(x?.price||0)/100,'number')+field('warranty','Garanti bitişi',x?.warranty,'date',false)+field('due','Sonraki bakım',x?.due,'date',false),'Kaydet')+(selected?'<button data-op="cancel">Vazgeç</button>':''):
       !x?'Bir kayıt seçin.':'<h2>'+esc(x.name)+'</h2><p>'+esc(x.code)+' · '+esc(x.place)+' · Seri no '+esc(x.serial||'—')+'</p><p>Alış '+date(x.bought)+' · '+money(x.price/100)+'</p><p>Garanti bitişi '+date(x.warranty)+' · Sonraki bakım '+date(x.due)+'</p><p>Bakım gideri '+money(cost(x)/100)+' · Toplam maliyet '+money((x.price+cost(x))/100)+'</p><b>'+esc(x.retired?'Kullanım dışı':x.owner||'Boşta')+'</b>'+
       (write?'<div class="row"><button data-op="edit">Kartı düzenle</button>'+(!x.owner?'<button data-op="toggle">'+(x.retired?'Kullanıma al':'Kullanım dışı bırak')+'</button>':'<button data-op="return">Zimmeti iade al</button>')+'</div>'+
       (x.retired?'':'<h2>Zimmet</h2>'+form('assign',field('owner','Sorumlu veya ekip kodu'),x.owner?'Devret':'Zimmetle')+'<h2>Bakım kaydı</h2>'+form('service',field('detail','Yapılan işlem')+field('date','İşlem tarihi',today(),'date')+field('cost','Tutar (TL)',0,'number')+field('due','Sonraki bakım',add(today(),90),'date',false),'Bakımı kaydet')):'')+
       '<h2>Hareket geçmişi</h2>'+x.history.slice().reverse().map(e=>'<article>'+date(e.date)+' · '+esc(e.detail)+(e.cost!=null?' · '+money(e.cost/100):'')+'</article>').join(''))+'</section></div>';
     }
     root.oninput=e=>{if(e.target.type==='search')root.querySelectorAll('[data-item]').forEach(a=>a.hidden=!a.textContent.toLocaleLowerCase('tr').includes(e.target.value.trim().toLocaleLowerCase('tr')))};
     function change(p,event){
       const x=current(),next={...x,...p,history:[...x.history,{date:today(),...event}]};
       return save({equipment:db.equipment.map(t=>t.id===x.id?next:t)});
     }
     root.onclick=e=>{
       const b=e.target.closest('button');if(!b||busy)return;
       const {op,id}=b.dataset,x=current();
       if(id){selected=id;mode='';return draw()}
       if(!write||!op)return;
       if(op==='return'&&x.owner)return change({owner:''},{detail:'İade · '+x.owner});
       if(op==='toggle'&&!x.owner)return change({retired:!x.retired},{detail:x.retired?'Kullanıma alındı':'Kullanım dışı bırakıldı'});
       mode=op==='cancel'?'':op;draw();
     };
     root.onsubmit=e=>{
       e.preventDefault();if(!write||busy||!valid())return;
       const p=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()])),x=current(),kind=e.target.dataset.kind;
       if(kind==='card'){
         if(!p.code||!p.name||!p.place)return note('Kod, ad ve konum gerekli.');
         if(db.equipment.some(t=>(mode==='new'||t.id!==selected)&&t.code.toLocaleUpperCase('tr')===p.code.toLocaleUpperCase('tr')))return note('Bu demirbaş kodu zaten kayıtlı.');
         if(p.bought>today()||[p.due,p.warranty].some(d=>d&&d<p.bought)||(mode==='edit'&&x.history.some(h=>h.cost!=null&&h.date<p.bought)))return note('Alış, garanti ve bakım tarihlerini kontrol edin.');
         p.price=Math.round(p.price*100);
         if(mode==='edit')return change(p,{detail:'Kart güncellendi'});
         const item={...p,id:id(),history:[{date:p.bought,detail:'Satın alındı'}]};
         return save({equipment:[item,...db.equipment]},item.id);
       }
       if(x.retired)return;
       if(kind==='assign'){
         if(!p.owner||p.owner===x.owner)return note('Yeni bir sorumlu girin.');
         return change({owner:p.owner},{detail:(x.owner?'Devir · '+x.owner+' → ':'Zimmet · ')+p.owner});
       }
       if(!p.detail||p.date<x.bought||p.date>today()||(p.due&&p.due<=p.date))return note('İşlem ve bakım tarihlerini kontrol edin.');
       const latest=x.history.filter(h=>h.cost!=null).some(h=>h.date>p.date);
       return change(latest?{}:{due:p.due},{detail:'Bakım · '+p.detail,date:p.date,cost:Math.round(p.cost*100)});
     };
     async function save(next,target=selected){
       if(!valid()||!write||busy)return;
       busy=true;root.inert=true;
       try{
         if(demo){app.DS.equipment=next;app.dsave()}
         else{
           const t=app.sb.from('biz_records');
           const q=version?t.update({data:next}).eq('id',version.id).eq('store_id',store.id).eq('kind','equipment').eq('updated_at',version.updated_at):t.insert({store_id:store.id,kind:'equipment',title:'Demirbaş Yönetimi',data:next});
           const r=await q.select('id,updated_at').single();if(r.error)throw Error('Kayıt yapılamadı. Yetki ve güncel kayıtları kontrol et.');version=r.data;
         }
         db=next;selected=target;editing=mode='';draw('Kaydedildi.');
       }catch(e){note(e.message)}finally{busy=false;root.inert=false}
     }
     draw();
   }
   if(demo)app.V.demirbas=()=>{
     const key=id();queueMicrotask(()=>{const el=view.querySelector('[data-equipment="'+key+'"]');if(el)start(el,app.DS.equipment||=sample())});
     return '<div class="crm" data-equipment="'+key+'"></div>';
   };
   else app.VIEWS.demirbas=async()=>{
     if(app.needStore())return;
     const store=app.S.store,el=document.createElement('div');el.className='crm';el.textContent='Demirbaşlar yükleniyor…';view.replaceChildren(el);
     const {data,error}=await app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind','equipment').maybeSingle();
     if(!el.isConnected||store!==app.S.store)return;
     if(error){el.textContent='Demirbaşlar alınamadı.';return}
     start(el,data?.data||{equipment:[]},store,data);
   };
 }
 (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
 document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
