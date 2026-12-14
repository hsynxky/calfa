(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const topics=['Ürün','Teslimat','İletişim','Fiyat','Hizmet','Diğer'];
 const tips=['Ürün açıklamasıyla teslim edilen ürünü karşılaştır.','Geciken teslimatlarda müşteriye yeni tarihi bildir.','İlk yanıt süresini takip et.','Sepette görünen ek ücretleri incele.','Hizmet sonrası kısa bir kontrol listesi kullan.','Tekrarlanan sorunları ayrı ayrı incele.'];
 const uid=()=>crypto.randomUUID();
 const form='<form class="pn-form"><h2>Bizi bir tanıdığınıza önerme olasılığınız nedir?</h2><div style="display:flex;flex-wrap:wrap;gap:10px">'+Array.from({length:11},(_,i)=>'<label style="cursor:pointer;text-align:center"><input style="width:auto" required type="radio" name="score" value="'+i+'"> '+i+'</label>').join('')+'</div><p>0 · Hiç önermem — 10 · Kesinlikle öneririm</p><label>Puanınızı en çok ne etkiledi?<select name="topic" required><option value="">Seçin</option>'+topics.map(t=>'<option>'+t+'</option>').join('')+'</select></label><label>Not (isteğe bağlı)<textarea maxlength="400" name="note" placeholder="Kişisel bilgi yazmayın."></textarea></label><button class="primary">Yanıtı gönder</button></form>';
 const values=f=>{const v=Object.fromEntries(new FormData(f));return {...v,score:Number(v.score)}};
 const publicRoot=document.getElementById('survey-root');
 if(publicRoot){
   const token=new URLSearchParams(location.hash.slice(1)).get('t'),demo=token==='demo';
   async function api(action,data={}){
     const cfg=window.CALFA_CFG;
     const r=await fetch(cfg.url+'/functions/v1/calfa-survey',{method:'POST',headers:{'content-type':'application/json',apikey:cfg.key},body:JSON.stringify({action,token,...data})});
     const v=await r.json();if(!r.ok)throw Error(v.error||'İşlem tamamlanamadı.');return v;
   }
   (async()=>{
     const info=demo?{title:'Örnek anket · Yanıtlar kaydedilmez'}:await api('get');
     publicRoot.innerHTML='<h1>'+esc(info.title)+'</h1>'+form+'<p role="status"></p>';
     publicRoot.onsubmit=async e=>{
       e.preventDefault();const f=e.target;f.inert=true;
       try{if(!demo)await api('submit',values(f));publicRoot.innerHTML='<h2>Teşekkürler!</h2><p>'+(demo?'Demo tamamlandı. Yanıt kaydedilmedi.':'Geri bildiriminiz kaydedildi.')+'</p>'}
       catch(err){publicRoot.querySelector('[role=status]').textContent=err.message;f.inert=false}
     };
   })().catch(e=>publicRoot.textContent=e.message);
   return;
 }
 function sample(){
   const survey={id:uid(),title:'Mağaza deneyimi',status:'open',token:'demo'};
   return [survey,...[9,10,9,8,5,4,10,7].map((score,i)=>({id:uid(),parent_id:survey.id,created_at:new Date(Date.now()-i*86400000).toISOString(),data:{score,topic:score<7?'Teslimat':'Ürün',note:score<7?'Kargo geç geldi.':''}}))];
 }
 function install(app,demo){
   const {view}=app,a=document.querySelector('.sb-nav a[data-v="nakit"]');
   if(a){const link=a.cloneNode(true);link.href='#memnuniyet';link.dataset.v='memnuniyet';link.removeAttribute('data-m');link.hidden=false;link.querySelector('span').textContent='Müşteri Memnuniyeti';a.after(link)}
   async function start(root,store){
     const valid=()=>root.isConnected&&(demo||app.S.store===store),write=demo||app.canWrite();
     let rows=demo?(app.DS.surveys||=sample()):[],selected,period=30,busy=false;
     async function refresh(){
       if(!demo){
         const items=[];
         for(;;){
           const {data,error}=await app.sb.from('biz_records').select('id,kind,parent_id,created_at,title,status,token,data').eq('store_id',store.id).in('kind',['nps_survey','nps_reply']).order('created_at',{ascending:false}).order('id').range(items.length,items.length+499);
           if(!valid())return;
           if(error)throw Error();items.push(...data);if(data.length<500)break;
         }
         rows=items;
       }
       draw();
     }
     const current=()=>rows.find(x=>x.id===selected);
     const note=t=>root.querySelector('[role=status]').textContent=t;
     function draw(){
       const surveys=rows.filter(x=>!x.parent_id);
       if(!current())selected=surveys[0]?.id;
       const s=current(),replies=rows.filter(r=>r.parent_id===selected&&r.parent_id&&(!period||Date.parse(r.created_at)>=Date.now()-period*86400000));
       const good=replies.filter(r=>r.data.score>=9).length,bad=replies.filter(r=>r.data.score<=6),n=replies.length;
       const metrics=[['NPS',n?Math.round(100*(good-bad.length)/n):'—'],['Yanıt',n],['Destekçi · 9–10',good],['Pasif · 7–8',n-good-bad.length],['Eleştiren · 0–6',bad.length]];
       let share='';
       if(s?.status==='open'){
         const url=new URL('calfa-anket.html#t='+encodeURIComponent(s.token),location.href).href;
         const qr=window.qrcode(0,'M');qr.addData(url);qr.make();
         share='<section><h2>'+esc(s.title)+'</h2><div style="background:white;width:fit-content;padding:6px">'+qr.createSvgTag({cellSize:4,margin:16})+'</div><p>'+(demo?'QR örneği yanıt kaydetmez. Aşağıdaki form demoyu günceller.':'Bu bağlantıya sahip herkes yanıt verebilir.')+'</p><div class="row"><a href="'+esc(url)+'" target="_blank" rel="noopener">Anketi aç ↗</a><button data-copy="'+esc(url)+'">Bağlantıyı kopyala</button><a download="calfa-anket.svg" href="data:image/svg+xml;charset=utf-8,'+encodeURIComponent(qr.createSvgTag({cellSize:8,margin:32}))+'">QR indir</a></div></section>';
       }
       const themes=topics.map((t,i)=>({t,i,count:bad.filter(r=>r.data.topic===t).length})).filter(x=>x.count).sort((a,b)=>b.count-a.count);
       root.innerHTML='<h1>Müşteri Memnuniyeti</h1><p role="status"></p><div class="tabs">'+surveys.map(x=>'<button class="'+(x===s?'active':'')+'" data-id="'+esc(x.id)+'">'+esc(x.title)+'</button>').join('')+'</div>'+
       (write?'<form data-create class="row"><label>Anket adı<input name="title" required maxlength="70" placeholder="Örn. Teslimat sonrası"></label><button class="primary">Anket oluştur</button></form>':'')+
       (!s?'<p>Başlamak için anket oluşturun.</p>':'<div class="row"><label>Dönem<select aria-label="Dönem">'+[7,30,90,0].map(d=>'<option value="'+d+'" '+(period===d?'selected':'')+'>'+(d?'Son '+d+' gün':'Tüm yanıtlar')+'</option>').join('')+'</select></label><button data-refresh>Yenile</button>'+(write?'<button data-toggle>'+(s.status==='open'?'Anketi kapat':'Yeniden aç')+'</button>':'')+'</div><div class="metrics">'+metrics.map(([l,v])=>'<article><small>'+l+'</small><b>'+v+'</b></article>').join('')+'</div><div class="grid">'+(share||'<section>Bu anket kapalı.</section>')+
       '<section><h2>Şikâyet konuları</h2><p>0–6 puan verenlerin seçtiği konular</p>'+(themes.map(x=>'<p>'+x.t+' · '+x.count+'</p><progress max="'+bad.length+'" value="'+x.count+'"></progress>').join('')||'<p>Düşük puanlı yanıt yok.</p>')+(themes.length?'<p>'+(demo?'Örnek öneri':'AI hizmetine yalnızca toplu konu sayıları gönderilir.')+'</p><button data-ai>'+(demo?'Öneriyi göster':'AI ile öneri al')+'</button><p data-out aria-live="polite"></p>':'')+'<a href="#yorum">Yorum ve iade analizi →</a></section></div>'+
       (demo&&share?'<section><h2>Örnek yanıt ekle</h2>'+form+'</section>':'')+'<section><h2>Geri bildirimler</h2>'+replies.map(r=>'<article><b>'+esc(r.data.topic)+' · '+esc(r.data.score)+'/10</b> · '+new Date(r.created_at).toLocaleDateString('tr-TR')+'<p>'+esc(r.data.note)+'</p></article>').join('')+'</section>');
       root.onchange=e=>{if(e.target.matches('select[aria-label="Dönem"]')){period=Number(e.target.value);draw()}};
       root.onclick=async e=>{
         const b=e.target.closest('button');if(!b||busy||!valid())return;
         const d=b.dataset;
         if(d.id){selected=d.id;return draw()}
         if(d.copy){try{await navigator.clipboard.writeText(d.copy);note('Bağlantı kopyalandı.')}catch{note(d.copy)}return}
         if(d.refresh!=null)return run(refresh);
         if(d.toggle!=null&&write)return run(async()=>{
           const status=s.status==='open'?'closed':'open';
           if(demo){s.status=status;app.dsave();draw()}
           else{
             const r=await app.sb.from('biz_records').update({status}).eq('store_id',store.id).eq('kind','nps_survey').eq('id',s.id).select('id').single();if(r.error)throw Error();await refresh();
           }
         });
         if(d.ai!=null){
           const out=root.querySelector('[data-out]'),tip=tips[themes[0].i];
           if(demo){out.textContent=tip;return}
           b.disabled=true;out.textContent='Hazırlanıyor…';
           try{
             const context=themes.map(x=>x.t+': '+x.count+' düşük puan. Öneri: '+tips[x.i]).join('\n');
             const r=await app.sb.functions.invoke('ai-tool',{body:{store_id:store.id,action:'biz',mode:'guide',context,text:'En çok düşük puan alan konular hangileri? Kayıtlı önerileri sıklık sırasıyla özetle.'}});
             if(!r.data?.result?.answer)throw Error();out.textContent=r.data.result.answer;
           }catch{out.textContent='AI yanıtı alınamadı. Standart öneri · '+tip}finally{b.disabled=false}
         }
       };
     }
     async function run(fn){
       if(!valid()||busy)return;root.inert=busy=true;
       try{await fn()}catch{if(valid())note('İşlem tamamlanamadı. Tekrar deneyin.')}finally{root.inert=busy=false}
     }
     root.onsubmit=e=>{
       e.preventDefault();const f=e.target;
       if(!write)return;
       run(async()=>{
         if(f.hasAttribute('data-create')){
           const title=new FormData(f).get('title').trim();if(!title)return note('Anket adı girin.');
           const item={title,status:'open',token:demo?'demo':'nps_'+uid().replaceAll('-',''),kind:'nps_survey',data:{}};
           if(demo){selected=uid();rows.unshift({...item,id:selected});app.dsave()}
           else{
             const r=await app.sb.from('biz_records').insert({...item,store_id:store.id}).select('id').single();if(r.error)throw Error();selected=r.data.id;
           }
         }else if(demo&&current()?.status==='open'){rows.unshift({id:uid(),parent_id:selected,created_at:new Date().toISOString(),data:values(f)});app.dsave()}
         await refresh();
       });
     };
     root.innerHTML='<p role="status">Yükleniyor…</p>';await run(refresh);
   }
   if(demo)app.V.memnuniyet=()=>{
     const k=uid();queueMicrotask(()=>{const root=view.querySelector('[data-nps="'+k+'"]');if(root)start(root)});return '<div class="crm" data-nps="'+k+'"></div>';
   };
   else app.VIEWS.memnuniyet=()=>{if(app.needStore())return;const root=document.createElement('div');root.className='crm';view.replaceChildren(root);start(root,app.S.store)};
 }
 (window.CALFA_DASH_EXT||=[]).push(app=>install(app,true));
 document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();