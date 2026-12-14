(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const money=x=>x.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const now=()=>new Date(Date.now()+10800000).toISOString().slice(0,16);
 const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
 const id=()=>crypto.randomUUID();
 function sample(){
   const d=now().slice(0,10);
   return {branches:['Merkez','Kuzey','Sahil'].map((name,i)=>({id:id(),name,site:['Merkez','Şube',''][i],months:{[d.slice(0,7)]:{sales:[32000000,24000000,18000000][i],cost:15000000,expense:5500000,staff:5-i,goal:30000000},[add(d.slice(0,7)+'-01',-1).slice(0,7)]:{sales:25000000-i*3000000,cost:13000000,expense:5000000,staff:5-i,goal:28000000}}}))};
 }
 function install(app,demo){
   const {view}=app;
   const a=document.querySelector('.sb-nav a[data-v="nakit"]');
   if(a){const link=a.cloneNode(true);link.href='#subeag';link.dataset.v='subeag';link.removeAttribute('data-m');link.hidden=false;link.querySelector('span').textContent='Şube Yönetimi';a.after(link)}
   function start(root,db,store,version,bins){
     const write=demo||app.canWrite(),valid=()=>root.isConnected&&(demo||app.S.store===store);
     let selected=db.branches[0]?.id,editing='',mode=selected?'':'new',busy=false,month=now().slice(0,7);
     const note=t=>root.querySelector('[role=status]').textContent=t;
     const current=()=>db.branches.find(x=>x.id===selected);
     const tl=v=>money(v/100),pct=(a,b)=>b?(a*100/b).toLocaleString('tr-TR',{maximumFractionDigits:1})+'%':'—';
     const field=(name,label,value='',type='text')=>'<label>'+label+'<input name="'+name+'" maxlength="75" type="'+type+'" required value="'+esc(value)+'" '+(type==='number'?'min="0" max="999999999" step="'+(name==='staff'?1:'0.01')+'"':'')+'></label>';
     const profit=r=>r.sales-r.cost-r.expense;
     const sum=(xs,k)=>xs.reduce((a,x)=>a+x[k],0);
     const stock=x=>{
       const list=bins.filter(b=>b.site===x.site);
       return list.length?tl(list.reduce((a,b)=>a+Math.round(b.price*b.qty*100),0))+' · '+list.filter(b=>b.qty<=b.min).length+' kritik raf':'—';
     };
     const measures=[
       ['Faaliyet kârı',profit],['Net satış',v=>v.sales],['İşletme gideri',v=>v.expense],
       ['Kâr marjı',v=>v.sales?100*profit(v)/v.sales:null,'%'],
       ['Kişi başı satış',v=>v.staff?v.sales/v.staff:null],
       ['Kişi başı kâr',v=>v.staff?profit(v)/v.staff:null],
       ['Hedef gerçekleşmesi',v=>v.goal?100*v.sales/v.goal:null,'%'],
       ['Güncel stok değeri',rows=>rows.reduce((n,b)=>n+Math.round(b.price*b.qty*100),0),'TL',true],
       ['Kritik raf sayısı',rows=>rows.filter(b=>b.qty<=b.min).length,'raf',true]
     ];
     let metric=0;
     function compare(){
       const [,read,unit,live]=measures[metric],prev=add(month+'-01',-1).slice(0,7);
       const fmt=(v,delta=false)=>v==null?'—':unit==='%'?v.toLocaleString('tr-TR',{maximumFractionDigits:1})+(delta?' puan':'%'):unit==='raf'?v+' raf':tl(v);
       const data=db.branches.map(t=>{
         const rows=t.site?bins.filter(b=>b.site===t.site):[];
         const value=live?(rows.length?read(rows):null):t.months[month]?read(t.months[month]):null;
         const old=!live&&t.months[prev]?read(t.months[prev]):null;
         return {t,value,old};
       }).filter(r=>Number.isFinite(r.value)).sort((a,b)=>b.value-a.value);
       const peak=data.reduce((m,r)=>Math.max(m,Math.abs(r.value)),1);
       const matched=data.filter(r=>Number.isFinite(r.old));
       const change=matched.reduce((n,r)=>n+r.value-r.old,0);
       const caption=live?'Bugünkü depo kayıtları · Rapor ayından bağımsız.':month+' · '+prev+' ile karşılaştırılan şube sayısı '+matched.length+
         (matched.length&&metric<3?' · Bu şubelerde toplam değişim '+(change>0?'+':'')+tl(change):'');
       return '<p>'+caption+'</p>'+data.map(({t,value,old})=>{
         const delta=value-old;
         const detail=live?'':old==null?'Önceki değer yok':(delta>0?'+':'')+fmt(delta,true);
         return '<article style="margin:10px 0"><div class="row" style="justify-content:space-between"><button data-id="'+esc(t.id)+'">'+esc(t.name)+'</button><b>'+fmt(value)+'</b><small>'+detail+'</small></div>'+
           '<div aria-hidden="true" style="margin-top:8px;border-radius:8px;background:#8882;overflow:hidden"><div style="height:7px;background:'+(value<0?'#cb6947':'#269575')+';width:'+100*Math.abs(value)/peak+'%"></div></div></article>';
       }).join('')+(data.length<db.branches.length?'<p>Verisi eksik veya hesaplanamayan '+(db.branches.length-data.length)+' şube sıralama dışında.</p>':'');
     }
     function draw(msg=''){
       const list=db.branches,x=mode==='new'?null:current(),r=x?.months[month],reports=list.map(t=>t.months[month]).filter(Boolean);
       const sales=sum(reports,'sales'),expenses=sum(reports,'expense'),total=sales-expenses-sum(reports,'cost');
       const sites=[...new Set([...bins.map(b=>b.site),x?.site].filter(Boolean))];
       const metrics=[['Rapor girilen şube',reports.length+' / '+list.length],['Net satış',tl(sales)],['Gider',tl(expenses)],['Faaliyet kârı',tl(total)],['Kâr marjı',pct(total,sales)],['Çalışan',sum(reports,'staff')]];
       root.innerHTML='<h1>Şube Yönetimi</h1><div class="row"><label>Rapor ayı<input type="month" required value="'+month+'"></label><a href="#depo">Depo Yönetimi →</a><a href="#sube">Şube Kontrolü →</a>'+(write?'<button class="primary" data-op="new">+ Yeni şube</button>':'')+'</div><p role="status">'+esc(msg)+'</p>'+
       (reports.length?'<div class="metrics">'+metrics.map(([l,n])=>'<article><small>'+l+'</small><b>'+n+'</b></article>').join('')+'</div>':'<p>Bu ay için henüz rapor girilmedi.</p>')+
       (list.length?'<section><h2>Şube Performans Merkezi</h2><label>Ölçüt<select data-measure>'+measures.map(([l],i)=>'<option value="'+i+'" '+(metric===i?'selected':'')+'>'+l+'</option>').join('')+'</select></label><div data-ranking aria-live="polite">'+compare()+'</div></section>':'')+
       '<section><h2>Şube karşılaştırması</h2><p>Yalnızca girilen aylık raporlar toplanır. Stok değeri ve kritik raf sayısı günceldir.</p><div style="overflow:auto"><table style="white-space:nowrap;text-align:left;border-spacing:16px 10px"><thead><tr>'+['Şube','Net satış','Satış maliyeti','Gider','Faaliyet kârı','Marj','Çalışan','Kişi başı satış','Hedef oranı','Güncel stok'].map(l=>'<th>'+l+'</th>').join('')+'</tr></thead><tbody>'+
       list.slice().sort((a,b)=>(b.months[month]?profit(b.months[month]):-Infinity)-(a.months[month]?profit(a.months[month]):-Infinity)).map(t=>{
         const v=t.months[month];
         return '<tr><td><button data-id="'+esc(t.id)+'" class="'+(t===x?'primary':'')+'">'+esc(t.name)+'</button></td>'+(v?[tl(v.sales),tl(v.cost),tl(v.expense),tl(profit(v)),pct(profit(v),v.sales),v.staff,v.staff?tl(v.sales/v.staff):'—',pct(v.sales,v.goal)].map(n=>'<td>'+n+'</td>').join(''):'<td colspan="8">Rapor yok</td>')+'<td>'+stock(t)+'</td></tr>';
       }).join('')+'</tbody></table></div></section>'+
       (mode&&write?'<section><h2>'+(x?'Şube ayarları':'Yeni şube')+'</h2><form class="row">'+field('name','Şube adı',x?.name)+'<label>Bağlı depo<select name="site"><option value="">Bağlantı yok</option>'+sites.map(s=>'<option '+(s===x?.site?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label><button class="primary">Şubeyi kaydet</button>'+(selected?'<button type="button" data-op="cancel">Vazgeç</button>':'')+'</form></section>':
       x?'<div class="grid"><section><h2>'+esc(x.name)+' · '+month+'</h2><p>Depo · '+esc(x.site||'Bağlanmadı')+'</p>'+(write?'<button data-op="edit">Şube ayarları</button><p>İadeler düşüldükten sonraki satışları girin. Giderlere satış maliyetini tekrar eklemeyin.</p><form class="grid">'+[['sales','Net satış (TL)'],['cost','Satılan ürün maliyeti (TL)'],['expense','İşletme gideri (TL)'],['staff','Çalışan sayısı'],['goal','Satış hedefi (TL, yoksa 0)']].map(([k,l])=>field(k,l,r?r[k]/(k==='staff'?1:100):'','number')).join('')+'<button class="primary">'+(r?'Raporu güncelle':'Raporu kaydet')+'</button></form>':'')+'</section><section><h2>Aylık geçmiş</h2>'+ (Object.keys(x.months).sort().reverse().map(m=>'<article><button data-month="'+esc(m)+'">'+esc(m)+'</button><p>Satış '+tl(x.months[m].sales)+' · Kâr '+tl(profit(x.months[m]))+'</p></article>').join('')||'<p>Henüz rapor yok.</p>')+'</section></div>':'');
     }
     root.onchange=e=>{
       if(e.target.matches('[data-measure]')){
         metric=Number(e.target.value);
         root.querySelector('[data-ranking]').innerHTML=compare();
         return;
       }
       if(e.target.type==='month'&&e.target.value){month=e.target.value;draw()}};
     root.onclick=e=>{
       const b=e.target.closest('button');if(!b||busy)return;
       const {op,id,month:m}=b.dataset;
       if(id){selected=id;mode='';draw()}
       if(m){month=m;draw()}
       if(op&&write){mode=op==='cancel'?'':op;draw()}
     };
     root.onsubmit=e=>{
       e.preventDefault();if(!write||busy||!valid())return;
       const v=Object.fromEntries(new FormData(e.target)),x=current();
       const update=y=>save({branches:db.branches.map(t=>t.id===selected?y:t)});
       if(mode){
         v.name=v.name.trim();
         if(!v.name||db.branches.some(t=>(mode==='new'||t.id!==selected)&&(t.name.toLocaleLowerCase('tr')===v.name.toLocaleLowerCase('tr')||(v.site&&v.site===t.site))))return note('Benzersiz bir şube adı ve kullanılmayan bir depo seçin.');
         if(mode==='edit')return update({...x,...v});
         const item={...v,id:id(),months:{}};
         return save({branches:[item,...db.branches]},item.id);
       }
       const r=Object.fromEntries(Object.entries(v).map(([k,n])=>[k,Math.round(Number(n)*(k==='staff'?1:100))]));
       update({...x,months:{...x.months,[month]:r}});
     };
     async function save(next,target=selected){
       if(!valid()||!write||busy)return;
       busy=true;root.inert=true;
       try{
         if(demo){app.DS.branches=next;app.dsave()}
         else{
           const t=app.sb.from('biz_records');
           const q=version?t.update({data:next}).eq('id',version.id).eq('store_id',store.id).eq('kind','branches').eq('updated_at',version.updated_at):t.insert({store_id:store.id,kind:'branches',title:'Şube Yönetimi',data:next});
           const r=await q.select('id,updated_at').single();if(r.error)throw Error('Kayıt yapılamadı. Yetki ve güncel kayıtları kontrol et.');version=r.data;
         }
         db=next;selected=target;editing=mode='';draw('Kaydedildi.');
       }catch(e){note(e.message)}finally{busy=false;root.inert=false}
     }
     draw();
   }
   if(demo)app.V.subeag=()=>{
     const key=id();queueMicrotask(()=>{const el=view.querySelector('[data-branches="'+key+'"]');if(el)start(el,app.DS.branches||=sample(),null,null,app.DS.warehouse?.bins||[{site:"Merkez",qty:50,min:15,price:150},{site:"Şube",qty:200,min:40,price:2}])});
     return '<div class="crm" data-branches="'+key+'"></div>';
   };
   else app.VIEWS.subeag=async()=>{
     if(app.needStore())return;
     const store=app.S.store,el=document.createElement('div');el.className='crm';el.textContent='Şubeler yükleniyor…';view.replaceChildren(el);
     const get=kind=>app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind',kind).maybeSingle();
     const [{data,error},plan]=await Promise.all([get('branches'),get('production_plan')]);
     if(!el.isConnected||store!==app.S.store)return;
     if(error||plan.error){el.textContent='Şubeler alınamadı.';return}
     start(el,data?.data||{branches:[]},store,data,plan.data?.data?.warehouse?.bins||[]);
   };
 }
 (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
 document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
