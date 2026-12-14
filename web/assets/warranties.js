(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const money=x=>x.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const now=()=>new Date(Date.now()+10800000).toISOString().slice(0,16);
 const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
 const id=()=>crypto.randomUUID();
 function sample(){
   const d=now().slice(0,10);
   return {warranties:[{id:id(),ref:'G-104',customer:'Örnek Ofis',seller:'Örnek Teknik',product:'Klima',serial:'KL-44',start:add(d,-340),end:add(d,25),terms:'Örnek kapsam · Üretim kaynaklı arızalar',events:[{date:add(d,-1),state:'İncelemede',issue:'Klima su damlatıyor',fix:'Servis incelemesi başladı',parts:20000,labor:35000,ticket:'S-12'}]}]};
 }
 function install(app,demo){
   const {view}=app;
   const a=document.querySelector('.sb-nav a[data-v="nakit"]');
   if(a){const link=a.cloneNode(true);link.href='#garanti';link.dataset.v='garanti';link.removeAttribute('data-m');link.hidden=false;link.querySelector('span').textContent='Garanti ve Satış Sonrası';a.after(link)}
   function start(root,db,store,version,tickets){
     const write=demo||app.canWrite(),valid=()=>root.isConnected&&(demo||app.S.store===store);
     let selected=db.warranties[0]?.id,editing='',mode=selected?'':'new',busy=false;
     const today=()=>now().slice(0,10),date=d=>d.split('-').reverse().join('.'),tl=n=>money(n/100);
     const note=s=>root.querySelector('[role=status]').textContent=s;
     const current=()=>db.warranties.find(x=>x.id===selected);
     const status=x=>x.start>today()?'Başlamadı':x.end<today()?'Süresi doldu':x.end<=add(today(),30)?'30 gün içinde bitiyor':'Aktif';
     const cost=x=>x.events.reduce((a,e)=>a+e.parts+e.labor,0);
     const field=(name,label,value='',type='text',req=true)=>'<label>'+label+'<input name="'+name+'" maxlength="110" type="'+type+'" '+(req?'required ':'')+(type==='number'?'min="0" max="99999999" step="0.01" ':'')+'value="'+esc(value)+'"></label>';
     const states=['Talep alındı','İncelemede','İşlemde','Tamamlandı','Teslim edildi'];
     function draw(msg=''){
       const items=db.warranties,x=mode==='new'?null:current(),last=x?.events.at(-1);
       const metrics=[['Garanti kartı',items.length],['30 gün içinde biten',items.filter(t=>status(t).startsWith('30')).length],['Süresi dolan',items.filter(t=>status(t)==='Süresi doldu').length],['Servis maliyeti',tl(items.reduce((a,t)=>a+cost(t),0))]];
       const message=x?'Merhaba '+x.customer+', '+x.product+' için '+x.ref+' numaralı garanti kaydınızın tarihleri '+date(x.start)+' – '+date(x.end)+'.'+(last?' Son servis durumu '+last.state.toLocaleLowerCase('tr')+' ('+date(last.date)+').':''):'';
       root.innerHTML='<h1>Garanti ve Satış Sonrası</h1><div class="row"><a href="#servis">Servis Masası →</a><a href="#bakim">Bakım Kartı →</a></div><div class="metrics">'+metrics.map(([l,n])=>'<article><small>'+l+'</small><b>'+n+'</b></article>').join('')+'</div><p role="status">'+esc(msg)+'</p><div class="grid"><section><h2>Garanti kayıtları</h2><div class="row">'+(write?'<button class="primary" data-op="new">+ Yeni garanti</button>':'')+'<input aria-label="Garanti ara" type="search" placeholder="Müşteri, seri no veya ürün"></div>'+
       (items.slice().sort((a,b)=>a.end.localeCompare(b.end)).map(t=>'<article data-item><button data-id="'+esc(t.id)+'" class="'+(t===x?'primary':'')+'">'+esc(t.ref)+' · '+esc(t.product)+'</button><p>'+esc(t.customer)+' · '+esc(t.serial)+'</p><small>'+date(t.end)+' · '+status(t)+'</small></article>').join('')||'<p>Henüz garanti kaydı yok.</p>')+'</section><section>'+
       (mode&&write?'<h2>'+(x?'Kartı düzenle':'Yeni garanti')+'</h2><form data-card class="pn-form">'+field('ref','Belge numarası',x?.ref)+field('seller','Satıcı veya sağlayıcı',x?.seller||store?.name)+field('customer','Müşteri',x?.customer)+field('product','Ürün ve model',x?.product)+field('serial','Seri numarası',x?.serial)+field('start','Başlangıç',x?.start||today(),'date')+field('end','Bitiş',x?.end,'date')+'<label>Kapsam ve koşullar<textarea required maxlength="1500" rows="4" name="terms">'+esc(x?.terms)+'</textarea></label><button class="primary">Kartı kaydet</button>'+(selected?'<button data-op="cancel" type="button">Vazgeç</button>':'')+'</form>':
       !x?'Bir kart seçin.':'<article data-certificate><h2>Garanti belgesi · '+esc(x.ref)+'</h2><p>Sağlayıcı · '+esc(x.seller)+'</p><p>Müşteri · '+esc(x.customer)+'</p><p>Ürün · '+esc(x.product)+' · '+esc(x.serial)+'</p><p>'+date(x.start)+' – '+date(x.end)+'</p><h3>Kapsam ve koşullar</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(x.terms)+'</p>'+(demo?'<b>Örnek belge · Demo</b>':'')+'</article><div class="row"><button data-op="print">Yazdır / PDF</button>'+(write?'<button data-op="edit">Kartı düzenle</button>':'')+'</div><h2>Müşteri mesajı</h2><textarea aria-label="Mesaj taslağı" rows="4">'+esc(message)+'</textarea><button data-op="copy">Mesajı kopyala</button><h2>Servis geçmişi · '+tl(cost(x))+'</h2>'+
       x.events.slice().reverse().map(e=>'<article><b>'+date(e.date)+' · '+esc(e.state)+'</b><p>'+esc(e.issue)+'</p><p>'+esc(e.fix)+'</p><small>Parça '+tl(e.parts)+' · İşçilik '+tl(e.labor)+'</small></article>').join('')+
       (write?'<h2>Servis hareketi ekle</h2><p>Yalnızca bu işlemde oluşan ek giderleri girin. Servis Masası kaydı değişmez.</p><form class="pn-form"><label>Servis Masası talebi<select name="ticket"><option value="">Elle gir</option>'+tickets.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.title)+'</option>').join('')+'</select></label>'+field('date','İşlem tarihi',today(),'date')+field('issue','Arıza veya talep')+field('fix','Yapılan işlem','','text',false)+'<label>Durum<select name="state">'+states.map(t=>'<option>'+t+'</option>').join('')+'</select></label>'+field('parts','Parça maliyeti (TL)',0,'number')+field('labor','İşçilik (TL)',0,'number')+'<button class="primary">Hareketi kaydet</button></form>':''))+'</section></div>';
     }
     root.oninput=e=>{if(e.target.type==='search')root.querySelectorAll('[data-item]').forEach(a=>a.hidden=!a.textContent.toLocaleLowerCase('tr').includes(e.target.value.trim().toLocaleLowerCase('tr')))};
     root.onchange=e=>{
       if(e.target.name!=='ticket')return;
       const t=tickets.find(z=>z.id===e.target.value),f=e.target.form.elements;
       f.issue.value=t?.issue||'';f.fix.value=t?.fix||'';f.state.value=t?.done?'Tamamlandı':states[0];
     };
     root.onclick=async e=>{
       const b=e.target.closest('button');if(!b||busy||!valid())return;
       const {op,id}=b.dataset;
       if(id){selected=id;mode='';return draw()}
       if(op==='copy'){try{await navigator.clipboard.writeText(root.querySelector('[aria-label="Mesaj taslağı"]').value);note('Mesaj kopyalandı.')}catch{note('Metni seçip kopyalayın.')}return}
       if(op==='print'){
         const w=window.open('','_blank');if(!w)return note('Belgeyi açmak için açılır pencereye izin verin.');
         w.opener=null;w.document.title='Garanti belgesi';w.document.body.style.cssText='font:17px/1.65 system-ui;margin:8%;color:#153d2e';
         w.document.body.append(root.querySelector('[data-certificate]').cloneNode(true));w.focus();w.print();return;
       }
       if(op&&write){mode=op==='cancel'?'':op;draw()}
     };
     root.onsubmit=e=>{
       e.preventDefault();if(!write||busy||!valid())return;
       const p=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()])),x=current(),update=y=>save({warranties:db.warranties.map(t=>t.id===selected?y:t)});
       if(e.target.hasAttribute('data-card')){
         if(Object.values(p).some(v=>!v)||p.start>p.end)return note('Tüm alanları ve tarih sırasını kontrol edin.');
         if(db.warranties.some(t=>(mode==='new'||t.id!==selected)&&t.ref.toLowerCase()===p.ref.toLowerCase()))return note('Bu belge numarası kayıtlı.');
         if(mode==='edit')return update({...x,...p});
         const item={...p,id:id(),events:[]};return save({warranties:[item,...db.warranties]},item.id);
       }
       if(!p.issue||p.date>today())return note('Talebi ve işlem tarihini kontrol edin.');
       if(p.ticket&&db.warranties.some(t=>t.id!==selected&&t.events.some(v=>v.ticket===p.ticket)))return note('Talep başka bir garantiye bağlı.');
       p.parts=Math.round(p.parts*100);p.labor=Math.round(p.labor*100);
       return update({...x,events:[...x.events,p].sort((a,b)=>a.date.localeCompare(b.date))});
     };
     async function save(next,target=selected){
       if(!valid()||!write||busy)return;
       busy=true;root.inert=true;
       try{
         if(demo){app.DS.warranties=next;app.dsave()}
         else{
           const t=app.sb.from('biz_records');
           const q=version?t.update({data:next}).eq('id',version.id).eq('store_id',store.id).eq('kind','warranties').eq('updated_at',version.updated_at):t.insert({store_id:store.id,kind:'warranties',title:'Garanti ve Satış Sonrası',data:next});
           const r=await q.select('id,updated_at').single();if(r.error)throw Error('Kayıt yapılamadı. Yetki ve güncel kayıtları kontrol et.');version=r.data;
         }
         db=next;selected=target;editing=mode='';draw('Kaydedildi.');
       }catch(e){note(e.message)}finally{busy=false;root.inert=false}
     }
     draw();
   }
   if(demo)app.V.garanti=()=>{
     const key=id();queueMicrotask(()=>{const el=view.querySelector('[data-warranties="'+key+'"]');if(el)start(el,app.DS.warranties||=sample(),null,null,(app.DS.bz2?.tk||[]).map(t=>({id:t.id,title:t.who+" · "+t.t,issue:t.t,fix:t.fix,done:t.st==="cozuldu"})))});
     return '<div class="crm" data-warranties="'+key+'"></div>';
   };
   else app.VIEWS.garanti=async()=>{
     if(app.needStore())return;
     const store=app.S.store,el=document.createElement('div');el.className='crm';el.textContent='Garantiler yükleniyor…';view.replaceChildren(el);
     const {data,error}=await app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind','warranties').maybeSingle();
     if(!el.isConnected||store!==app.S.store)return;
     if(error){el.textContent='Garantiler alınamadı.';return}
     const tickets=[];
     for(;;){
       const res=await app.sb.from('biz_records').select('id,title,data,status').eq('store_id',store.id).eq('kind','ticket').order('id').range(tickets.length,tickets.length+499);
       if(!el.isConnected||store!==app.S.store)return;
       if(res.error){el.textContent='Servis kayıtları alınamadı.';return}
       tickets.push(...res.data.map(t=>({id:t.id,title:t.title,issue:t.data?.issue||t.title,fix:t.data?.fix,done:t.status==='cozuldu'})));if(res.data.length<500)break;
     }
     start(el,data?.data||{warranties:[]},store,data,tickets);
   };
 }
 (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
 document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
