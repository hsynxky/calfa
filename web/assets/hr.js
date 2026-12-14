(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const money=x=>x.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const now=()=>new Date(Date.now()+10800000).toISOString().slice(0,16);
 const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
 const id=()=>crypto.randomUUID();
 const today=()=>now().slice(0,10);
 const enc=new TextEncoder(),bytes=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
 const base=x=>btoa(Array.from(x,c=>String.fromCharCode(c)).join(''));
 const rand=n=>base(crypto.getRandomValues(new Uint8Array(n)));
 async function derive(pass,salt){
   const raw=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
   return crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes(salt),iterations:600000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 const alg=(iv,store)=>({name:'AES-GCM',iv:bytes(iv),additionalData:enc.encode('hr:'+store.id)});
 function sample(){
   const d=today(),people=['Ece','Deniz','Ada'].map((name,i)=>({id:id(),name,role:['Operasyon','Satış','Tasarım'][i],date:add(d,-120),cost:[43000,45000,47000][i],status:'Aktif'}));
   return [people,[{id:id(),person:people[0].id,date:add(d,2),end:add(d,4),status:'Bekliyor'}],[{id:id(),name:'Aday 01',role:'Satış',date:add(d,1),status:'Görüşme'}],[{id:id(),person:people[1].id,name:'Ürün eğitimi',date:add(d,-2),status:'Planlandı'}]];
 }
 function install(app,demo){
   const {view}=app,a=document.querySelector('.sb-nav a[data-v="nakit"]');
   if(a){const link=a.cloneNode(true);link.href='#insan';link.dataset.v='insan';link.removeAttribute('data-m');link.hidden=false;link.querySelector('span').textContent='İnsan Kaynakları';a.after(link)}
   function start(root,db,store,version,key,salt){
     let tab=0,edit='',busy=false;
     const valid=()=>root.isConnected&&(demo||app.S.store===store&&app.isOwner());
     const labels=['Personel','İzinler','İşe alım','Eğitimler'];
     const states=[['Aktif','Ayrıldı'],['Bekliyor','Onaylandı','Reddedildi','İptal'],['Başvuru','Görüşme','Teklif','İşe başladı','Kapandı'],['Planlandı','Tamamlandı']];
     const date=d=>d.split('-').reverse().join('.');
     const person=x=>db[0].find(p=>p.id===x.person);
     const active=()=>db[0].filter(p=>p.status==='Aktif');
     const late=x=>x.status==='Planlandı'&&x.date<today();
     const note=t=>root.querySelector('[role=status]').textContent=t;
     function draw(msg=''){
       const row=db[tab].find(x=>x.id===edit)||{},team=active(),needs=tab===1||tab===3;
       const field=(k,label,type='text')=>'<label>'+label+'<input required maxlength="85" type="'+type+'" name="'+k+'" value="'+esc(row[k]??(type==='date'?today():''))+'" '+(type==='number'?'min="0" step="0.01" max="99999999"':'')+'></label>';
       const options=(k,l,items)=>'<label>'+l+'<select name="'+k+'" required>'+items.map(([v,n])=>'<option value="'+esc(v)+'" '+(row[k]===v?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>';
       const cards=db[tab].slice().sort((a,b)=>a.date.localeCompare(b.date)).map(x=>{
         const details=[()=>x.role+' · '+money(+x.cost)+' / ay',()=>date(x.end)+' dahil · '+(1+(Date.parse(x.end)-Date.parse(x.date))/86400000)+' takvim günü',()=>x.role,()=>x.name][tab]();
         return '<article class="row"><div><b>'+esc(needs?person(x)?.name:x.name)+'</b><p>'+date(x.date)+' · '+esc(details)+'</p><small>'+(late(x)?'Gecikti · ':'')+esc(x.status)+'</small></div><button data-edit="'+esc(x.id)+'">Düzenle</button>'+(tab===1&&x.status==='Bekliyor'?'<button data-approve="'+esc(x.id)+'">Onayla</button>':'')+(tab===3&&x.status==='Planlandı'?'<button data-finish="'+esc(x.id)+'">Tamamla</button>':'')+'</article>';
       }).join('');
       root.innerHTML='<h1>İnsan Kaynakları</h1><div class="row">'+(demo?'<small>Örnek kayıtlar · Gerçek kişisel bilgi girmeyin.</small>':'<button data-lock>İK kayıtlarını kilitle</button>')+'<a href="#vardiya">Personel ve Vardiya →</a></div><div class="metrics">'+[['Aktif çalışan',team.length],['Aylık maliyet',money(team.reduce((a,p)=>a+Math.round(p.cost*100),0)/100)],['Bekleyen izin',db[1].filter(x=>x.status==='Bekliyor').length],['Geciken eğitim',db[3].filter(late).length]].map(([l,n])=>'<article><small>'+l+'</small><b>'+n+'</b></article>').join('')+'</div><div class="tabs">'+labels.map((l,i)=>'<button data-tab="'+i+'" class="'+(tab===i?'active':'')+'">'+l+' · '+db[i].length+'</button>').join('')+'</div><p role="status">'+esc(msg)+'</p><div class="grid"><section><h2>'+labels[tab]+'</h2>'+(cards||'<p>Henüz kayıt yok.</p>')+'</section><section><h2>'+(edit?'Kaydı düzenle':'Yeni kayıt')+'</h2>'+
       (needs&&!team.length&&!edit?'<p>Önce aktif bir çalışan ekleyin.</p>':'<form class="pn-form">'+
       (needs?options('person','Çalışan',db[0].filter(p=>p.status==='Aktif'||p.id===row.person).map(p=>[p.id,p.name+' · '+p.role])):'')+
       (tab===1?'':field('name',['Ad veya personel kodu','','Aday kodu','Eğitim adı'][tab]))+
       (needs?'':field('role','Pozisyon'))+field('date',['İşe giriş','İzin başlangıcı','Aşama tarihi','Son tarih'][tab],'date')+
       (tab===0?field('cost','Aylık toplam maliyet (TL)','number'):tab===1?field('end','İzin bitişi','date'):'')+
       options('status','Durum',states[tab].map(s=>[s,s]))+'<div class="row"><button class="primary">Kaydet</button>'+(edit?'<button type="button" data-cancel>Vazgeç</button>':'')+'</div></form>')+'</section></div>';
     }
     async function save(x){
       if(!valid()||busy)return;
       if(x.name?.trim()===''||x.role?.trim()==='')return note('Boş alanları doldurun.');
       if(tab===1){
         if(x.end<x.date)return note('Bitiş tarihi başlangıçtan önce olamaz.');
         if(x.status==='Onaylandı'&&db[1].some(y=>y.id!==x.id&&y.person===x.person&&y.status==='Onaylandı'&&y.date<=x.end&&y.end>=x.date))return note('Aynı çalışan için bu tarihlerde onaylı izin var.');
       }
       const next=db.slice();next[tab]=[x,...db[tab].filter(y=>y.id!==x.id)];
       root.inert=busy=true;
       try{
         if(demo){app.DS.humanResources=next;app.dsave()}
         else{
           const iv=rand(12),cipher=base(new Uint8Array(await crypto.subtle.encrypt(alg(iv,store),key,enc.encode(JSON.stringify(next)))));
           if(!valid())return;
           const data={iv,salt,cipher},t=app.sb.from('biz_records');
           const q=version?t.update({data}).eq('store_id',store.id).eq('kind','hr_secure').eq('id',version.id).eq('updated_at',version.updated_at):t.insert({store_id:store.id,kind:'hr_secure',title:'İK',data});
           const result=await q.select('id,updated_at').single();if(result.error)throw Error();version=result.data;
         }
         db=next;edit='';if(valid())draw('Kaydedildi.');
       }catch{note('Kaydedilemedi. Güncel kayıtları yeniden açın.')}finally{root.inert=busy=false}
     }
     root.onsubmit=e=>{e.preventDefault();save({...Object.fromEntries(new FormData(e.target)),id:edit||id()})};
     root.onclick=e=>{
       const b=e.target.closest('button');if(!b||busy||!valid())return;
       const d=b.dataset;
       if(d.lock!=null&&!demo)return app.VIEWS.insan();
       if(d.approve||d.finish)return save({...db[tab].find(x=>x.id===(d.approve||d.finish)),status:d.approve?'Onaylandı':'Tamamlandı'});
       if(d.tab==null&&!d.edit&&d.cancel==null)return;
       if(d.tab!=null)tab=+d.tab;edit=d.edit||'';draw();
       if(edit)root.querySelector('form input').focus();
     };
     draw();
   }
   if(demo)app.V.insan=()=>{
     const k=id();queueMicrotask(()=>{const el=view.querySelector('[data-hr="'+k+'"]');if(el)start(el,app.DS.humanResources||=sample())});
     return '<div class="crm" data-hr="'+k+'"></div>';
   };
   else app.VIEWS.insan=async()=>{
     if(app.needStore())return;
     const store=app.S.store,root=document.createElement('div');root.className='crm';view.replaceChildren(root);
     if(!app.isOwner()){root.textContent='Yalnızca mağaza sahibi erişebilir.';return}
     root.textContent='İK kayıtları yükleniyor…';
     const {data:row,error}=await app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind','hr_secure').maybeSingle();
     if(!root.isConnected||app.S.store!==store)return;
     if(error){root.textContent='İK kayıtları alınamadı.';return}
     root.innerHTML='<section><h1>İnsan Kaynakları</h1><p>Bu mağazanın İK kayıtları ayrı bir parolayla şifrelenir. Parolayı unutursanız kayıtlar kurtarılamaz. Calfa parolanızı kullanmayın.</p><form class="pn-form"><label>İK parolası<input required name="secret" type="password" minlength="12" autocomplete="off"></label>'+(row?'':'<label>Parola tekrarı<input required type="password" name="repeat" autocomplete="off"></label><small>En az 12 karakter. İlk kayıtta etkinleşir.</small>')+'<button class="primary">Kayıtları aç</button></form><p role="status"></p></section>';
     root.onsubmit=async e=>{
       e.preventDefault();const f=new FormData(e.target),msg=root.querySelector('[role=status]');
       if(!row&&f.get('secret')!==f.get('repeat')){msg.textContent='Parolalar eşleşmedi.';return}
       root.inert=true;
       try{
         const salt=row?row.data.salt:rand(16),key=await derive(f.get('secret'),salt);
         const db=row?JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(alg(row.data.iv,store),key,bytes(row.data.cipher)))):[[],[],[],[]];
         if(root.isConnected&&app.S.store===store&&app.isOwner())start(root,db,store,row,key,salt);
       }catch{msg.textContent='Kayıtlar açılamadı. Parolanızı kontrol edin.'}finally{root.inert=false}
     };
   };
 }
 (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
 document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();