(()=>{
  const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;');
  const tl=n=>n.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
  const iso=(offset=0)=>new Date(Date.now()+10800000+offset*86400000).toISOString().slice(0,10);
  const stages=['Planlandı','Üretimde','Kalite kontrol','Tamamlandı'];
  function calc(o){
    const parts=o.parts.map(m=>{
      const net=m.per*o.qty,gross=Math.ceil(net*(1+m.waste/100)-1e-8);
      return {...m,gross,short:Math.max(0,gross-m.stock),scrap:(gross-net)*m.price};
    });
    const sum=f=>parts.reduce((s,m)=>s+f(m),0);
    const cost=sum(m=>m.gross*m.price)+o.labor+o.other;
    return {parts,cost,waste:sum(m=>m.scrap),buy:sum(m=>m.short*m.price),profit:o.sale-cost,days:Math.ceil(o.qty/o.capacity)};
  }
  function install(app,demo){
    const ref=document.querySelector('.sb-nav a[data-v="nakit"]');
    if(ref){
      const a=ref.cloneNode(true);a.removeAttribute('data-m');a.removeAttribute('aria-current');a.hidden=false;
      a.dataset.v='atolye';a.href='#atolye';a.querySelector('span').textContent='Üretim Atölyesi';ref.after(a);
    }
    const {view}=app;
    function start(root,store,orders,version){
      const write=demo||app.canWrite(),valid=()=>root.isConnected&&(demo||app.S.store===store);
      let active=orders[0]?.id,busy=false;
      const get=()=>orders.find(o=>o.id===active);
      const field=(key,label,v='',min=0,step='0.01')=>'<label>'+label+'<input required name="'+key+'" value="'+esc(v)+'" '+(min===null?'maxlength="90"':'type="number" min="'+min+'" max="100000000" step="'+step+'"')+'></label>';
      const part=(m={})=>'<div class="grid" data-part>'+field('material','Malzeme ve birim',m.name,null)+field('per','Ürün başına',m.per,0.001,0.001)+field('stock','Ayrılan stok',m.stock??0,0,1)+field('price','Birim TL',m.price)+field('waste','Ek fire %',m.waste??0)+'<button type="button" data-remove>Çıkar</button></div>';
      const table=(head,rows)=>'<div class="scroll"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
      function draw(msg=''){
        const o=get(),c=o&&calc(o);
        root.innerHTML='<h1>Üretim Atölyesi</h1><p>'+(demo?'Örnek veriler · Bu tarayıcıda saklanır. ':'')+'Her emrin stok ve kapasite payını ayrı gir. Ortak depodan otomatik düşüm yapılmaz.</p><div role="status">'+esc(msg)+'</div>'+
          '<div class="tabs">'+orders.map(x=>'<button data-open="'+x.id+'" aria-current="'+(x===o)+'">'+esc(x.title)+' · '+stages[x.stage]+'</button>').join('')+(write?'<button data-new>+ Yeni üretim emri</button>':'')+'</div>'+
          (o?'<section><div class="row"><h2>'+esc(o.title)+' · '+o.qty+' adet</h2><b>'+stages[o.stage]+'</b></div>'+
          '<div class="metrics">'+[['Planlanan maliyet',tl(c.cost)],['Birim maliyet',tl(c.cost/o.qty)],['Tahmini kâr',tl(c.profit)],['Eksik malzeme',tl(c.buy)]].map(([l,v])=>'<article><small>'+l+'</small><b>'+v+'</b></article>').join('')+'</div>'+
          '<p>Günde '+o.capacity+' adet · '+c.days+' takvim günü · Planlanan bitiş '+new Date(Date.parse(o.start)+(c.days-1)*86400000).toLocaleDateString('tr-TR',{timeZone:'UTC'})+'. Tedarik süresi hariç.</p>'+
          '<p>Satış '+tl(o.sale)+' · İşçilik '+tl(o.labor)+' · Diğer giderler '+tl(o.other)+' · Malzeme maliyetine dahil fire ve yuvarlama '+tl(c.waste)+'</p>'+
          table(['Reçete','Birim / ürün','Fire','İhtiyaç','Ayrılan','Eksik','Maliyet',''],c.parts.map((m,i)=>[esc(m.name),m.per,'%'+m.waste,m.gross,m.stock,m.short,tl(m.gross*m.price),m.short&&o.stage<3?'<button data-buy-part="'+i+'">Satın almaya aktar</button>':'']))+
          '<p>Malzemeler tam satın alma birimine yuvarlanır. Örneğin kumaşı santimetre olarak girebilirsin.</p>'+
          (o.stage===3?'<div class="call">Gerçekleşen satış '+tl(o.actualSale)+' · Toplam maliyet '+tl(o.actualCost)+' · Bildirilen fire maliyeti '+tl(o.actualWaste)+' · <b>Kâr '+tl(o.actualSale-o.actualCost)+'</b> · Plandan fark '+tl(o.actualSale-o.actualCost-c.profit)+'</div>':
           write?(o.stage===2?'<form data-finish class="grid">'+field('actualSale','Gerçek satış (TL)')+field('actualCost','Fire dahil toplam maliyet (TL)')+field('actualWaste','İçindeki fire (TL)')+'<button class="primary">Üretimi tamamla</button></form>':'<button class="primary" data-next '+(o.stage===0&&c.parts.some(m=>m.short)?'disabled':'')+'>'+['Üretime başla','Kalite kontrolüne geç'][o.stage]+'</button>'+(o.stage===0&&c.parts.some(m=>m.short)?'<p>Başlamak için eksikleri tamamlayıp ayrılan stokları güncelle.</p>':'')):'')+
          (write?'<div class="tabs">'+(o.stage===0?'<button data-edit>Emri düzenle</button>':'')+'<button data-duplicate>Reçeteyle yeni emir</button></div>':'')+'</section>':'<p>Henüz üretim emri yok.</p>');
      }
      function edit(o={},copy=false){
        root.innerHTML='<h1>Üretim emri</h1><div role="status"></div><form data-order="'+(copy?'':o.id||'')+'"><section class="grid">'+field('title','Ürün / sipariş no',copy?'':o.title,null)+field('qty','Adet',o.qty??1,1,1)+field('capacity','Günlük kapasite',o.capacity??10,1,1)+'<label>Başlangıç<input required name="start" type="date" value="'+(copy?iso():o.start||iso())+'"></label>'+field('sale','Toplam satış TL',copy?'':o.sale)+field('labor','Toplam işçilik TL',o.labor??0)+field('other','Diğer gider TL',o.other??0)+'</section><section><h2>Malzeme reçetesi</h2><div data-list>'+(o.parts||[{}]).map(m=>part(copy?{...m,stock:0}:m)).join('')+'</div><button type="button" data-add>+ Malzeme</button></section><button class="primary">Emri kaydet</button> <button type="button" data-back>Vazgeç</button></form>';
      }
      const note=s=>root.querySelector('[role=status]').textContent=s;
      async function save(o){
        if(!valid()||busy||!write)return;
        busy=true;root.inert=true;
        const next=[o,...orders.filter(x=>x.id!==o.id)];
        try{
          if(demo){app.DS.atelier=next;app.dsave()}
          else{
            const t=app.sb.from('biz_records'),data={orders:next};
            const q=version?t.update({data}).eq('store_id',store.id).eq('id',version.id).eq('kind','production_plan').eq('updated_at',version.updated_at):t.insert({store_id:store.id,title:'Üretim Atölyesi',kind:'production_plan',data});
            const r=await q.select('id,updated_at').single();
            if(r.error)throw Error('Kaydedilemedi. Mağaza yetkisini ve güncel kayıtları kontrol et.');
            version=r.data;
          }
          orders=next;active=o.id;draw('Kaydedildi.');
        }catch(e){note(e.message)}finally{root.inert=false;busy=false}
      }
      root.onclick=e=>{
        const b=e.target.closest('button');if(!b||busy||!valid())return;
        const d=b.dataset,o=get();
        if(d.open){active=d.open;return draw()}
        if(d.buyPart!=null){
          const m=calc(o).parts[+d.buyPart];
          window.calfaMaterial={store:demo?'demo':store.id,title:m.name,cost:m.price,qty:m.short};location.hash='satinal';return;
        }
        if(!write)return;
        if('new'in d)edit();
        if('edit'in d)edit(o);
        if('duplicate'in d)edit(o,true);
        if('back'in d)draw();
        if('add'in d)root.querySelector('[data-list]').insertAdjacentHTML('beforeend',part());
        if('remove'in d&&root.querySelectorAll('[data-part]').length>1)b.closest('[data-part]').remove();
        if('next'in d)save({...o,stage:o.stage+1});
      };
      root.onsubmit=e=>{
        e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));
        if(f.hasAttribute('data-finish')){
          if(+v.actualWaste>+v.actualCost)return note('Fire toplam maliyeti aşamaz.');
          return save({...get(),stage:3,actualSale:+v.actualSale,actualCost:+v.actualCost,actualWaste:+v.actualWaste});
        }
        const parts=[...f.querySelectorAll('[data-part]')].map(row=>{
          const [name,per,stock,price,waste]=[...row.querySelectorAll('input')].map(x=>x.value.trim());
          return {name,per:+per,stock:+stock,price:+price,waste:+waste};
        });
        if(!v.title.trim()||parts.some(m=>!m.name||m.waste>100)||new Set(parts.map(m=>m.name.toLocaleLowerCase('tr'))).size!==parts.length)return note('İsimleri, mükerrer malzemeleri ve fire yüzdesini kontrol et.');
        const o={id:f.dataset.order||crypto.randomUUID(),title:v.title.trim(),start:v.start,qty:+v.qty,capacity:+v.capacity,sale:+v.sale,labor:+v.labor,other:+v.other,stage:0,parts};
        if(calc(o).parts.some(m=>m.gross>1000000))return note('Malzeme başına en fazla 1 milyon birim planla.');
        save(o);
      };
      draw();
    }
    if(demo)app.V.atolye=()=>{
      const key=crypto.randomUUID();
      queueMicrotask(()=>{const el=view.querySelector('[data-shop="'+key+'"]');if(el)start(el,null,app.DS.atelier||=[{id:'sample',title:'Ahşap raf · S-104',qty:20,capacity:5,start:iso(),sale:18000,labor:3200,other:800,stage:0,parts:[{name:'Çam levha',per:2,price:150,waste:5,stock:30},{name:'Vida',per:8,price:2,waste:0,stock:200}]}])});
      return '<div class="crm" data-shop="'+key+'"></div>';
    };
    else app.VIEWS.atolye=async()=>{
      if(app.needStore())return;
      const store=app.S.store,el=document.createElement('div');el.className='crm';view.replaceChildren(el);el.textContent='Emirler yükleniyor…';
      const {data,error}=await app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind','production_plan').maybeSingle();
      if(!el.isConnected||app.S.store!==store)return;
      if(error){el.textContent='Emirler alınamadı.';return}
      start(el,store,data?.data.orders||[],data);
    };
  }
  (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
  document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
