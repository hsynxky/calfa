(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const day=(n=0)=>new Date(Date.now()+10800000+n*86400000).toISOString().slice(0,10);
 const fmt=x=>x.split('-').reverse().join('.');
 const tl=x=>Number(x).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const templates=['Hizmet kapsamı: […]\nTeslim takvimi: […]\nÖdeme planı: […]','Tedarik edilecek ürünler: […]\nMiktar ve kalite: […]\nTeslim yeri: […]\nÖdeme planı: […]','Abonelik kapsamı: […]\nDönem ücreti: […]\nYenileme koşulları: […]'];
 async function pdf(key,file){
   const db=await new Promise((ok,no)=>{
     const req=indexedDB.open('calfa-contract-files',1);
     req.onupgradeneeded=()=>req.result.createObjectStore('files');
     req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
   });
   try{return await new Promise((ok,no)=>{
     const tx=db.transaction('files',file?'readwrite':'readonly'),s=tx.objectStore('files');
     const req=file?s.put(file,key):s.get(key);
     tx.oncomplete=()=>ok(req.result);tx.onabort=()=>no(tx.error);
   })}finally{db.close()}
 }
 function install(app,demo){
   const {view}=app,a=document.querySelector('.sb-nav a[data-v="nakit"]');
   if(a){const link=a.cloneNode(true);link.href='#sozlesme';link.dataset.v='sozlesme';link.removeAttribute('data-m');link.hidden=false;link.querySelector('span').textContent='Sözleşme Merkezi';a.after(link)}
   function start(root,rows,contacts,bills,store){
     const valid=()=>root.isConnected&&(demo||app.S.store===store);
     const write=demo||app.canWrite(),last=r=>r.data.versions.at(-1);
     const scope=(store?.id||'demo')+':';
     const pick=(key,label,list,value)=>'<label>'+label+'<select name="'+key+'"><option value="">Bağlantı yok</option>'+list.map(x=>'<option value="'+esc(x.id)+'" '+(String(x.id)===value?'selected':'')+'>'+esc(x.name||x.title)+'</option>').join('')+(value&&!list.some(x=>String(x.id)===value)?'<option selected value="'+esc(value)+'">Kayıt bulunamadı</option>':'')+'</select></label>';
     const field=(k,l,v='',t='text',attr='required')=>'<label>'+l+'<input name="'+k+'" type="'+t+'" value="'+esc(v)+'" maxlength="150" '+attr+'></label>';
     const alerts=v=>v.closed?[]:[[v.end,'Bitiş'],[v.renew,'Yenileme'],[v.due,'Yükümlülük']].filter(([d])=>d&&d<=day(7)).map(([d,l])=>l+' · '+fmt(d)+(d<day()?' · Tarih geçti':''));
     let busy=false;
     function draw(row,index,msg=''){
       const versions=row?.data.versions||[],v=versions[index]||versions.at(-1)||{},read=!write||(index!=null&&index!==versions.length-1);
       const list=rows.slice().sort((a,b)=>last(a).end.localeCompare(last(b).end));
       root.innerHTML='<h1>Sözleşme Merkezi</h1><p role="status">'+esc(msg)+'</p><div class="metrics">'+[['Sözleşme',rows.length],['Açık kayıt tutarı',tl(rows.reduce((a,r)=>a+(last(r).closed?0:Number(last(r).amount)),0))],['7 gün içinde veya geçmiş',rows.filter(r=>alerts(last(r)).length).length]].map(([l,n])=>'<article><small>'+l+'</small><b>'+n+'</b></article>').join('')+'</div><div class="grid"><section><h2>Takvim ve sözleşmeler</h2>'+(write?'<button class="primary" data-new>+ Yeni sözleşme</button>':'')+
       (list.map((r,i)=>{const x=last(r);return '<article><button data-open="'+i+'">'+esc(x.title)+' · v'+r.data.versions.length+'</button><p>'+esc(x.party)+' · '+tl(x.amount)+' · '+(x.closed?'Kapalı':fmt(x.end))+'</p>'+alerts(x).map(t=>'<div class="call">'+esc(t)+'</div>').join('')+'</article>'}).join('')||'<p>Henüz sözleşme yok.</p>')+'</section><section><h2>'+(row?'Sürüm geçmişi':'Yeni taslak')+'</h2><div class="tabs">'+versions.map((x,i)=>'<button data-ver="'+i+'">v'+(i+1)+' · '+fmt(x.time.slice(0,10))+'</button>').join('')+'</div>'+
       '<form><fieldset style="border:0;padding:0;min-width:0" '+(read?'disabled':'')+'>'+field('title','Sözleşme adı',v.title)+pick('crm','CRM müşterisi',contacts,v.crm)+field('party','Karşı taraf',v.party)+field('amount','Toplam bedel (TL)',v.amount,'number','required min="0" step="0.01" max="999999999"')+pick('bill','Tahsilat kaydı',bills,v.bill)+'<p data-balance></p>'+field('start','Başlangıç',v.start||day(),'date')+field('end','Bitiş',v.end,'date')+field('renew','Yenileme bildirimi',v.renew,'date','')+field('task','Yükümlülük',v.task,'text','')+field('due','Takip tarihi',v.due,'date','')+
       '<label>Şablon ekle<select name="pattern"><option value="">Seçin</option><option>Hizmet</option><option>Tedarik</option><option>Abonelik</option></select></label><label>Sözleşme metni<textarea name="body" rows="6" maxlength="12000">'+esc(v.body)+'</textarea></label><label>PDF ekle veya değiştir<input type="file" accept="application/pdf" name="file"></label><small>PDF yalnızca bu tarayıcıda saklanır. Site verileri silinirse dosya kaybolur. Metin ve kayıt bilgileri '+(demo?'demoda kalır.':'mağaza ekibine görünür.')+'</small><label><input type="checkbox" name="closed" '+(v.closed?'checked':'')+'> Kaydı kapat</label></fieldset>'+
       (v.fileKey?'<button type="button" data-pdf>PDF aç · '+esc(v.filename)+'</button>':'')+(read?'':'<button class="primary">'+(row?'Yeni sürümü kaydet':'Sözleşmeyi kaydet')+'</button>')+'</form></section></div>'+
       '<section><h2>Madde özeti</h2><p>'+(demo?'Demo ilk cümleyi gösterir. Veri gönderilmez.':'Kişisel bilgileri çıkarın. Özetle düğmesi yalnızca aşağıya yapıştırdığınız metni AI hizmetine gönderir. Sonucu aslıyla karşılaştırın.')+'</p><textarea aria-label="Özetlenecek madde" maxlength="3000" rows="3"></textarea><button data-ai>Özetle</button><p data-result aria-live="polite"></p></section>';
       const q=s=>root.querySelector(s),f=q('form'),e=f.elements,say=t=>q('[role=status]').textContent=t;
       root.onclick=async ev=>{
         const b=ev.target.closest('button');if(!b||busy||!valid())return;
         if(b.hasAttribute('data-new'))draw();
         if(b.dataset.open!=null)draw(list[b.dataset.open]);
         if(b.dataset.ver!=null)draw(row,+b.dataset.ver);
         if(b.hasAttribute('data-pdf')){
           try{const file=await pdf(scope+v.fileKey);if(!file)throw Error();
             const url=URL.createObjectURL(file),link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
           }catch{say('Bu sürümün PDF dosyası bu tarayıcıda bulunamadı.')}
         }
         if(b.hasAttribute('data-ai')){
           const text=q('[aria-label="Özetlenecek madde"]').value.trim(),out=q('[data-result]');
           if(text.length<3){out.textContent='Önce bir madde yapıştırın.';return}
           b.disabled=true;out.textContent='Özetleniyor…';
           try{out.textContent=demo?text.split(/[.!?]\s/)[0]:(await app.sb.functions.invoke('ai-tool',{body:{store_id:store.id,action:'biz',mode:'message',text}})).data.result.summary||'Özet alınamadı.'}catch{out.textContent='Özet alınamadı.'}finally{b.disabled=false}
         }
       };
       e.pattern.onchange=()=>{if(e.pattern.selectedIndex)e.body.value+=(e.body.value?'\n':'')+templates[e.pattern.selectedIndex-1];e.pattern.selectedIndex=0};
       e.crm.onchange=()=>{if(e.crm.value)e.party.value=e.crm.selectedOptions[0].textContent};
       e.bill.onchange=()=>{
         const d=bills.find(x=>String(x.id)===e.bill.value)?.data;
         q('[data-balance]').textContent=d?'Kalan tahsilat '+tl((d.total-(d.events||[]).reduce((a,x)=>a+x.amount,0))/100)+(d.due?' · Vade '+fmt(d.due):''):'';
       };e.bill.onchange();
       f.onsubmit=async ev=>{
         ev.preventDefault();if(read||busy||!valid()||(!demo&&!app.canWrite()))return;
         const x=Object.fromEntries(new FormData(f)),file=e.file.files[0];delete x.file;delete x.pattern;
         x.closed=e.closed.checked;x.time=new Date().toISOString();x.fileKey=v.fileKey;x.filename=v.filename;
         if(!x.title.trim()||!x.party.trim()||x.start>x.end)return say('Adları ve tarih sırasını kontrol edin.');
         busy=true;f.querySelector('.primary').disabled=true;
         try{
           if(file){
             if(file.size>20971520||await file.slice(0,5).text()!=='%PDF-')return say('En fazla 20 MB geçerli bir PDF seçin.');
             x.fileKey=crypto.randomUUID();x.filename=file.name;await pdf(scope+x.fileKey,new Blob([file],{type:'application/pdf'}));
           }
           if(!valid())return;
           const data={versions:versions.concat(x)};
           let saved;
           if(demo){saved={data};if(row)rows[rows.indexOf(row)]=saved;else rows.push(saved);app.dsave()}
           else{
             const t=app.sb.from('biz_records'),payload={title:x.title,data};
             const query=row?t.update(payload).eq('store_id',store.id).eq('kind','contract').eq('id',row.id).eq('updated_at',row.updated_at):t.insert({...payload,store_id:store.id,kind:'contract'});
             const res=await query.select('id,data,updated_at').single();if(res.error)throw res.error;
             saved=res.data;if(row)rows[rows.indexOf(row)]=saved;else rows.push(saved);
           }
           if(valid())draw(saved,null,'Sözleşme kaydedildi.');
         }catch{say('Kayıt tamamlanamadı. Tarayıcı depolamasını ve güncel sürümü kontrol edin.')}finally{busy=false;f.querySelector('.primary').disabled=false}
       };
     }
     draw(rows[0]);
   }
   if(demo)app.V.sozlesme=()=>{
     const key=crypto.randomUUID();queueMicrotask(()=>{
       const el=view.querySelector('[data-contract="'+key+'"]');
       if(el)start(el,app.DS.contracts||=[{data:{versions:[{title:'Aylık bakım',party:'Mavi Tasarım',start:day(-26),end:day(4),time:day(-26),amount:18000,renew:day(1),task:'Bakım raporunu paylaş',due:day(2),body:'Bakım raporu her ay teslim edilir. Ödeme teslimden sonra yapılır.'}]}}],app.DS.crmContacts||[{id:'example',name:'Mavi Tasarım'}],app.DS.receivable||[]);
     });return '<div class="crm" data-contract="'+key+'"></div>';
   };
   else app.VIEWS.sozlesme=async()=>{
     if(app.needStore())return;
     const store=app.S.store,el=document.createElement('div');el.className='crm';el.textContent='Yükleniyor…';view.replaceChildren(el);
     const rows=[];
     for(;;){
       const {data,error}=await app.sb.from('biz_records').select('id,title,data,kind,updated_at').eq('store_id',store.id).in('kind',['crm_contact','receivable','contract']).order('id').range(rows.length,rows.length+499);
       if(!el.isConnected||store!==app.S.store)return;
       if(error){el.textContent='Kayıtlar alınamadı.';return}
       rows.push(...data);if(data.length<500)break;
     }
     const by=k=>rows.filter(x=>x.kind===k);
     start(el,by('contract').filter(x=>x.data?.versions?.length),by('crm_contact'),by('receivable'),store);
   };
 }
 (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
 document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
