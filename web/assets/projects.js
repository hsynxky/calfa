(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const money=x=>x.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const now=()=>new Date(Date.now()+10800000).toISOString().slice(0,16);
 const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
 const id=()=>crypto.randomUUID();
 function sample(){
   const d=now().slice(0,10);
   return {projects:[{id:id(),name:'Yaz koleksiyonu',end:add(d,7),budget:5000000,tasks:['Katalog onayı','Ürün çekimi','Kumaş seçimi'].map((name,i)=>({id:id(),name,owner:['Ece','Deniz','Ada'][i],stage:i,cost:[0,1200000,600000][i],due:add(d,[4,-1,-3][i])}))}]};
 }
 function install(app,demo){
   const {view}=app;
   const a=document.querySelector('.sb-nav a[data-v="nakit"]');
   if(a){const link=a.cloneNode(true);link.href='#proje';link.dataset.v='proje';link.removeAttribute('data-m');link.hidden=false;link.querySelector('span').textContent='Proje Yönetimi';a.after(link)}
   function start(root,db,store,version){
     const write=demo||app.canWrite(),valid=()=>root.isConnected&&(demo||app.S.store===store);
     let selected=db.projects[0]?.id,editing='',busy=false,mode=selected?'':'new';
     const stages=['Yapılacak','Devam ediyor','Tamamlandı'];
     const today=()=>now().slice(0,10),date=d=>d.split('-').reverse().join('.');
     const note=t=>root.querySelector('[role=status]').textContent=t;
     const field=(name,label,value='',type='text')=>'<label>'+label+'<input required maxlength="90" name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+(type==='number'?'min="0" step="0.01" max="999999999"':'')+'></label>';
     const current=()=>db.projects.find(x=>x.id===selected);
     const risk=(t,p)=>t.stage===2?'':t.due<today()?'Gecikti':t.due>p.end?'Proje bitişini aşıyor':t.due<=add(today(),2)?'Teslim yaklaştı':'';
     function draw(msg=''){
       const p=current(),tasks=(p?.tasks||[]).slice().sort((a,b)=>a.due.localeCompare(b.due));
       const t=tasks.find(x=>x.id===editing),spent=tasks.reduce((a,b)=>a+b.cost,0),done=tasks.filter(x=>x.stage===2).length;
       const form=x=>'<form class="row">'+x+'<button class="primary">Kaydet</button>'+(p?'<button type="button" data-action="cancel">Vazgeç</button>':'')+'</form>';
       const card=x=>'<article style="margin:12px 0;padding:14px;border:1px solid var(--line);border-radius:14px;overflow-wrap:anywhere"><b>'+esc(x.name)+'</b><p>'+esc(x.owner)+' · '+date(x.due)+'</p><small>'+money(x.cost/100)+'</small>'+(risk(x,p)?'<div class="call">'+risk(x,p)+'</div>':'')+(write?'<div class="row" data-task="'+x.id+'"><button data-action="edit">Düzenle</button>'+(x.stage?'<button data-action="back">← Geri</button>':'')+(x.stage<2?'<button data-action="next">'+(x.stage?'Bitir':'Başlat')+' →</button>':'')+'</div>':'')+'</article>';
       root.innerHTML='<h1>Proje Yönetimi</h1><p role="status">'+esc(msg)+'</p><div class="tabs">'+db.projects.map(x=>'<button data-project="'+x.id+'" class="'+(x===p?'active':'')+'">'+esc(x.name)+'</button>').join('')+(write?'<button data-action="new">+ Yeni proje</button>':'')+'</div>'+
       (write&&mode?'<section><h2>'+(mode==='new'?'Yeni proje':'Proje ayarları')+'</h2>'+form(field('name','Proje adı',mode==='new'?'':p.name)+field('end','Bitiş',mode==='new'?'':p.end,'date')+field('budget','Bütçe (TL)',mode==='new'?'':p.budget/100,'number'))+'</section>':!p?'<p>Henüz proje yok.</p>':
       '<section><div class="row"><h2>'+esc(p.name)+' · '+date(p.end)+'</h2>'+(write?'<button data-action="settings">Proje ayarları</button>':'')+'</div><div class="metrics">'+[['Tamamlanan',done+' / '+tasks.length],['Bütçe',money(p.budget/100)],['Harcama',money(spent/100)],[spent>p.budget?'Bütçe aşımı':'Kalan',money(Math.abs(p.budget-spent)/100)]].map(([l,v])=>'<article><small>'+l+'</small><b>'+v+'</b></article>').join('')+'</div><progress aria-label="Proje ilerlemesi" style="width:100%;accent-color:#218257" max="'+(tasks.length||1)+'" value="'+done+'"></progress>'+
       (p.end<today()&&done<tasks.length?'<p>Proje bitiş tarihi geçti.</p>':'')+'</section>'+
       (write?'<section><h2>'+(t?'Görevi düzenle':'Yeni görev')+'</h2>'+form(field('name','Görev',t?.name)+field('owner','Sorumlu',t?.owner)+field('due','Teslim',t?.due||p.end,'date')+field('cost','Harcama (TL)',(t?.cost||0)/100,'number'))+'</section>':'')+
       '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:14px">'+stages.map((s,i)=>{const a=tasks.filter(x=>x.stage===i);return '<section><h2>'+s+' · '+a.length+'</h2>'+(a.map(card).join('')||'<small>Bu aşamada görev yok.</small>')+'</section>'}).join('')+'</div>'+
       '<section><h2>Gecikme analizi</h2><p>'+tasks.filter(x=>risk(x,p)).length+' görev dikkat gerektiriyor.</p><small>'+(demo?'Demo tarih kurallarını kullanır.':'Analiz için görev adları, durumları ve tarihler AI hizmetine gönderilir.')+'</small><div><button data-action="analysis">Gecikmeleri incele</button></div><p aria-live="polite" data-answer></p></section>');
     }
     function update(p){return save({projects:db.projects.map(x=>x.id===p.id?p:x)})}
     root.onsubmit=e=>{
       e.preventDefault();if(!write||busy||!valid())return;
       const x=Object.fromEntries(new FormData(e.target)),p=current();
       if(!x.name.trim()||(!mode&&!x.owner.trim()))return note('Boş alanları doldurun.');
       if(mode){
         x.budget=Math.round(Number(x.budget)*100);
         if(mode==='new'){const n={...x,id:id(),tasks:[]};return save({projects:[n,...db.projects]},n.id)}
         return update({...p,...x});
       }
       x.cost=Math.round(Number(x.cost)*100);
       update({...p,tasks:editing?p.tasks.map(t=>t.id===editing?{...t,...x}:t):[...p.tasks,{...x,id:id(),stage:0}]});
     };
     root.onclick=async e=>{
       const b=e.target.closest('button');if(!b||busy||!valid())return;
       const a=b.dataset.action,p=current();
       if(b.dataset.project){selected=b.dataset.project;mode=editing='';return draw()}
       if(a==='analysis'){
         const out=root.querySelector('[data-answer]'),items=p.tasks.filter(x=>risk(x,p)).sort((x,y)=>x.due.localeCompare(y.due));
         if(!items.length){out.textContent='Yaklaşan veya geciken açık görev yok.';return}
         const context=items.map(x=>x.name+' · '+stages[x.stage]+' · '+x.due+' · '+risk(x,p)).join('\n');
         out.textContent=context.split('\n').join(' / ');
         if(demo)return;
         b.disabled=true;
         try{
           const r=await app.sb.functions.invoke('ai-tool',{body:{store_id:store.id,action:'biz',mode:'guide',context:'Proje bitişi '+p.end+'\n'+context.slice(0,11900),text:'Hangi görevler gecikti, hangileri teslim takvimini riske atıyor? Tarih sırasıyla kısaca açıkla.'}});
           if(!r.data?.result?.answer)throw Error();out.textContent=r.data.result.answer;
         }catch{out.textContent+=' · AI yanıtı alınamadı, takvim sonuçları gösteriliyor.'}finally{b.disabled=false}
         return;
       }
       if(!write||!a)return;
       const key=b.closest('[data-task]')?.dataset.task;
       if(a==='next'||a==='back')return update({...p,tasks:p.tasks.map(t=>t.id===key?{...t,stage:t.stage+(a==='next'?1:-1)}:t)});
       mode=['new','settings'].includes(a)?a:'';editing=a==='edit'?key:'';draw();
       if(editing)root.querySelector('form input').focus();
     };
     async function save(next,target=selected){
       if(!valid()||!write||busy)return;
       busy=true;root.inert=true;
       try{
         if(demo){app.DS.projects=next;app.dsave()}
         else{
           const t=app.sb.from('biz_records');
           const q=version?t.update({data:next}).eq('id',version.id).eq('store_id',store.id).eq('kind','projects').eq('updated_at',version.updated_at):t.insert({store_id:store.id,kind:'projects',title:'Proje Yönetimi',data:next});
           const r=await q.select('id,updated_at').single();if(r.error)throw Error('Kayıt yapılamadı. Yetki ve güncel kayıtları kontrol et.');version=r.data;
         }
         db=next;selected=target;editing=mode='';draw('Kaydedildi.');
       }catch(e){note(e.message)}finally{busy=false;root.inert=false}
     }
     draw();
   }
   if(demo)app.V.proje=()=>{
     const key=id();queueMicrotask(()=>{const el=view.querySelector('[data-projects="'+key+'"]');if(el)start(el,app.DS.projects||=sample())});
     return '<div class="crm" data-projects="'+key+'"></div>';
   };
   else app.VIEWS.proje=async()=>{
     if(app.needStore())return;
     const store=app.S.store,el=document.createElement('div');el.className='crm';el.textContent='Projeler yükleniyor…';view.replaceChildren(el);
     const {data,error}=await app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind','projects').maybeSingle();
     if(!el.isConnected||store!==app.S.store)return;
     if(error){el.textContent='Projeler alınamadı.';return}
     start(el,data?.data||{projects:[]},store,data);
   };
 }
 (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
 document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
