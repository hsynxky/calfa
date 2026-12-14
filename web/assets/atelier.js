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
    const depNav=ref?.cloneNode(true);
    if(depNav){
      depNav.removeAttribute('data-m');depNav.removeAttribute('aria-current');depNav.hidden=false;
      depNav.dataset.v='depo';depNav.href='#depo';depNav.querySelector('span').textContent='Depo Yönetimi';ref.after(depNav);
    }
    const empty=()=>({bins:[],logs:[]});
    const seed=()=>({bins:[{id:'wood',site:'Merkez',shelf:'A1',code:'CL-42',name:'Çam levha',qty:50,min:15,price:150},{id:'screw',site:'Şube',shelf:'B2',code:'VD-08',name:'Vida',qty:200,min:40,price:2}],logs:[]});
    function useParts(db,o){
      const next=structuredClone(db);
      for(const m of calc(o).parts){
        if(!m.bin)continue;
        const b=next.bins.find(b=>b.id===m.bin);
        if(!b||b.qty<m.gross)throw Error(m.name+' için depo stoğu yetersiz.');
        b.qty-=m.gross;
        next.logs.unshift({date:iso(),text:o.title+' · '+b.site+' / '+b.shelf+' · '+b.name+' · Üretim −'+m.gross});
      }
      return next;
    }
    async function persist(store,version,orders,warehouse){
      if(demo){app.DS.warehouse=warehouse;app.DS.atelier=orders;app.dsave();return}
      const t=app.sb.from('biz_records'),data={orders,warehouse};
      const q=version?t.update({data}).eq('store_id',store.id).eq('id',version.id).eq('kind','production_plan').eq('updated_at',version.updated_at):t.insert({id:store.id,store_id:store.id,title:'Üretim Atölyesi',kind:'production_plan',data});
      const r=await q.select('id,updated_at').single();
      if(r.error)throw Error('Kaydedilemedi. Sayfayı yenileyip kayıtları ve yetkini kontrol et.');
      return r.data;
    }
    function warehouseView(root,store,orders,db,version){
      const write=demo||app.canWrite();
      let busy=false,filter='',selected='',site='';
      const field=(k,l,v='',type='text')=>'<label>'+l+'<input required maxlength="80" name="'+k+'" type="'+type+'" value="'+esc(v)+'" '+(type==='number'?'min="0" max="100000000" step="'+(k==='price'?'0.01':'1')+'"':'')+'></label>';
      const desc=b=>b.site+' / '+b.shelf+' · '+b.code+' · '+b.name;
      const norm=s=>s.trim().toLocaleLowerCase('tr');
      const valid=()=>root.isConnected&&(demo||app.S.store===store);
      function draw(msg=''){
        const sites=[...new Set(db.bins.map(b=>b.site))],list=db.bins.filter(b=>(!site||b.site===site)&&norm(desc(b)).includes(norm(filter)));
        const b=list.find(x=>x.id===selected)||list[0];
        selected=b?.id;
        const money=list.reduce((n,x)=>n+x.qty*x.price,0);
        root.innerHTML='<div class="row"><h1>Depo Yönetimi</h1><a href="#atolye">Üretim Atölyesi →</a></div><p>'+(demo?'Örnek kayıtlar · ':'')+'Raf bazında işletme stoğu. Pazaryerine stok gönderilmez.</p><div role="status">'+esc(msg)+'</div>'+
        '<div class="metrics">'+[['Depo / şube',sites.length],['Listelenen stok',list.reduce((n,x)=>n+x.qty,0)],['Minimumda veya altında',list.filter(x=>x.qty<=x.min).length],['Listelenen değer',tl(money)]].map(([l,v])=>'<article><small>'+l+'</small><b>'+v+'</b></article>').join('')+'</div>'+
        '<section><form data-find class="grid"><label>Depo / şube<select name="site"><option value="">Tümü</option>'+sites.map(s=>'<option '+(s===site?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label><label>Ürün, barkod veya QR kod<input name="filter" value="'+esc(filter)+'" placeholder="Kodu yaz veya okut"></label><button>Ara</button><button type="button" data-clear>Tüm stoklar</button></form><small>Klavye gibi çalışan barkod veya QR okuyucu kullanabilirsin.</small>'+
        '<div class="scroll"><table><thead><tr><th>Depo / raf · Kod · Ürün</th><th>Stok</th><th>Alt sınır</th><th>Birim</th><th>Değer</th></tr></thead><tbody>'+list.map(x=>'<tr><td><button data-pick="'+x.id+'" aria-current="'+(b===x)+'">'+esc(desc(x))+'</button></td><td class="'+(x.qty<=x.min?'late':'')+'">'+x.qty+(x.qty<=x.min?' · Kritik':'')+'</td><td>'+x.min+'</td><td>'+tl(x.price)+'</td><td>'+tl(x.qty*x.price)+'</td></tr>').join('')+'</tbody></table></div>'+(list.length?'':'<p>Kayıt yok.</p>')+'</section>'+
        (write&&b?'<section><h2>'+esc(desc(b))+'</h2><form data-move class="grid"><label>Hareket<select name="action"><option>Giriş</option><option>Çıkış</option><option>Sayım</option><option>Transfer</option></select></label>'+field('qty','Adet','','number')+'<label hidden>Hedef depo<input disabled required maxlength="80" name="dest"></label><label hidden>Hedef raf<input disabled required maxlength="80" name="shelf"></label><button class="primary">Hareketi kaydet</button></form><p>Sayımda fiziksel toplamı gir. Fark hareket geçmişine kaydedilir.</p></section>':'')+
        (write?'<section><h2>Yeni stok kartı</h2><form data-create class="grid">'+field('site','Depo / şube')+field('shelf','Raf')+field('name','Ürün adı')+field('code','Barkod / QR içeriği')+field('qty','Başlangıç stoğu',0,'number')+field('min','Minimum stok',0,'number')+field('price','Birim maliyet (TL)',0,'number')+'<button>Kartı ekle</button></form></section>':'')+
        '<section><h2>Hareket geçmişi · Tüm depolar</h2>'+db.logs.map(l=>'<p>'+esc(l.date)+' · '+esc(l.text)+'</p>').join('')+'</section>';
      }
      root.onclick=e=>{
        const b=e.target.closest('button');if(!b||busy)return;
        if(b.dataset.pick){selected=b.dataset.pick;draw()}
        if(b.hasAttribute('data-clear')){filter=site='';draw()}
      };
      root.onchange=e=>{if(e.target.name==='action')for(const k of ['dest','shelf']){
        const t=e.target.form.elements[k];t.disabled=t.parentElement.hidden=e.target.value!=='Transfer';
      }};
      root.onsubmit=async e=>{
        e.preventDefault();if(busy||!valid())return;
        const f=e.target,v=Object.fromEntries([...new FormData(f)].map(([k,x])=>[k,x.trim()]));
        if(f.hasAttribute('data-find')){site=v.site;filter=v.filter;return draw()}
        if(!write)return;
        const next=structuredClone(db),n=+v.qty;
        const fail=t=>root.querySelector('[role=status]').textContent=t;
        if(Object.values(v).some(x=>!x))return fail('Boş alanları tamamla.');
        const find=(s,r,c)=>next.bins.find(x=>norm(x.site)===norm(s)&&norm(x.shelf)===norm(r)&&norm(x.code)===norm(c));
        let text;
        if(f.hasAttribute('data-create')){
          if(find(v.site,v.shelf,v.code))return fail('Bu rafta aynı kod zaten var.');
          if(next.bins.some(x=>norm(x.code)===norm(v.code)&&norm(x.name)!==norm(v.name)))return fail('Bu kod başka bir ürünle eşleşiyor.');
          const b={...v,id:crypto.randomUUID(),qty:n,min:+v.min,price:+v.price};
          next.bins.push(b);text=desc(b)+' · Açılış +'+n;selected=b.id;site=filter='';
        }else{
          const b=next.bins.find(x=>x.id===selected);
          if(!b||(!n&&v.action!=='Sayım'))return fail('Pozitif adet gir.');
          const delta=v.action==='Giriş'?n:v.action==='Sayım'?n-b.qty:-n;
          if(b.qty+delta<0)return fail('Yetersiz stok.');
          text=desc(b)+' · '+v.action+' '+(delta>=0?'+':'')+delta;
          if(v.action==='Transfer'){
            let target=find(v.dest,v.shelf,b.code);
            if(target===b)return fail('Farklı bir hedef seç.');
            if(!target){target={...b,id:crypto.randomUUID(),site:v.dest,shelf:v.shelf,qty:0};next.bins.push(target)}
            target.price=(target.qty*target.price+n*b.price)/(target.qty+n);target.qty+=n;
            text+=' → '+desc(target)+' +'+n;
          }
          b.qty+=delta;
        }
        next.logs.unshift({date:iso(),text});busy=true;root.inert=true;
        try{version=await persist(store,version,orders,next);db=next;draw('Kaydedildi. '+text)}
        catch(err){fail(err.message)}finally{busy=false;root.inert=false}
      };
      draw();
    }
    function start(root,store,orders,version){
      let db=demo?(app.DS.warehouse||=seed()):(version?.data?.warehouse||empty());
      const linked=o=>o.stage?o:{...o,parts:o.parts.map(m=>{
        const b=db.bins.find(x=>x.id===m.bin);
        return b?{...m,price:b.price,stock:b.qty}:m;
      })};
      const write=demo||app.canWrite(),valid=()=>root.isConnected&&(demo||app.S.store===store);
      let active=orders[0]?.id,busy=false;
      const get=()=>{const o=orders.find(o=>o.id===active);return o&&linked(o)};
      const field=(key,label,v='',min=0,step='0.01')=>'<label>'+label+'<input required name="'+key+'" value="'+esc(v)+'" '+(min===null?'maxlength="90"':'type="number" min="'+min+'" max="100000000" step="'+step+'"')+'></label>';
      const part=(m={})=>'<div class="grid" data-part><label>Depo bağlantısı<select data-bin><option value="">Elle gir</option>'+db.bins.map(b=>'<option value="'+b.id+'" '+(b.id===m.bin?'selected':'')+'>'+esc(b.site+' / '+b.shelf+' · '+b.name+' · '+b.qty)+'</option>').join('')+'</select></label>'+field('material','Malzeme ve birim',m.name,null)+field('per','Ürün başına',m.per,0.001,0.001)+field('stock','Ayrılan stok',m.stock??0,0,1)+field('price','Birim TL',m.price)+field('waste','Ek fire %',m.waste??0)+'<button type="button" data-remove>Çıkar</button></div>';
      const table=(head,rows)=>'<div class="scroll"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
      function draw(msg=''){
        const o=get(),c=o&&calc(o);
        root.innerHTML='<h1>Üretim Atölyesi</h1><p>'+(demo?'Örnek veriler · Bu tarayıcıda saklanır. ':'')+'Reçetede depo seçersen üretim başladığında ilgili raftan stok düşer. Elle girilen stoklar etkilenmez.</p><div role="status">'+esc(msg)+'</div>'+
          '<div class="tabs">'+orders.map(x=>'<button data-open="'+x.id+'" aria-current="'+(x===o)+'">'+esc(x.title)+' · '+stages[x.stage]+'</button>').join('')+(write?'<button data-new>+ Yeni üretim emri</button>':'')+'</div>'+
          (o?'<section><div class="row"><h2>'+esc(o.title)+' · '+o.qty+' adet</h2><b>'+stages[o.stage]+'</b></div>'+
          '<div class="metrics">'+[['Planlanan maliyet',tl(c.cost)],['Birim maliyet',tl(c.cost/o.qty)],['Tahmini kâr',tl(c.profit)],['Eksik malzeme',tl(c.buy)]].map(([l,v])=>'<article><small>'+l+'</small><b>'+v+'</b></article>').join('')+'</div>'+
          '<p>Günde '+o.capacity+' adet · '+c.days+' takvim günü · Planlanan bitiş '+new Date(Date.parse(o.start)+(c.days-1)*86400000).toLocaleDateString('tr-TR',{timeZone:'UTC'})+'. Tedarik süresi hariç.</p>'+
          '<p>Satış '+tl(o.sale)+' · İşçilik '+tl(o.labor)+' · Diğer giderler '+tl(o.other)+' · Malzeme maliyetine dahil fire ve yuvarlama '+tl(c.waste)+'</p>'+
          table(['Reçete','Birim / ürün','Fire','İhtiyaç','Ayrılan','Eksik','Maliyet',''],c.parts.map((m,i)=>[esc(m.name)+(m.bin?' · Depo':''),m.per,'%'+m.waste,m.gross,m.stock,m.short,tl(m.gross*m.price),m.short&&o.stage<3?'<button data-buy-part="'+i+'">Satın almaya aktar</button>':'']))+
          '<p>Malzemeler tam satın alma birimine yuvarlanır. Örneğin kumaşı santimetre olarak girebilirsin.</p>'+
          (o.stage===3?'<div class="call">Gerçekleşen satış '+tl(o.actualSale)+' · Toplam maliyet '+tl(o.actualCost)+' · Bildirilen fire maliyeti '+tl(o.actualWaste)+' · <b>Kâr '+tl(o.actualSale-o.actualCost)+'</b> · Plandan fark '+tl(o.actualSale-o.actualCost-c.profit)+'</div>':
           write?(o.stage===2?'<form data-finish class="grid">'+field('actualSale','Gerçek satış (TL)')+field('actualCost','Fire dahil toplam maliyet (TL)')+field('actualWaste','İçindeki fire (TL)')+'<button class="primary">Üretimi tamamla</button></form>':'<button class="primary" data-next '+(o.stage===0&&c.parts.some(m=>m.short)?'disabled':'')+'>'+['Üretime başla','Kalite kontrolüne geç'][o.stage]+'</button>'+(o.stage===0&&c.parts.some(m=>m.short)?'<p>Başlamak için eksikleri tamamlayıp ayrılan stokları güncelle.</p>':'')):'')+
          (write?'<div class="tabs">'+(o.stage===0?'<button data-edit>Emri düzenle</button>':'')+'<button data-duplicate>Reçeteyle yeni emir</button></div>':'')+'</section>':'<p>Henüz üretim emri yok.</p>');
      }
      function edit(o={},copy=false){
        root.innerHTML='<h1>Üretim emri</h1><div role="status"></div><form data-order="'+(copy?'':o.id||'')+'"><section class="grid">'+field('title','Ürün / sipariş no',copy?'':o.title,null)+field('qty','Adet',o.qty??1,1,1)+field('capacity','Günlük kapasite',o.capacity??10,1,1)+'<label>Başlangıç<input required name="start" type="date" value="'+(copy?iso():o.start||iso())+'"></label>'+field('sale','Toplam satış TL',copy?'':o.sale)+field('labor','Toplam işçilik TL',o.labor??0)+field('other','Diğer gider TL',o.other??0)+'</section><section><h2>Malzeme reçetesi</h2><div data-list>'+(o.parts||[{}]).map(m=>part(copy?{...m,stock:0}:m)).join('')+'</div><button type="button" data-add>+ Malzeme</button></section><button class="primary">Emri kaydet</button> <button type="button" data-back>Vazgeç</button></form>';
        root.querySelectorAll('[data-bin]').forEach(el=>{if(el.value)el.dispatchEvent(new Event('change',{bubbles:true}))});
      }
      const note=s=>root.querySelector('[role=status]').textContent=s;
      async function save(o){
        if(!valid()||busy||!write)return;
        busy=true;root.inert=true;
        const next=[o,...orders.filter(x=>x.id!==o.id)];
        try{
          const changed=o.stage===1&&get()?.stage===0?useParts(db,o):db;
          version=await persist(store,version,next,changed);db=changed;
          orders=next;active=o.id;draw('Kaydedildi.');
        }catch(e){note(e.message)}finally{root.inert=false;busy=false}
      }
      root.onchange=e=>{
        if(!e.target.matches('[data-bin]'))return;
        const b=db.bins.find(x=>x.id===e.target.value),row=e.target.closest('[data-part]');
        for(const [key,v] of [['material',b?.name],['stock',b?.qty],['price',b?Number(b.price.toFixed(2)):undefined]]){
          const input=row.querySelector('[name="'+key+'"]');input.readOnly=!!b;
          if(b)input.value=v;
        }
      };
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
          const bin=row.querySelector("[data-bin]").value,b=db.bins.find(x=>x.id===bin);return {bin,name:b?.name||name,per:+per,stock:b?.qty??+stock,price:b?.price??+price,waste:+waste};
        });
        if(!v.title.trim()||parts.some(m=>!m.name||m.waste>100)||new Set(parts.map(m=>m.name.toLocaleLowerCase('tr'))).size!==parts.length)return note('İsimleri, mükerrer malzemeleri ve fire yüzdesini kontrol et.');
        const o={id:f.dataset.order||crypto.randomUUID(),title:v.title.trim(),start:v.start,qty:+v.qty,capacity:+v.capacity,sale:+v.sale,labor:+v.labor,other:+v.other,stage:0,parts};
        if(calc(o).parts.some(m=>m.gross>1000000))return note('Malzeme başına en fazla 1 milyon birim planla.');
        save(o);
      };
      draw();
    }
    if(demo)app.V.depo=()=>{
      const k=crypto.randomUUID();queueMicrotask(()=>{const el=view.querySelector('[data-warehouse="'+k+'"]');if(el)warehouseView(el,null,app.DS.atelier,app.DS.warehouse||=seed())});
      return '<div class="crm" data-warehouse="'+k+'"></div>';
    };
    if(demo)app.V.atolye=()=>{
      const key=crypto.randomUUID();
      queueMicrotask(()=>{const el=view.querySelector('[data-shop="'+key+'"]');if(el)start(el,null,app.DS.atelier||=[{id:'sample',title:'Ahşap raf · S-104',qty:20,capacity:5,start:iso(),sale:18000,labor:3200,other:800,stage:0,parts:[{name:'Çam levha',per:2,price:150,waste:5,stock:30},{name:'Vida',per:8,price:2,waste:0,stock:200}]}])});
      return '<div class="crm" data-shop="'+key+'"></div>';
    };
    else for(const route of ['depo','atolye'])app.VIEWS[route]=async()=>{
      if(app.needStore())return;
      const store=app.S.store,el=document.createElement('div');el.className='crm';view.replaceChildren(el);el.textContent='Emirler yükleniyor…';
      const {data,error}=await app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind','production_plan').maybeSingle();
      if(!el.isConnected||app.S.store!==store)return;
      if(error){el.textContent='Emirler alınamadı.';return}
      if(route==='depo')warehouseView(el,store,data?.data.orders||[],data?.data.warehouse||empty(),data);
      else start(el,store,data?.data.orders||[],data);
    };
  }
  (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
  document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
