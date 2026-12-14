(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const money=x=>x.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const now=()=>new Date(Date.now()+10800000).toISOString().slice(0,16);
 const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
 const id=()=>crypto.randomUUID();
 function sample(){
   const d=now().slice(0,10);
   return {subscriptions:['Bulut depolama','İnternet','Tasarım paketi'].map((name,i)=>{
     const due=add(d,[3,-1,40][i]);return {id:id(),name,category:i===1?'İletişim':'Yazılım',price:[35000,75000,480000][i],period:i===2?12:1,due,anchor:Number(due.slice(-2)),unused:i===2,history:[]};
   })};
 }
 function advance(x){
   const [y,m]=x.due.split('-').map(Number),target=m-1+x.period;
   const end=new Date(Date.UTC(y,target+1,0)).getUTCDate();
   return new Date(Date.UTC(y,target,Math.min(x.anchor,end))).toISOString().slice(0,10);
 }
 function install(app,demo){
   const {view}=app;
   const a=document.querySelector('.sb-nav a[data-v="nakit"]');
   if(a){const link=a.cloneNode(true);link.href='#abonelik';link.dataset.v='abonelik';link.removeAttribute('data-m');link.hidden=false;link.querySelector('span').textContent='Abonelik Yönetimi';a.after(link)}
   function start(root,db,store,version){
     const write=demo||app.canWrite(),valid=()=>root.isConnected&&(demo||app.S.store===store);
     let selected=db.subscriptions[0]?.id,editing='',mode=selected?'':'new',busy=false;
     const today=()=>now().slice(0,10),date=d=>d.split('-').reverse().join('.'),tl=n=>money(n/100);
     const current=()=>db.subscriptions.find(x=>x.id===selected);
     const note=t=>root.querySelector('[role=status]').textContent=t;
     const annual=x=>x.price*(12/x.period),sum=xs=>xs.reduce((s,x)=>s+annual(x),0);
     const labels={1:'Aylık',3:'Üç aylık',6:'Altı aylık',12:'Yıllık'};
     const field=(k,l,v='',type='text')=>'<label>'+l+'<input required maxlength="90" name="'+k+'" value="'+esc(v)+'" type="'+type+'" '+(type==='number'?'min="0.01" step="0.01" max="999999999"':type==='date'?'max="9998-12-31"':'')+'></label>';
     function draw(msg=''){
       const active=db.subscriptions.filter(x=>!x.paused),year=sum(active),unused=active.filter(x=>x.unused);
       const list=db.subscriptions.slice().sort((a,b)=>Number(!!a.paused)-Number(!!b.paused)||a.due.localeCompare(b.due));
       const x=mode==='new'?null:current(),last=x?.history.at(-1);
       const metrics=[['Aktif abonelik',active.length],['Aylık ortalama',tl(year/12)],['Yıllık karşılık',tl(year)],['Olası yıllık tasarruf',tl(sum(unused))]];
       root.innerHTML='<h1>Abonelik Yönetimi</h1><div class="row"><a href="#gider">Giderler →</a><a href="#sozlesme">Sözleşme Merkezi →</a></div><p role="status">'+esc(msg)+'</p><div class="metrics">'+metrics.map(([l,v])=>'<article><small>'+l+'</small><b>'+v+'</b></article>').join('')+'</div><p>Yıllık karşılık bugünkü ücretlerle hesaplanır. Olası tasarruf, kullanmadığını belirttiğin aktif hizmetlerin yıllık toplamıdır.</p><div class="grid"><section><h2>Ödeme takvimi</h2>'+
       (write?'<button class="primary" data-op="new">+ Yeni abonelik</button>':'')+
       (list.map(t=>'<article><button data-id="'+esc(t.id)+'" class="'+(x===t?'primary':'')+'">'+esc(t.name)+'</button><p>'+labels[t.period]+' · '+tl(t.price)+' · '+(t.paused?'Takip durduruldu':date(t.due))+'</p>'+(!t.paused&&t.due<=add(today(),30)?'<div class="call">'+(t.due<today()?'Vadesi geçti':t.due===today()?'Bugün ödenecek':'30 gün içinde yenileniyor')+'</div>':'')+(t.unused&&!t.paused?'<small>Kullanılmıyor · '+tl(annual(t))+' / yıl</small>':'')+'</article>').join('')||'<p>Henüz abonelik yok.</p>')+'</section><section>'+
       (write&&mode?'<h2>'+(x?'Aboneliği düzenle':'Yeni abonelik')+'</h2><form class="pn-form">'+field('name','Hizmet veya plan adı',x?.name)+field('category','Kategori',x?.category||'Yazılım')+field('price','Dönem ücreti (TL)',x?x.price/100:'','number')+'<label>Ödeme sıklığı<select name="period">'+Object.entries(labels).map(([n,l])=>'<option value="'+n+'" '+(+n===x?.period?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+field('due','Sıradaki ödeme',x?.due||today(),'date')+'<label><input name="unused" type="checkbox" '+(x?.unused?'checked':'')+'> Kullanmıyorum</label><div class="row"><button class="primary">Kaydet</button>'+(selected?'<button type="button" data-op="cancel">Vazgeç</button>':'')+'</div></form>':
       !x?'Bir abonelik seçin.':'<h2>'+esc(x.name)+'</h2><p>'+esc(x.category)+' · '+labels[x.period]+' · '+tl(x.price)+'</p><p>'+(x.paused?'Takip durduruldu':'Sonraki ödeme · '+date(x.due))+'</p><p>Yıllık karşılık · '+tl(annual(x))+'</p>'+
       (write?'<p>Buradaki işlemler yalnızca takibi günceller. Para çekilmez, sağlayıcıdaki abonelik değişmez ve gider kaydı oluşturulmaz.</p><div class="row"><button data-op="edit">Düzenle</button><button data-op="toggle">'+(x.paused?'Takibi başlat':'Takibi durdur')+'</button>'+(!x.paused?'<button class="primary" data-op="pay">Ödendi işaretle · '+date(x.due)+'</button>':'')+'</div>':'')+
       '<h2>Ödeme geçmişi</h2>'+(write&&last&&last.next===x.due?'<button data-op="undo">Son ödemeyi geri al</button>':'')+(x.history.slice().reverse().map(h=>'<article><b>'+tl(h.price)+'</b><p>Vade '+date(h.due)+' · Kayıt '+date(h.date)+'</p></article>').join('')||'<p>Henüz ödeme kaydı yok.</p>'))+'</section></div>';
     }
     const update=x=>save({subscriptions:db.subscriptions.map(t=>t.id===x.id?x:t)});
     root.onclick=e=>{
       const b=e.target.closest('button');if(!b||busy)return;
       const {op,id}=b.dataset,x=current();
       if(id){selected=id;mode='';return draw()}
       if(!write||!op)return;
       if(op==='toggle')return update({...x,paused:!x.paused});
       if(op==='pay'&&!x.paused){
         const next=advance(x);
         return update({...x,due:next,history:[...x.history,{price:x.price,date:today(),due:x.due,next}]});
       }
       if(op==='undo'&&x.history.at(-1)?.next===x.due)return update({...x,due:x.history.at(-1).due,history:x.history.slice(0,-1)});
       mode=op==='cancel'?'':op;draw();
     };
     root.onsubmit=e=>{
       e.preventDefault();if(!write||busy||!valid())return;
       const p=Object.fromEntries(new FormData(e.target)),x=current();
       p.name=p.name.trim();p.category=p.category.trim();
       if(!p.name||!p.category)return note('Hizmet ve kategori girin.');
       p.unused=!!p.unused;p.period=Number(p.period);p.price=Math.round(Number(p.price)*100);
       p.anchor=mode==='edit'&&x.due===p.due?x.anchor:Number(p.due.slice(-2));
       if(mode==='edit')return update({...x,...p});
       const item={...p,id:id(),history:[]};
       return save({subscriptions:[item,...db.subscriptions]},item.id);
     };
     async function save(next,target=selected){
       if(!valid()||!write||busy)return;
       busy=true;root.inert=true;
       try{
         if(demo){app.DS.subscriptions=next;app.dsave()}
         else{
           const t=app.sb.from('biz_records');
           const q=version?t.update({data:next}).eq('id',version.id).eq('store_id',store.id).eq('kind','subscriptions').eq('updated_at',version.updated_at):t.insert({store_id:store.id,kind:'subscriptions',title:'Abonelik Yönetimi',data:next});
           const r=await q.select('id,updated_at').single();if(r.error)throw Error('Kayıt yapılamadı. Yetki ve güncel kayıtları kontrol et.');version=r.data;
         }
         db=next;selected=target;editing=mode='';draw('Kaydedildi.');
       }catch(e){note(e.message)}finally{busy=false;root.inert=false}
     }
     draw();
   }
   if(demo)app.V.abonelik=()=>{
     const key=id();queueMicrotask(()=>{const el=view.querySelector('[data-subscriptions="'+key+'"]');if(el)start(el,app.DS.subscriptions||=sample())});
     return '<div class="crm" data-subscriptions="'+key+'"></div>';
   };
   else app.VIEWS.abonelik=async()=>{
     if(app.needStore())return;
     const store=app.S.store,el=document.createElement('div');el.className='crm';el.textContent='Abonelikler yükleniyor…';view.replaceChildren(el);
     const {data,error}=await app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind','subscriptions').maybeSingle();
     if(!el.isConnected||store!==app.S.store)return;
     if(error){el.textContent='Abonelikler alınamadı.';return}
     start(el,data?.data||{subscriptions:[]},store,data);
   };
 }
 (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
 document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
