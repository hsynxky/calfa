(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const money=x=>x.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const now=()=>new Date(Date.now()+10800000).toISOString().slice(0,16);
 const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
 const id=()=>crypto.randomUUID();
 function install(app,demo){
   const {view}=app;
   const a=document.querySelector('.sb-nav a[data-v="nakit"]');
   if(a){const link=a.cloneNode(true);link.href='#bayiag';link.dataset.v='bayiag';link.removeAttribute('data-m');link.hidden=false;link.querySelector('span').textContent='Bayi Performansı';a.after(link)}
   function start(root,db,store,version,dealers,orders){
     const write=demo||app.canWrite(),valid=()=>root.isConnected&&(demo||app.S.store===store);
     const day=()=>now().slice(0,10),ym=day().slice(0,7),sum=(xs,k)=>xs.reduce((a,x)=>a+x[k],0),tl=n=>money(n/100);
     let month=ym,selected=dealers[0]?.id,busy=false;
     const note=t=>root.querySelector('[role=status]').textContent=t;
     function stats(d){
       const cfg=db.settings[d.id]||{},all=orders.filter(o=>o.dealer===d.id),payments=db.payments.filter(x=>x.dealer===d.id&&!x.void);
       const sales=all.filter(x=>x.date.startsWith(month));
       return {...d,region:cfg.region||'Atanmamış',goal:cfg.goals?.[month]||0,total:sum(sales,'amount'),count:sales.length,paid:sum(payments.filter(x=>x.date.startsWith(month)),'amount'),balance:sum(all,'amount')-sum(payments,'amount'),entries:[...all,...payments].sort((a,b)=>b.date.localeCompare(a.date))};
     }
     function draw(msg=''){
       const data=dealers.map(stats),regions=new Map(),d=data.find(x=>x.id===selected);
       for(const x of data){if(!regions.has(x.region))regions.set(x.region,[]);regions.get(x.region).push(x)}
       const progress=(n,g)=>g?'%'+(100*n/g).toLocaleString('tr-TR',{maximumFractionDigits:1})+' · '+tl(g)+' hedef':'Hedef yok';
       const metrics=[['Onaylı sipariş',sum(data,'count')],['Aylık satış',tl(sum(data,'total'))],['Aylık tahsilat',tl(sum(data,'paid'))],['Toplam açık alacak',tl(sum(data.filter(x=>x.balance>0),'balance'))]];
       root.innerHTML='<h1>Bayi Performansı</h1><div class="row"><label>Rapor ayı<input type="month" required value="'+month+'"></label><a href="#bayi">Calfa Bayi · Bayiler, fiyatlar ve siparişler →</a></div><p>Satışlar sipariş tarihine göre hesaplanır. Taslak ve reddedilen siparişler hariçtir. Cari bakiye tüm dönemleri kapsar.</p><p role="status">'+esc(msg)+'</p>'+
       (data.length?'<div class="metrics">'+metrics.map(([l,n])=>'<article><small>'+l+'</small><b>'+n+'</b></article>').join('')+'</div><section><h2>Bölgesel satışlar</h2>'+Array.from(regions,([name,xs])=>{
         const total=sum(xs,'total'),goal=sum(xs,'goal');
         return '<article><b>'+esc(name)+' · '+xs.length+' bayi</b><p>'+tl(total)+' · '+progress(total,goal)+'</p>'+(goal?'<progress style="width:100%;accent-color:#218257" aria-label="Bölge hedefi" value="'+Math.min(goal,total)+'" max="'+goal+'"></progress>':'')+'</article>';
       }).join('')+'</section><div class="grid"><section><h2>Bayi ağı</h2>'+data.map(x=>'<article><button data-id="'+esc(x.id)+'" class="'+(x===d?'primary':'')+'">'+esc(x.name)+'</button><p>'+esc(x.region)+' · '+x.count+' sipariş · '+tl(x.total)+'</p><small>'+progress(x.total,x.goal)+'</small></article>').join('')+'</section>'+
       '<section><h2>'+esc(d.name)+'</h2><p>İskonto %'+esc(d.discount)+' · '+d.prices.length+' ürün</p><details><summary style="cursor:pointer">Özel fiyat listesi</summary>'+d.prices.map(x=>'<p>'+esc(x.code)+' · '+esc(x.name)+' · '+money(+x.price)+'</p>').join('')+'</details>'+
       (write?'<form class="row" data-config><label>Bölge<input required maxlength="60" name="region" value="'+esc(d.region)+'"></label><label>Aylık hedef (TL)<input type="number" min="0" step="0.01" max="999999999" required name="goal" value="'+d.goal/100+'"></label><button class="primary">Hedefi kaydet</button></form>':'')+
       '<h2>Cari hesap · '+tl(Math.abs(d.balance))+(d.balance<0?' avans':' alacak')+'</h2><p>Yalnızca burada kaydedilen tahsilatlar düşülür. Bu işlem para transferi yapmaz.</p>'+
       (write?'<form class="row"><label>Tahsilat tarihi<input type="date" required name="date" max="'+day()+'" value="'+day()+'"></label><label>Tutar (TL)<input type="number" min="0.01" max="999999999" step="0.01" name="amount" required></label><label>Makbuz no<input required maxlength="50" name="ref"></label><button class="primary">Tahsilatı kaydet</button></form>':'')+
       '<h2>Hesap hareketleri</h2>'+d.entries.map(x=>'<article><b>'+esc(x.date.split('-').reverse().join('.'))+' · '+(x.payment?'Tahsilat −':'Sipariş +')+tl(x.amount)+'</b><p>'+esc(x.ref)+'</p>'+(write&&x.payment?'<button data-void="'+esc(x.id)+'">Kaydı geri al</button>':'')+'</article>').join('')+'</section></div>':'<p>İlk bayiyi Calfa Bayi ekranından ekleyin.</p>');
     }
     root.onchange=e=>{if(e.target.type==='month'&&e.target.value){month=e.target.value;draw()}};
     root.onclick=e=>{
       const b=e.target.closest('button');if(!b||busy)return;
       if(b.dataset.id){selected=b.dataset.id;draw()}
       if(b.dataset.void&&write)save({...db,payments:db.payments.map(x=>x.id===b.dataset.void?{...x,void:true}:x)});
     };
     root.onsubmit=e=>{
       e.preventDefault();if(!write||busy||!valid())return;
       const x=Object.fromEntries(new FormData(e.target));
       if(x.region!=null){
         if(!x.region.trim())return note('Bölge adı girin.');
         const cfg={region:x.region.trim(),goals:{...db.settings[selected]?.goals,[month]:Math.round(x.goal*100)}};
         return save({...db,settings:{...db.settings,[selected]:cfg}});
       }
       const ref=x.ref.trim();
       if(!ref||db.payments.some(p=>!p.void&&p.dealer===selected&&p.ref===ref))return note('Benzersiz bir makbuz numarası girin.');
       save({...db,payments:[...db.payments,{id:id(),dealer:selected,payment:true,ref,amount:Math.round(x.amount*100),date:x.date}]});
     };
     async function save(next){
       if(!valid()||!write||busy)return;
       busy=true;root.inert=true;
       try{
         if(demo){app.DS.network=next;app.dsave()}
         else{
           const t=app.sb.from('biz_records');
           const q=version?t.update({data:next}).eq('id',version.id).eq('store_id',store.id).eq('kind','dealer_network').eq('updated_at',version.updated_at):t.insert({store_id:store.id,kind:'dealer_network',title:'Bayi Performansı',data:next});
           const r=await q.select('id,updated_at').single();if(r.error)throw Error('Kayıt yapılamadı. Yetki ve güncel kayıtları kontrol et.');version=r.data;
         }
         db=next;draw('Kaydedildi.');
       }catch(e){note(e.message)}finally{busy=false;root.inert=false}
     }
     draw();
   }
   if(demo)app.V.bayiag=()=>{
     const k=id();queueMicrotask(()=>{
       const el=view.querySelector('[data-network="'+k+'"]');if(!el)return;
       const y=app.DS.bz.by,date=now().slice(0,10),month=date.slice(0,7);
       const dealers=y.dealers.map((d,i)=>({id:'d'+i,name:d.n,discount:d.disc,prices:y.prices.map(x=>({...x,price:x.price*(1-d.disc/100)}))}));
       const orders=y.orders.filter(x=>x.st==='onay').map(x=>{
         const d=dealers.find(z=>z.name===x.d);
         return {dealer:d.id,date:new Date(x.at+10800000).toISOString().slice(0,10),ref:x.id,amount:Math.round(100*x.lines.reduce((a,l)=>a+l.qty*(d.prices.find(p=>p.code===l.code)?.price||0),0))};
       });
       orders.push({dealer:'d0',date,ref:'Örnek geçmiş satış A',amount:7500000},{dealer:'d1',date,ref:'Örnek geçmiş satış B',amount:4200000});
       start(el,app.DS.network||={settings:{d0:{region:'Marmara',goals:{[month]:10000000}},d1:{region:'Ege',goals:{[month]:6000000}}},payments:[{dealer:'d0',id:id(),payment:true,date,ref:'M-01',amount:5000000}]},null,null,dealers,orders);
     });return '<div class="crm" data-network="'+k+'"></div>';
   };
   else app.VIEWS.bayiag=async()=>{
     if(app.needStore())return;
     const store=app.S.store,el=document.createElement('div');el.className='crm';el.textContent='Bayiler yükleniyor…';view.replaceChildren(el);
     const rows=[];
     for(;;){
       const {data,error}=await app.sb.from('biz_records').select('id,kind,title,data,parent_id,amount,status,created_at,updated_at').eq('store_id',store.id).in('kind',['dealer','order','dealer_network']).order('id').range(rows.length,rows.length+499);
       if(!el.isConnected||store!==app.S.store)return;
       if(error){el.textContent='Kayıtlar alınamadı.';return}
       rows.push(...data);if(data.length<500)break;
     }
     const version=rows.find(x=>x.kind==='dealer_network');
     const dealers=rows.filter(x=>x.kind==='dealer').map(x=>({id:x.id,name:x.data?.name||x.title,discount:x.data?.discount||0,prices:x.data?.prices||[]}));
     const orders=rows.filter(x=>x.kind==='order'&&['onaylandi','sevk','kapali'].includes(x.status)).map(x=>({dealer:x.parent_id,ref:x.id,amount:Math.round(100*Number(x.amount||0)),date:new Date(Date.parse(x.created_at)+10800000).toISOString().slice(0,10)}));
     start(el,version?.data||{settings:{},payments:[]},store,version,dealers,orders);
   };
 }
 (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
 document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();