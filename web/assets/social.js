(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const money=x=>x.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const now=()=>new Date(Date.now()+10800000).toISOString().slice(0,16);
 const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
 const id=()=>crypto.randomUUID();
 const monday=d=>add(d,-((new Date(d).getUTCDay()+6)%7));
 function sample(){
   const d=monday(now().slice(0,10));
   return {posts:['Yeni koleksiyon','Kulis videosu','Ürün rehberi'].map((title,i)=>({id:id(),title,channel:['Instagram','TikTok','YouTube'][i],at:add(d,i*2)+(i?'T18:00':'T00:00'),state:['Yayımlandı','Planlandı','Taslak'][i],caption:['Yeni koleksiyon yayında. Favori renginiz hangisi?','Hazırlık sürecine birlikte bakalım!',''][i],views:i?0:2400,actions:i?0:144,clicks:i?0:36}))};
 }
 function install(app,demo){
   const {view}=app;
   const a=document.querySelector('.sb-nav a[data-v="nakit"]');
   if(a){const link=a.cloneNode(true);link.href='#icerik';link.dataset.v='icerik';link.removeAttribute('data-m');link.hidden=false;link.querySelector('span').textContent='İçerik Takvimi';a.after(link)}
   function start(root,db,store,version,products=[]){
     const write=demo||app.canWrite(),valid=()=>root.isConnected&&(demo||app.S.store===store);
     let selected='',editing='',mode='',busy=false,week=monday(now().slice(0,10)),filter='';
     const channels=['Instagram','TikTok','YouTube','Facebook','LinkedIn','X','Pinterest'];
     const status=['Taslak','Planlandı','Yayımlandı'];
     const opts=(xs,v)=>xs.map(t=>'<option '+(t===v?'selected':'')+'>'+esc(t)+'</option>').join('');
     const note=t=>root.querySelector('[role=status]').textContent=t;
     const fmt=d=>d.split('-').reverse().join('.');
     const input=(k,l,v='',type='text')=>'<label>'+l+'<input required maxlength="100" name="'+k+'" type="'+type+'" value="'+esc(v)+'" '+(type==='number'?'min="0" max="999999999"':'')+'></label>';
     function draw(msg=''){
       const days=Array.from({length:7},(_,i)=>add(week,i));
       const items=db.posts.filter(p=>days.includes(p.at.slice(0,10))&&(!filter||p.channel===filter)).sort((a,b)=>a.at.localeCompare(b.at));
       const live=items.filter(p=>p.state===status[2]),x=db.posts.find(p=>p.id===selected)||{};
       const sum=(k,a=live)=>a.reduce((n,p)=>n+p[k],0);
       const rate=a=>sum('views',a)?'%'+(100*sum('actions',a)/sum('views',a)).toLocaleString('tr-TR',{maximumFractionDigits:2}):'—';
       root.innerHTML='<h1>İçerik Takvimi</h1><p>Türkiye saati · Paylaşımlar ve performans verileri elle kaydedilir.</p><p role="status">'+esc(msg)+'</p><div class="row"><button data-week="-7">← Önceki hafta</button><button data-week="0">Bugün</button><button data-week="7">Sonraki hafta →</button><select aria-label="Kanal filtresi" data-filter><option value="">Tüm kanallar</option>'+opts(channels,filter)+'</select></div><div class="metrics">'+[['İçerik',items.length],['Yayımlanan',live.length],['Görüntülenme',sum('views')],['Etkileşim oranı',rate(live)],['Tıklama',sum('clicks')]].map(([l,n])=>'<article><small>'+l+'</small><b>'+n+'</b></article>').join('')+'</div><div class="grid"><section><h2>Haftalık plan</h2>'+
       days.map((d,i)=>'<article><b>'+['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'][i]+' · '+fmt(d)+'</b>'+items.filter(p=>p.at.startsWith(d)).map(p=>'<p><button data-id="'+esc(p.id)+'">'+esc(p.at.slice(11)+' · '+p.channel+' · '+p.title)+'</button> '+esc(p.state)+(p.state==='Planlandı'&&p.at<now()?' · Zamanı geçti':'')+'</p>').join('')+'</article>').join('')+
       '<h2>Kanal performansı</h2><p>Yayımlanan içeriklerin etkileşim sayısı / görüntülenme</p>'+channels.map(c=>{const a=live.filter(p=>p.channel===c);return a.length?'<p>'+c+' · '+sum('actions',a)+' / '+sum('views',a)+' · '+rate(a)+'</p>':''}).join('')+'</section><section><h2>'+(selected?'İçerik ayrıntısı':'Yeni içerik')+'</h2>'+(write?'<button data-new>+ Yeni içerik</button>':'')+
       '<form class="pn-form"><fieldset style="border:0;padding:0;min-width:0" '+(write?'':'disabled')+'>'+input('title','Konu veya kampanya',x.title)+input('at','Tarih ve saat',x.at||((days.includes(now().slice(0,10))?now().slice(0,10):week)+'T18:00'),'datetime-local')+'<label>Kanal<select name="channel">'+opts(channels,x.channel||filter)+'</select></label><label>Durum<select name="state">'+opts(status,x.state)+'</select></label>'+
       (products.length?'<label>AI taslağı için ürün<select name="product"><option value="">Ürün seç</option>'+products.map(p=>'<option value="'+esc(p.ext_id)+'">'+esc(p.title)+'</option>').join('')+'</select></label>':'')+
       '<button type="button" data-draft>Taslak öner</button><small>'+(demo?'Demo örnek metin kullanır.':'Ürün seçilirse ürün ve konu AI ilan aracına gönderilir. Ürün seçilmezse şablon kullanılır.')+'</small><div data-suggestion></div><label>Paylaşım metni<textarea rows="6" name="caption" maxlength="4000">'+esc(x.caption)+'</textarea></label>'+
       input('views','Görüntülenme',x.views||0,'number')+input('actions','Etkileşim',x.actions||0,'number')+input('clicks','Tıklama',x.clicks||0,'number')+(write?'<button class="primary">Takvime kaydet</button>':'')+'</fieldset><button type="button" data-copy>Metni kopyala</button></form></section></div>';
     }
     root.onchange=e=>{if(e.target.hasAttribute('data-filter')){filter=e.target.value;selected='';draw()}};
     root.onclick=async e=>{
       const b=e.target.closest('button');if(!b||busy||!valid())return;
       const d=b.dataset,f=root.querySelector('form').elements;
       if(d.week!=null){week=+d.week?add(week,+d.week):monday(now().slice(0,10));selected='';return draw()}
       if(d.id||d.new!=null){selected=d.id||'';return draw()}
       if(d.copy!=null){try{await navigator.clipboard.writeText(f.caption.value);note('Metin kopyalandı.')}catch{note('Metni seçerek kopyalayın.')}return}
       if(d.apply!=null){f.caption.value=root.querySelector('[data-text]').textContent;return}
       if(d.draft!=null){
         const title=f.title.value.trim(),channel=f.channel.value,out=root.querySelector('[data-suggestion]');
         if(!title)return note('Önce bir konu girin.');
         let text=title+' hakkında en çok neyi merak ediyorsunuz? Yorumlarda paylaşın.';
         if(['TikTok','YouTube'].includes(channel))text=title+' hakkında üç kısa ipucu! Videoyu izleyin ve en çok hangisini kullanacağınızı yazın.';
         if(f.product?.value&&!demo){
           b.disabled=true;out.textContent='Hazırlanıyor…';
           try{
             const r=await app.sb.functions.invoke('ai-tool',{body:{store_id:store.id,action:'listing',product:f.product.value,note:channel+' için kısa paylaşım açıklaması yaz. Konu: '+title}});
             text=r.data?.result?.description;if(!text)throw Error();
           }catch{out.textContent='AI yanıtı alınamadı. Ürünü kaldırarak şablon deneyin.';return}finally{b.disabled=false}
         }
         out.innerHTML='<p data-text>'+esc(text.slice(0,4000))+'</p><button type="button" data-apply>Metne aktar</button>';
       }
     };
     root.onsubmit=e=>{
       e.preventDefault();if(!valid()||!write||busy)return;
       const x=Object.fromEntries(new FormData(e.target));delete x.product;x.title=x.title.trim();
       if(!x.title||x.state==='Yayımlandı'&&x.at>now())return note('Konuyu ve yayın tarihini kontrol edin.');
       for(const k of ['views','actions','clicks'])x[k]=Number(x[k]);
       x.id=selected||id();week=monday(x.at.slice(0,10));filter='';
       return save({posts:[x,...db.posts.filter(p=>p.id!==x.id)]},x.id);
     };
     async function save(next,target=selected){
       if(!valid()||!write||busy)return;
       busy=true;root.inert=true;
       try{
         if(demo){app.DS.social_calendar=next;app.dsave()}
         else{
           const t=app.sb.from('biz_records');
           const q=version?t.update({data:next}).eq('id',version.id).eq('store_id',store.id).eq('kind','social_calendar').eq('updated_at',version.updated_at):t.insert({store_id:store.id,kind:'social_calendar',title:'İçerik Takvimi',data:next});
           const r=await q.select('id,updated_at').single();if(r.error)throw Error('Kayıt yapılamadı. Yetki ve güncel kayıtları kontrol et.');version=r.data;
         }
         db=next;selected=target;editing=mode='';draw('Kaydedildi.');
       }catch(e){note(e.message)}finally{busy=false;root.inert=false}
     }
     draw();
   }
   if(demo)app.V.icerik=()=>{
     const key=id();queueMicrotask(()=>{const el=view.querySelector('[data-social_calendar="'+key+'"]');if(el)start(el,app.DS.social_calendar||=sample())});
     return '<div class="crm" data-social_calendar="'+key+'"></div>';
   };
   else app.VIEWS.icerik=async()=>{
     if(app.needStore())return;
     const store=app.S.store,el=document.createElement('div');el.className='crm';el.textContent='İçerikler yükleniyor…';view.replaceChildren(el);
     const {data,error}=await app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind','social_calendar').maybeSingle();
     if(!el.isConnected||store!==app.S.store)return;
     if(error){el.textContent='İçerikler alınamadı.';return}
     const result=store.connected_at?await app.sb.from('products').select('ext_id,title').eq('store_id',store.id).order('title').limit(500):{};
     if(el.isConnected&&store===app.S.store)start(el,data?.data||{posts:[]},store,data,result.data||[]);
   };
 }
 (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
 document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
