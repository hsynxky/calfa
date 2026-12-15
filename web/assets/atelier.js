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
  function distribution(groups,days){
    const plans=[],supply=[];
    for(const g of groups){
      if(g.sales==null)continue;
      g.target=Math.max(g.min,Math.ceil(g.sales*days/30));
      g.missing=Math.max(0,g.target-g.qty);
      let spare=g.qty-g.target;
      for(const bin of [...g.bins].sort((a,b)=>(b.qty-b.min)-(a.qty-a.min))){
        const available=Math.min(spare,bin.qty-bin.min);
        if(available>0){supply.push({bin,available});spare-=available}
      }
    }
    supply.sort((a,b)=>b.available-a.available);
    const priority=g=>g.sales?g.qty*30/g.sales:Infinity;
    for(const g of groups.filter(g=>g.sales!=null&&g.missing).sort((a,b)=>priority(a)-priority(b)||b.missing-a.missing)){
      const shelf=[...g.bins].sort((a,b)=>(a.qty-a.min)-(b.qty-b.min))[0]?.shelf||'';
      for(const src of supply){
        if(!g.missing)break;
        const qty=Math.min(g.missing,src.available);
        if(!qty)continue;
        plans.push({bin:src.bin,dest:g.site,shelf,qty});
        src.available-=qty;g.missing-=qty;
      }
    }
    return plans;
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
    const qcLink=ref?.cloneNode(true);
    if(qcLink){
      qcLink.removeAttribute('data-m');qcLink.removeAttribute('aria-current');qcLink.hidden=false;
      qcLink.dataset.v='kalite';qcLink.href='#kalite';qcLink.querySelector('span').textContent='Kalite Kontrol';ref.after(qcLink);
    }
    async function quality(root,store,orders,db,version){
      const valid=()=>root.isConnected&&(demo||app.S.store===store),write=demo||app.canWrite();
      let busy=false,filter='',incoming=[],warning='';
      if(demo){
        incoming=app.DS.supply_order??[{id:'0',title:'Örnek Ambalaj',data:{ref:'Kraft kutu · S-26',events:[{amount:320}]}},{id:'2',title:'Örnek Cam',data:{ref:'Cam vazo · S-25',events:[{amount:60}]}}];
        if(!db.qc)db.qc=[{id:'demo',key:'s:0',name:'Örnek Ambalaj · Kraft kutu · S-26',date:iso(),qty:40,bad:2,cost:120,reason:'Kenar ezilmesi',tests:['Ölçü','Görünüm','Paketleme'],failed:['Görünüm'],closed:false}];
      }else{
        for(;;){
          const {data,error}=await app.sb.from('biz_records').select('id,title,data').eq('store_id',store.id).eq('kind','supply_order').order('id').range(incoming.length,incoming.length+499);
          if(!valid())return;
          if(error){warning='Tedarikçi siparişleri alınamadı.';break}
          incoming.push(...data);if(data.length<500)break;
        }
      }
      const kinds={s:'Tedarikçi teslimatı',p:'Üretim emri',b:'Depo rafı'};
      const sources=()=>[
        ...incoming.map(x=>({key:'s:'+x.id,name:x.title+' · '+x.data.ref,max:x.data.events.reduce((n,v)=>n+v.amount,0)})),
        ...(orders||[]).filter(o=>o.stage>=1).map(o=>({key:'p:'+o.id,name:o.title,max:o.qty})),
        ...db.bins.map(b=>({key:'b:'+b.id,name:b.site+' / '+b.shelf+' · '+b.name+' · '+b.code,max:b.qty}))
      ].filter(x=>x.max>0);
      function draw(msg=''){
        const rows=(db.qc||[]).filter(x=>!filter||(filter==='open'?x.bad&&!x.closed:x.key[0]===filter));
        const sum=k=>rows.reduce((n,x)=>n+x[k],0),qty=sum('qty'),bad=sum('bad');
        const options=sources();
        root.innerHTML='<div class="row"><h1>Kalite Kontrol</h1><button data-print>Yazdır / PDF</button></div><p>'+(demo?'Örnek işletme · ':'')+'Teslimatları, üretim emirlerini ve raf stoklarını denetle.</p><div class="tabs"><a href="#teslimtakip">Tedarikçi siparişleri</a><a href="#atolye">Üretim Atölyesi</a><a href="#depo">Depo Yönetimi</a></div><div role="status">'+esc(msg||warning)+'</div>'+
          '<div class="tabs">'+Object.entries({'':'Tümü',open:'Açık sorunlar',...kinds}).map(([k,l])=>'<button aria-current="'+(filter===k)+'" data-filter="'+k+'">'+l+'</button>').join('')+'</div>'+
          '<div class="metrics">'+[['Kontrol edilen',qty],['Kusurlu',bad],['Kusur oranı',qty?(100*bad/qty).toLocaleString('tr-TR',{maximumFractionDigits:2})+'%':'—'],['Hata maliyeti',tl(sum('cost'))]].map(([l,v])=>'<article><small>'+l+'</small><b>'+v+'</b></article>').join('')+'</div><p>Oran her kontrolün örneklemini kapsar. Tekrar kontrol edilen ürünler yeniden sayılır.</p>'+
          (write&&options.length?'<section><h2>Yeni kontrol</h2><form data-qc><div class="grid"><label>Kaynak<select required name="source">'+options.map((x,i)=>'<option value="'+i+'">'+kinds[x.key[0]]+' · '+esc(x.name)+' ('+x.max+' adet)</option>').join('')+'</select></label><label>Kontrol edilen adet<input type="number" required min="1" name="qty"></label><label>Kusurlu adet<input required type="number" min="0" value="0" name="bad"></label><label>Toplam hata maliyeti (TL)<input required type="number" min="0" max="100000000" step=".01" value="0" name="cost"></label></div>'+
          '<p>Her ölçüt için sonucu seç. Aynı üründe birden çok hata varsa ürünü bir kez say.</p><div class="grid">'+['Ölçü','Görünüm','İşlev','Paketleme'].map(k=>'<label>'+k+'<select required name="'+k+'"><option value="">Seç</option><option>Uygun</option><option>Kusurlu</option><option>Uygulanmaz</option></select></label>').join('')+'</div><p><label>Hata nedeni veya kontrol notu<input name="reason" maxlength="240"></label></p><p>Yalnızca depo kontrollerinde kusurlu adet kullanılabilir stoktan ayrılır. Diğer kontroller stok değiştirmez.</p><button class="primary">Kontrolü kaydet</button></form></section>':write?'<p>Başlamak için teslimat kaydet, üretime başla veya depoya stok ekle.</p>':'')+
          '<section><h2>Kontrol geçmişi</h2>'+(rows.map(x=>'<article><div class="row"><b>'+esc(x.name)+'</b><span>'+esc(x.date)+' · '+(!x.bad?'Uygun':x.closed?'Çözüldü':x.key[0]==='b'?'Karantinada':'İnceleme açık')+'</span></div><p>'+kinds[x.key[0]]+' · '+x.qty+' kontrol · '+x.bad+' kusurlu · '+tl(x.cost)+'</p><p>'+x.tests.map(k=>esc(k)+(x.failed.includes(k)?' ✕':' ✓')).join(' · ')+'</p><p>'+esc(x.reason)+'</p>'+
          (x.closed?'<p>'+esc(x.closed)+'</p>':write&&x.bad?'<form class="grid" data-resolution="'+x.id+'"><label>Sonuç<select name="action">'+(x.key[0]==='b'?'<option>Kontrolden geçti, rafa geri al</option><option>Hurda olarak ayır</option>':'<option>Düzeltildi</option>')+'<option>Tedarikçiye iade</option></select></label><label>Çözüm notu<input name="note" required maxlength="180"></label><button>Sorunu kapat</button></form>':'')+'</article>').join('')||'<p>Bu görünümde kontrol yok.</p>')+'</section>';
      }
      root.onclick=e=>{
        const b=e.target.closest('button');if(!b||busy)return;
        if(b.hasAttribute('data-filter')){filter=b.dataset.filter;draw()}
        if(b.hasAttribute('data-print'))window.print();
      };
      root.onsubmit=async e=>{
        e.preventDefault();if(!valid()||busy||!write)return;
        const form=e.target,v=Object.fromEntries(new FormData(form)),next=structuredClone(db);
        const fail=t=>{const el=root.querySelector('[role=status]');el.textContent=t;el.scrollIntoView({block:'nearest'})};
        next.qc ||= [];
        if(form.hasAttribute('data-qc')){
          const source=sources()[+v.source],qty=+v.qty,bad=+v.bad,cost=+v.cost;
          if(!source||!Number.isSafeInteger(qty)||!Number.isSafeInteger(bad)||qty<1||qty>source.max||bad<0||bad>qty)return fail('Adetleri ve kaynaktaki miktarı kontrol et.');
          const tests=['Ölçü','Görünüm','İşlev','Paketleme'].filter(k=>v[k]!=='Uygulanmaz'),failed=tests.filter(k=>v[k]==='Kusurlu');
          if(!tests.length||!!bad!==!!failed.length||bad&&!v.reason.trim()||!bad&&cost)return fail('En az bir ölçütü değerlendir. Kusur varsa adedi, hatalı ölçütü ve nedeni birlikte gir. Uygun kontrollerde hata maliyeti sıfır olmalı.');
          const x={id:crypto.randomUUID(),date:iso(),key:source.key,name:source.name,qty,bad,cost,tests,failed,reason:v.reason.trim(),closed:false};
          if(source.key.startsWith('b:')&&bad){
            const b=next.bins.find(b=>'b:'+b.id===source.key);
            b.qty-=bad;next.logs.unshift({date:iso(),text:x.name+' · Karantina −'+bad});
          }
          next.qc.unshift(x);
        }else{
          const x=next.qc.find(x=>x.id===form.dataset.resolution);
          if(!x||x.closed||!x.bad||!v.note.trim())return fail('Çözüm notunu kontrol et.');
          if(x.key.startsWith('b:')&&v.action.startsWith('Kontrolden')){
            const b=next.bins.find(b=>'b:'+b.id===x.key);
            if(!b)return fail('Kaynak raf bulunamadı.');
            b.qty+=x.bad;next.logs.unshift({date:iso(),text:x.name+' · Karantinadan dönüş +'+x.bad});
          }
          x.closed=iso()+' · '+v.action+' · '+v.note.trim();
        }
        busy=true;root.inert=true;
        try{version=await persist(store,version,orders,next);db=next;filter='';draw('Kaydedildi.')}
        catch(err){fail(err.message)}finally{busy=false;root.inert=false}
      };
      draw();
    }
    function warehouseView(root,store,orders,db,version){
      const write=demo||app.canWrite();
      let busy=false,filter='',selected='',site='';
      const field=(k,l,v='',type='text')=>'<label>'+l+'<input required maxlength="80" name="'+k+'" type="'+type+'" value="'+esc(v)+'" '+(type==='number'?'min="0" max="100000000" step="'+(k==='price'?'0.01':'1')+'"':'')+'></label>';
      const desc=b=>b.site+' / '+b.shelf+' · '+b.code+' · '+b.name;
      const norm=s=>s.trim().toLocaleLowerCase('tr');
      const valid=()=>root.isConnected&&(demo||app.S.store===store);
      let code='',days='14',proposals=[],draft=null;
      const speeds=new Map();
      function allocator(){
        const el=root.querySelector('[data-distribution]');
        const products=new Map(),sites=new Map();
        for(const b of db.bins){products.set(norm(b.code),b);sites.set(norm(b.site),b.site)}
        if(!products.size){el.innerHTML='<h2>Akıllı Stok Dağıtımı</h2><p>İlk stok kartını ekleyerek başla.</p>';return}
        if(!products.has(code))code=products.keys().next().value;
        el.innerHTML='<h2>Akıllı Stok Dağıtımı</h2><p>Tüm depolar için aynı ürün kodu kullanılır. Son 30 günün satışını depo bazında gir. Bilinmeyen satışları boş bırak. Değerler geçicidir.</p><div class="grid"><label>Dağıtılacak ürün<select data-sku>'+[...products].map(([k,b])=>'<option value="'+esc(k)+'" '+(k===code?'selected':'')+'>'+esc(b.name+' · '+b.code)+'</option>').join('')+'</select></label><label>Hedef stok süresi (gün)<input required data-days type="number" min="1" max="180" step="1" value="'+esc(days)+'"></label></div><div data-sites></div><div data-plan aria-live="polite"></div>';
        const product=el.querySelector('[data-sku]'),period=el.querySelector('[data-days]'),target=el.querySelector('[data-plan]');
        function load(){
          const groups=[...sites].map(([k,site])=>{
            const bins=db.bins.filter(b=>norm(b.site)===k&&norm(b.code)===code);
            const id=JSON.stringify([code,k]);
            const value=speeds.get(id)??(demo&&code==='cl-42'?(k==='merkez'?30:k==='şube'?45:''):'');
            return {site,bins,id,value,qty:bins.reduce((s,b)=>s+b.qty,0),min:bins.reduce((s,b)=>s+b.min,0)};
          });
          el.querySelector('[data-sites]').innerHTML='<div class="grid">'+groups.map(g=>'<label>'+esc(g.site)+' · 30 günlük satış (adet)<input data-speed type="number" min="0" max="1000000" step="1" value="'+esc(g.value)+'"><small>Stok '+g.qty+' · Raf alt sınırları '+g.min+(g.bins.length?'':' · Kart yok, stok 0 varsayılır')+'</small></label>').join('')+'</div>';
          const inputs=[...el.querySelectorAll('[data-speed]')];
          function recalc(){
            days=period.value;proposals=[];
            inputs.forEach((x,i)=>{speeds.set(groups[i].id,x.value);groups[i].sales=x.value===''?null:x.valueAsNumber});
            if(!period.validity.valid||inputs.some(x=>!x.validity.valid)){target.textContent='1–180 gün ve geçerli tam satış adetleri gir.';return}
            const known=groups.filter(g=>g.sales!=null);
            if(known.length<2){target.textContent='En az iki farklı depo için satış adedi gerekli. Satış yoksa 0 gir.';return}
            proposals=distribution(known,+days);
            target.innerHTML='<p>Hedef, satış hızına göre gereken stok ile raf alt sınırları toplamından büyük olanıdır. Önce stoğu daha erken bitecek depoya aktarım önerilir.</p>'+
              (proposals.map((p,i)=>'<article><b>'+esc(p.bin.site+' / '+p.bin.shelf+' → '+p.dest+(p.shelf?' / '+p.shelf:''))+' · '+p.qty+' adet</b> '+(write?'<button type="button" data-prepare="'+i+'">Transferi hazırla</button>':'')+'</article>').join('')||'<p>Uygun transfer yok.</p>')+
              '<div class="scroll"><table><thead><tr><th>Depo</th><th>Hedef</th><th>Plan sonrası stok</th><th>Kalan açık</th></tr></thead><tbody>'+known.map(g=>{
                const after=proposals.reduce((n,p)=>n+(p.dest===g.site?p.qty:norm(p.bin.site)===norm(g.site)?-p.qty:0),g.qty);
                return '<tr><td>'+esc(g.site)+'</td><td>'+g.target+'</td><td>'+after+'</td><td>'+g.missing+'</td></tr>';
              }).join('')+'</tbody></table></div><small>Satış bilgisi eksik '+(groups.length-known.length)+' depo hariç. Yoldaki ürünler ve transfer süresi hesaba katılmaz. Öneriler stok değiştirmez.</small>';
          }
          el.oninput=e=>{if(e.target!==product)recalc()};recalc();
        }
        product.onchange=()=>{code=product.value;load()};load();
      }
      function draw(msg=''){
        const sites=[...new Set(db.bins.map(b=>b.site))],list=db.bins.filter(b=>(!site||b.site===site)&&norm(desc(b)).includes(norm(filter)));
        const b=list.find(x=>x.id===selected)||list[0];
        selected=b?.id;
        const money=list.reduce((n,x)=>n+x.qty*x.price,0);
        root.innerHTML='<div class="row"><h1>Depo Yönetimi</h1><a href="#kalite">Kalite Kontrol →</a><a href="#atolye">Üretim Atölyesi →</a></div><p>'+(demo?'Örnek kayıtlar · ':'')+'Raf bazında işletme stoğu. Pazaryerine stok gönderilmez.</p><div role="status">'+esc(msg)+'</div>'+
        '<div class="metrics">'+[['Depo / şube',sites.length],['Listelenen stok',list.reduce((n,x)=>n+x.qty,0)],['Minimumda veya altında',list.filter(x=>x.qty<=x.min).length],['Listelenen değer',tl(money)]].map(([l,v])=>'<article><small>'+l+'</small><b>'+v+'</b></article>').join('')+'</div>'+
        '<section data-distribution></section>'+
        '<section><form data-find class="grid"><label>Depo / şube<select name="site"><option value="">Tümü</option>'+sites.map(s=>'<option '+(s===site?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label><label>Ürün, barkod veya QR kod<input name="filter" value="'+esc(filter)+'" placeholder="Kodu yaz veya okut"></label><button>Ara</button><button type="button" data-clear>Tüm stoklar</button></form><small>Klavye gibi çalışan barkod veya QR okuyucu kullanabilirsin.</small>'+
        '<div class="scroll"><table><thead><tr><th>Depo / raf · Kod · Ürün</th><th>Stok</th><th>Alt sınır</th><th>Birim</th><th>Değer</th></tr></thead><tbody>'+list.map(x=>'<tr><td><button data-pick="'+x.id+'" aria-current="'+(b===x)+'">'+esc(desc(x))+'</button></td><td class="'+(x.qty<=x.min?'late':'')+'">'+x.qty+(x.qty<=x.min?' · Kritik':'')+'</td><td>'+x.min+'</td><td>'+tl(x.price)+'</td><td>'+tl(x.qty*x.price)+'</td></tr>').join('')+'</tbody></table></div>'+(list.length?'':'<p>Kayıt yok.</p>')+'</section>'+
        (write&&b?'<section><h2>'+esc(desc(b))+'</h2><form data-move class="grid"><label>Hareket<select name="action"><option>Giriş</option><option>Çıkış</option><option>Sayım</option><option '+(draft?'selected':'')+'>Transfer</option></select></label>'+field('qty','Adet',draft?.qty??'','number')+'<label '+(draft?'':'hidden')+'>Hedef depo<input '+(draft?'':'disabled')+' required maxlength="80" name="dest" value="'+esc(draft?.dest||'')+'"></label><label '+(draft?'':'hidden')+'>Hedef raf<input '+(draft?'':'disabled')+' required maxlength="80" name="shelf" value="'+esc(draft?.shelf||'')+'"></label><button class="primary">Hareketi kaydet</button></form><p>Sayımda fiziksel toplamı gir. Fark hareket geçmişine kaydedilir.</p></section>':'')+
        (write?'<section><h2>Yeni stok kartı</h2><form data-create class="grid">'+field('site','Depo / şube')+field('shelf','Raf')+field('name','Ürün adı')+field('code','Barkod / QR içeriği')+field('qty','Başlangıç stoğu',0,'number')+field('min','Minimum stok',0,'number')+field('price','Birim maliyet (TL)',0,'number')+'<button>Kartı ekle</button></form></section>':'')+
        '<section><h2>Hareket geçmişi · Tüm depolar</h2>'+db.logs.map(l=>'<p>'+esc(l.date)+' · '+esc(l.text)+'</p>').join('')+'</section>';
        allocator();
      }
      root.onclick=e=>{
        const b=e.target.closest('button');if(!b||busy)return;
        if(b.hasAttribute('data-prepare')&&write){
          const p=proposals[Number(b.dataset.prepare)];if(!p)return;
          selected=p.bin.id;site=filter='';draft=p;
          draw('Transfer taslağı hazır. Hedef rafı ve adedi kontrol edip kaydet. Yeni rafın alt sınırı 0 olur.');
          root.querySelector('[data-move]').scrollIntoView({block:'center'});return;
        }
        if(b.dataset.pick||b.hasAttribute('data-clear'))draft=null;
        if(b.dataset.pick){selected=b.dataset.pick;draw()}
        if(b.hasAttribute('data-clear')){filter=site='';draw()}
      };
      root.onchange=e=>{if(e.target.name==='action')for(const k of ['dest','shelf']){
        const t=e.target.form.elements[k];t.disabled=t.parentElement.hidden=e.target.value!=='Transfer';
      }};
      root.onsubmit=async e=>{
        e.preventDefault();if(busy||!valid())return;
        const f=e.target,v=Object.fromEntries([...new FormData(f)].map(([k,x])=>[k,x.trim()]));
        if(f.hasAttribute('data-find')){draft=null;site=v.site;filter=v.filter;return draw()}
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
          if(draft&&v.action==='Transfer'&&n>draft.qty)return fail('Taslak adedini aşamazsın. Farklı bir transfer için rafı yeniden seç.');
          text=desc(b)+' · '+v.action+' '+(delta>=0?'+':'')+delta;
          if(v.action==='Transfer'){
            let target=find(v.dest,v.shelf,b.code);
            if(target===b)return fail('Farklı bir hedef seç.');
            if(!target){target={...b,id:crypto.randomUUID(),site:v.dest,shelf:v.shelf,qty:0,min:draft?0:b.min};next.bins.push(target)}
            target.price=(target.qty*target.price+n*b.price)/(target.qty+n);target.qty+=n;
            text+=' → '+desc(target)+' +'+n;
          }
          b.qty+=delta;
        }
        next.logs.unshift({date:iso(),text});busy=true;root.inert=true;
        try{version=await persist(store,version,orders,next);db=next;draft=null;draw('Kaydedildi. '+text)}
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
        root.innerHTML='<h1>Üretim Atölyesi</h1><a href="#kalite">Kalite Kontrol →</a><p>'+(demo?'Örnek veriler · Bu tarayıcıda saklanır. ':'')+'Reçetede depo seçersen üretim başladığında ilgili raftan stok düşer. Elle girilen stoklar etkilenmez.</p><div role="status">'+esc(msg)+'</div>'+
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
    if(demo)app.V.kalite=()=>{
      const k=crypto.randomUUID();queueMicrotask(()=>{const el=view.querySelector('[data-quality="'+k+'"]');if(el)quality(el,null,app.DS.atelier,app.DS.warehouse||=seed())});
      return '<div class="crm" data-quality="'+k+'"></div>';
    };
    if(demo)app.V.depo=()=>{
      const k=crypto.randomUUID();queueMicrotask(()=>{const el=view.querySelector('[data-warehouse="'+k+'"]');if(el)warehouseView(el,null,app.DS.atelier,app.DS.warehouse||=seed())});
      return '<div class="crm" data-warehouse="'+k+'"></div>';
    };
    if(demo)app.V.atolye=()=>{
      const key=crypto.randomUUID();
      queueMicrotask(()=>{const el=view.querySelector('[data-shop="'+key+'"]');if(el)start(el,null,app.DS.atelier||=[{id:'sample',title:'Ahşap raf · S-104',qty:20,capacity:5,start:iso(),sale:18000,labor:3200,other:800,stage:0,parts:[{name:'Çam levha',per:2,price:150,waste:5,stock:30},{name:'Vida',per:8,price:2,waste:0,stock:200}]}])});
      return '<div class="crm" data-shop="'+key+'"></div>';
    };
    else for(const route of ['depo','atolye','kalite'])app.VIEWS[route]=async()=>{
      if(app.needStore())return;
      const store=app.S.store,el=document.createElement('div');el.className='crm';view.replaceChildren(el);el.textContent='Emirler yükleniyor…';
      const {data,error}=await app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind','production_plan').maybeSingle();
      if(!el.isConnected||app.S.store!==store)return;
      if(error){el.textContent='Emirler alınamadı.';return}
      if(route==='kalite')await quality(el,store,data?.data.orders||[],data?.data.warehouse||empty(),data);
      else if(route==='depo')warehouseView(el,store,data?.data.orders||[],data?.data.warehouse||empty(),data);
      else start(el,store,data?.data.orders||[],data);
    };
  }
  (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
  document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
