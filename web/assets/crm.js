(() => {
  const day = (n = 0) => new Date(Date.now() + 10800000 + n * 86400000).toISOString().slice(0,10);
  const tr = d => d ? d.split('-').reverse().join('.') : '—';
  const money = n => (n / 100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
  const sum = (rows, f) => rows.reduce((s,r)=>s+f(r),0);
  const normalize = x => String(x || '').trim().toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
  const stages = ['Yeni talep','Görüşme','Teklif','Karar','Kazanıldı','Kaybedildi'];
  const sectors = {'Genel':'İhtiyaç','Emlak':'Bütçe, bölge ve oda tercihi','Otomotiv':'Model, yıl ve kilometre','Hizmet':'Hizmet, paket ve tercih','B2B':'Yetkililer ve ödeme vadesi'};
  const sources = {quote:'Teklif',lead:'Talep',order:'Sipariş',ticket:'Servis',receivable:'Tahsilat',dealer:'Bayi',promise:'Söz',appointment:'Randevu',event:'Etkinlik',vehicle:'Araç',property:'Portföy'};
  const escape = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const id = () => crypto.randomUUID();
  function sample() {
    return ['Örnek Atölye','Örnek Mobilya','Örnek Tekstil','Örnek Tasarım','Örnek Market','Örnek Otel'].map((name,i)=>({
      id:id(),name,city:['İstanbul','Bursa','Ankara'][i%3],source:['Referans','Web','Fuar'][i%3],
      owner:i%2?'Ece':'Deniz',tags:i%2?'Bayi':'Kurumsal',sector:'B2B',created:day(-40+i),
      deals:[{id:id(),name:['Numune üretimi','Ürün çekimi','Kumaş tedariki','Vitrin tasarımı','Raf kurulumu','Oda tekstili'][i],amount:[1800000,420000,3500000,2500000,960000,2100000][i],stage:i,day:day(-7+i),reason:i===5?'Teslim süresi':''}],
      history:[{type:'Görüşme',day:day(-9+i),note:'Teslim süresi ve fiyat seçenekleri görüşüldü.'},
        {type:'Görev',day:day(i-1),note:i%2?'Telefonla takip':'Örnekleri paylaş',done:i>3}],
      links:i===0?['sample-quote']:[],enabled:true
    }));
  }
  const css = `.crm{--green:#14532d;min-width:0;color:#183b29;font-family:Figtree,system-ui,sans-serif}.crm *{box-sizing:border-box}
  .crm h1{font-size:28px;letter-spacing:-1px;margin:0}.crm h2{font-size:18px;margin:0 0 14px}.crm h3{font-size:15px;margin:8px 0}
  .crm p,.crm small{color:#53695e;overflow-wrap:anywhere}.crm p{margin:8px 0}.crm section,.crm article{padding:19px;border-radius:16px;background:white;border:1px solid #dfe7de;margin:14px 0}
  .crm .row,.crm .tabs{display:flex;gap:9px;align-items:center;flex-wrap:wrap}.crm .row{justify-content:space-between}
  .crm .tabs{margin:14px 0}.crm button,.crm input,.crm select,.crm textarea{padding:10px 12px;border:1px solid #ccdbd0;border-radius:10px;background:#fff;color:#173c2b;font:inherit;font-size:14px;max-width:100%}
  .crm button{cursor:pointer;font-weight:600}.crm button:hover{background:#eef7ed}.crm button.primary,.crm button[aria-current=true]{background:#14532d;color:white;border-color:#14532d}.crm button.link{color:#14532d;text-align:left;padding:0;border:none;background:none;text-decoration:underline;text-underline-offset:3px}
  .crm label{font-size:13px;display:grid;gap:5px;min-width:0}.crm .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:12px;align-items:end}
  .crm .metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr));gap:10px}.crm .metrics article{margin:0;border-top:3px solid #f6b81a}.crm .metrics b{display:block;font-size:21px;letter-spacing:-.6px}
  .crm .scroll{overflow:auto}.crm table{border-collapse:collapse;width:100%;font-size:14px}.crm td,.crm th{text-align:left;padding:12px 8px;border-bottom:1px solid #e6ebe6;white-space:nowrap}.crm .board{display:flex;overflow:auto;gap:12px;align-items:start}.crm .lane{min-width:228px;flex:1;padding:12px;background:#eef3ed;border-radius:14px}.crm .lane article{margin:12px 0;padding:13px;cursor:grab}.crm .late{color:#9b3817}.crm .call{background:#fff6dc;border-left:4px solid #f6b81a;padding:14px;border-radius:10px;margin:12px 0}.crm summary{cursor:pointer;font-weight:650}.crm details{margin:12px 0}.crm [role=status]{white-space:pre-wrap}.crm pre{white-space:pre-wrap;font:inherit}
  @media print{.crm button:not(.link),.crm .tabs,.crm form,.crm details,.crm .hideprint{display:none!important}.crm .scroll{overflow:visible}.crm td{white-space:normal}.crm article{break-inside:avoid}}`;
  function install(app,demo){
    const {view}=app;
    const style=document.createElement('style');style.textContent=css;document.head.append(style);
    const ref=document.querySelector('.sb-nav a');
    if(ref && !document.querySelector('[data-v="crm"]')){
      const link=ref.cloneNode(true);link.href='#crm';link.dataset.v='crm';
      link.removeAttribute('aria-current');link.querySelectorAll('span:not(:first-of-type),[id]').forEach(el=>el.remove());
      link.querySelector('span').textContent='Calfa CRM';ref.after(link);
    }
    const views=demo?app.V:app.VIEWS;
    const crmLink=document.querySelector('.sb-nav a[data-v="crm"]');
    if(crmLink&&!document.querySelector('.sb-nav a[data-v="sadakat"]')){
      const a=crmLink.cloneNode(true);a.href='#sadakat';a.dataset.v='sadakat';
      a.querySelector('span').textContent='Sadakat Merkezi';crmLink.after(a);
    }
    const btn=(label,action,value='',cls='')=>'<button type="button" class="'+cls+'" data-crm="'+action+'" data-key="'+escape(value)+'">'+escape(label)+'</button>';
    const opts=(values,selected)=>values.map((v,i)=>'<option value="'+i+'" '+(Number(selected)===i?'selected':'')+'>'+escape(v)+'</option>').join('');
    const input=(name,label,value='',attrs='')=>'<label>'+escape(label)+'<input name="'+name+'" maxlength="160" value="'+escape(value)+'" '+attrs+'></label>';
    const form=(kind,fields,label)=>'<form data-form="'+kind+'" class="grid">'+fields+'<button class="primary">'+label+'</button></form>';
    const table=(headers,body)=>body.length?'<div class="scroll"><table><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+body.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>Bu görünümde kayıt yok.</p>';
    const section=(title,body)=>'<section><h2>'+escape(title)+'</h2>'+body+'</section>';
    const metrics=rows=>'<div class="metrics">'+rows.map(([k,v])=>'<article><small>'+escape(k)+'</small><b>'+escape(v)+'</b></article>').join('')+'</div>';
    const nonempty = x=>String(x||'').trim();
    const tabs=['Genel bakış','Müşteriler','Satış süreci','Görevler','Takvim','Teklifler','Tahsilatlar','Analiz','İçe aktar','Akıllı Satış Asistanı'];
    const segments=['Tümü','Potansiyel','Müşteri','Tekrar satış','Takip gecikti','Teklif bekliyor','90 gündür satış yok'];
    // Haftalık ekip planı
    const shiftLink=crmLink?.cloneNode(true);
    if(shiftLink){
      shiftLink.href='#vardiya';shiftLink.dataset.v='vardiya';
      shiftLink.querySelector('span').textContent='Personel ve Vardiya';crmLink.after(shiftLink);
    }
    function roster(root,db,store,version){
      const monday=d=>day(Math.round((Date.parse(d)-Date.parse(day()))/86400000)-(new Date(d).getUTCDay()+6)%7);
      let key=monday(day()),busy=false;
      const write=demo||app.canWrite();
      const dates=()=>Array.from({length:7},(_,i)=>new Date(Date.parse(key)+86400000*i).toISOString().slice(0,10));
      const names=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
      const fresh=()=>({need:Array(7).fill(1),peak:Array(7).fill(1),slots:{},tasks:[],people:structuredClone(db.people)});
      function auto(w){
        const counts={};
        for(let i=0;i<7;i++){
          const available=w.people.filter(p=>w.slots[p.id+'_'+i]!=='İzin').sort((a,b)=>(counts[a.id]||0)-(counts[b.id]||0));
          for(const [j,p] of available.entries()){
            const slot=j<w.need[i]?'Sabah':j<w.need[i]+w.peak[i]?'Akşam':'Boş';
            w.slots[p.id+'_'+i]=slot;
            if(slot!=='Boş')counts[p.id]=(counts[p.id]||0)+1;
          }
        }
      }
      if(demo&&!db.initial){
        db.initial=true;db.people=['Deniz','Ece','Can','Ada'].map((name,i)=>({id:'p'+i,name,job:i%2?'Satış':'Operasyon',rate:150+i*10,limit:40}));
        const w=db.weeks[key]=fresh();w.peak[5]=3;w.slots.p0_5='İzin';auto(w);
        w.tasks.push({person:'p0',text:'Stok sayımı',done:false});
      }
      const valid=()=>root.isConnected&&(demo||app.S.store===store);
      const select=(k,values,v)=>'<select aria-label="'+escape(k)+'" name="'+k+'">'+values.map(x=>'<option '+(x===v?'selected':'')+'>'+escape(x)+'</option>').join('')+'</select>';
      function draw(note=''){
        const w=draft||db.weeks[key]||fresh(),ps=w.people;
        const stats=ps.map(p=>{
          const shifts=dates().map((_,i)=>w.slots[p.id+'_'+i]||'Boş');
          const h=shifts.filter(s=>['Sabah','Akşam'].includes(s)).length*8;
          return {...p,shifts,h,extra:Math.max(0,h-p.limit),cost:Math.round(h*p.rate*100)};
        });
        const gaps=dates().map((_,i)=>['Sabah','Akşam'].map((s,j)=>Math.max(0,(j?w.peak:w.need)[i]-stats.filter(p=>p.shifts[i]===s).length)));
        const controls=(k,a)=>a.map((v,i)=>'<input style="width:65px" aria-label="'+k+i+'" type="number" min="0" max="99" required name="'+k+i+'" value="'+v+'">');
        const rows=[['Sabah ihtiyacı',...controls('need',w.need)],['Akşam ihtiyacı',...controls('peak',w.peak)],...stats.map(p=>[escape(p.name),...p.shifts.map((s,i)=>select(p.id+'_'+i,['Boş','Sabah','Akşam','İzin'],s))]),['Eksik sabah / akşam',...gaps.map(g=>'<b class="'+(g[0]+g[1]?'late':'')+'">'+g.join(' / ')+'</b>')]];
        root.innerHTML='<h1>Personel ve Vardiya</h1><p>'+(demo?'Örnek ekip · Bu tarayıcıda saklanır.':'Mağaza kayıtlarını okuyabilen ekip üyeleri bu planı ve maliyetleri görebilir. Takma ad ve tahmini maliyet kullan.')+'</p>'+
          '<div class="tabs"><button data-week="-1">← Önceki</button><b>'+tr(key)+' – '+tr(dates()[6])+'</b><button data-week="1">Sonraki →</button><button data-print>Yazdır / PDF</button></div><div role="status">'+escape(note)+'</div>'+
          metrics([['Planlanan saat',sum(stats,p=>p.h)],['Hedef üstü saat',sum(stats,p=>p.extra)],['Eksik vardiya',sum(gaps,g=>g[0]+g[1])],['Tahmini maliyet',money(sum(stats,p=>p.cost))]])+
          section('Haftalık plan','<p>Sabah 08.00–16.00 · Akşam 16.00–24.00. Yoğun saatler için kişi ihtiyacını artır. Otomatik dağıtım izinleri korur, diğer seçimleri yeniden düzenler. Kaydetmeden önce kontrol et.</p><form data-plan><fieldset style="border:0;padding:0;min-width:0" '+(write?'':'disabled')+'>'+table(['Ekip',...names],rows)+'<div class="tabs"><button type="button" data-auto>Otomatik dağıt</button><button class="primary">Planı kaydet</button></div></fieldset></form>')+
          section('Haftalık ekip raporu',table(['Çalışan','Rol','Saat','Hedef','Hedef üstü','İzin günü','TL/saat','Maliyet'],stats.map(p=>[escape(p.name),escape(p.job),p.h,p.limit,p.extra,p.shifts.filter(s=>s==='İzin').length,p.rate,money(p.cost)]))+'<p>Planlanan saat × saatlik maliyet. Mesai primi ve izin ödemesi dahil değildir. Bordro hesabı yapılmaz.</p>')+
          section('Görevler · '+w.tasks.filter(t=>t.done).length+'/'+w.tasks.length,table(['Sorumlu','Görev','Durum'],w.tasks.map((t,i)=>[escape(ps.find(p=>p.id===t.person)?.name),escape(t.text),'<button data-toggle="'+i+'" '+(write?'':'disabled')+'>'+(t.done?'Tamamlandı':'Bekliyor')+'</button>']))+
          (write&&ps.length?'<form data-task class="grid"><label>Sorumlu<select name="person">'+ps.map(p=>'<option value="'+p.id+'">'+escape(p.name)+'</option>').join('')+'</select></label>'+input('text','Görev','','required')+'<button>Görev ekle</button></form>':''))+
          (write?section('Personel ekle','<p>Seçili haftaya ve yeni oluşturulacak haftalara eklenir. Kayıtlı diğer haftalar değişmez.</p><form data-person class="grid">'+input('name','Ad veya kod','','required')+input('job','Rol','','required')+input('rate','Saatlik maliyet (TL)','','required type="number" min="0" max="100000" step="0.01"')+input('limit','Haftalık hedef (saat)',40,'required type="number" min="0" max="56"')+'<button>Personel ekle</button></form>'):'');
      }
      let draft=null;
      function read(){
        const w=structuredClone(draft||db.weeks[key]||fresh()),f=root.querySelector('[data-plan]');
        if(!f.reportValidity())return;
        const v=Object.fromEntries(new FormData(f));
        for(let i=0;i<7;i++){
          w.need[i]=+v['need'+i];w.peak[i]=+v['peak'+i];
          for(const p of w.people)w.slots[p.id+'_'+i]=v[p.id+'_'+i];
        }
        return w;
      }
      const status=t=>root.querySelector('[role=status]').textContent=t;
      async function save(w,add){
        if(!valid()||busy||!write)return;
        const next=structuredClone(db);next.weeks[key]=w;if(add)next.people.push(add);
        busy=true;root.inert=true;
        try{
          if(demo){app.DS.roster=next;app.dsave()}
          else{
            const t=app.sb.from('biz_records');
            const q=version?t.update({data:next}).eq('id',store.id).eq('store_id',store.id).eq('kind','shift_plan').eq('updated_at',version):t.insert({id:store.id,store_id:store.id,kind:'shift_plan',title:'Vardiya',data:next});
            const {data,error}=await q.select('updated_at').single();
            if(error)throw Error('Kayıt yapılamadı. Yetkiyi ve güncel planı kontrol et.');
            version=data.updated_at;
          }
          db=next;draft=null;draw('Kaydedildi.');
        }catch(e){status(e.message)}finally{busy=false;root.inert=false}
      }
      root.onchange=e=>{if(e.target.closest('[data-plan]')){draft=read();status('Kaydedilmemiş değişiklikler var. Raporu güncellemek için kaydet.')}};
      root.onclick=e=>{
        const b=e.target.closest('button');if(!b||busy)return;
        if(b.dataset.week){if(draft)return status('Önce planı kaydet.');key=new Date(Date.parse(key)+Number(b.dataset.week)*604800000).toISOString().slice(0,10);return draw()}
        if(b.hasAttribute('data-print'))return draft?status('Önce planı kaydet.'):window.print();
        if(!write)return;
        if(b.hasAttribute('data-auto')){
          const w=read();if(!w)return;auto(w);draft=w;
          draw('Otomatik taslak · Henüz kaydedilmedi.');
        }
        if(b.dataset.toggle!=null){if(draft)return status('Önce planı kaydet.');const w=read();if(w){const t=w.tasks[+b.dataset.toggle];t.done=!t.done;save(w)}}
      };
      root.onsubmit=e=>{
        e.preventDefault();if(!write||busy)return;
        if(draft&&!e.target.hasAttribute('data-plan'))return status('Önce planı kaydet.');
        const w=read();if(!w)return;
        const v=Object.fromEntries(new FormData(e.target));
        if(e.target.hasAttribute('data-person')){
          if(!v.name.trim()||!v.job.trim()||db.people.some(p=>normalize(p.name)===normalize(v.name)))return status('Benzersiz bir ad ve rol gir.');
          const p={id:id(),name:v.name.trim(),job:v.job.trim(),rate:+v.rate,limit:+v.limit};
          w.people.push(p);return save(w,p);
        }
        if(e.target.hasAttribute('data-task')){
          if(!v.text.trim())return status('Görev gir.');
          w.tasks.push({...v,done:false});
        }
        save(w);
      };
      draw();
    }
    const emptyTeam=()=>({people:[],weeks:{}});
    views.vardiya=demo?()=>{
      const token=id();queueMicrotask(()=>{const el=view.querySelector('[data-team="'+token+'"]');if(el)roster(el,app.DS.roster||=emptyTeam())});
      return '<div class="crm" data-team="'+token+'"></div>';
    }:async()=>{
      if(app.needStore())return;
      const store=app.S.store,el=document.createElement('div');el.className='crm';el.textContent='Plan yükleniyor…';view.replaceChildren(el);
      const {data,error}=await app.sb.from('biz_records').select('data,updated_at').eq('store_id',store.id).eq('kind','shift_plan').eq('id',store.id).maybeSingle();
      if(!el.isConnected||app.S.store!==store)return;
      if(error){el.textContent='Plan alınamadı.';return}
      roster(el,data?.data||emptyTeam(),store,data?.updated_at);
    };
    function start(host,store,records,related,loyalty=false){
      let tab=0, selected='', filter='', segment=0, pending=[], busy=false;
      const write=demo || app.canWrite();
      const current=()=>host.isConnected && (demo || store===app.S.store);
      const won=r=>r.deals.filter(d=>d.stage===4);
      let mode=0,query='',cycle=60,vip=10000,active='',margin='',years=1;
      const addDays=(date,n)=>new Date(Date.parse(date)+n*86400000).toISOString().slice(0,10);
      function analyze(r){
        const sales=won(r).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d.day)&&d.day<=day()).sort((a,b)=>a.day.localeCompare(b.day));
        const dates=[...new Set(sales.map(d=>d.day))],last=dates.at(-1);
        const revenue=sum(sales,d=>d.amount),age=last?(Date.parse(day())-Date.parse(last))/86400000:null;
        const gaps=dates.slice(1).map((date,i)=>(Date.parse(date)-Date.parse(dates[i]))/86400000).sort((a,b)=>a-b);
        const interval=gaps.length>=2?Math.round((gaps[Math.floor(gaps.length/2)]+gaps[Math.floor((gaps.length-1)/2)])/2):null;
        const target=interval||cycle;
        const risk=!last?'Satış yok':age>=target*2?'Yüksek risk':age>=target?'Takip zamanı':'Güncel';
        const value=dates.length>=2&&revenue>=vip*100;
        const action=!last?'İlk ihtiyacı sor':risk==='Yüksek risk'?'Geri bildirim iste':risk==='Takip zamanı'?'Yenileme ihtiyacını sor':value?'Öncelikli hizmet öner':'Satış sonrası memnuniyeti sor';
        const topic=sales.at(-1)?.name||'ihtiyacınız';
        const msg='Merhaba '+r.name+', '+(!last?'size hangi konuda yardımcı olabiliriz?':risk==='Yüksek risk'?topic+' ile ilgili deneyiminizi paylaşmak ister misiniz? Bir sorun yaşadıysanız çözmek isteriz.':risk==='Takip zamanı'?topic+' için yeniden teklif hazırlamamızı ister misiniz?':value?topic+' için bir sonraki teslimatınızı öncelikli planlamamızı ister misiniz?':topic+' beklentilerinizi karşıladı mı?');
        return {r,sales,dates,last,revenue,age,interval,risk,value,action,msg};
      }
      const filters=['Tümü','Yüksek risk','Takip zamanı','VIP','Tekrar alan','Satış yok'];
      let group=-1;
      const groups=[
        ['Potansiyel','İlk ihtiyacı öğrenmek için ürün rehberi sun.','İlk alışverişiniz için hangi özellikleri arıyorsunuz? Size uygun seçenekleri paylaşabiliriz.'],
        ['Yeniden kazanılacak','Önce son deneyimi sor, sorun varsa çözüm öner.','Son alışverişiniz nasıl geçti? Geliştirmemizi istediğiniz bir konu var mı?'],
        ['Yenileme zamanı','Önceki ürüne göre tekrar sipariş hatırlatması hazırla.','Önceki siparişinizi yenileme zamanı geldi mi? İsterseniz güncel seçenekleri paylaşabiliriz.'],
        ['Sadık VIP','Yeni koleksiyonu önce bu gruba tanıt.','Yeni ürünlerimizi ilk inceleyenlerden olmak ister misiniz?'],
        ['Düzenli','Sık alınan ürüne uygun tamamlayıcı paket öner.','Son alışverişinizi tamamlayabilecek ürünleri birlikte incelemek ister misiniz?'],
        ['Yüksek tutarlı ilk alım','Kişisel kurulum veya kullanım desteği sun.','Yeni ürününüzle ilgili kullanım desteğine ihtiyacınız var mı?'],
        ['Yeni müşteri','İkinci alışverişten önce memnuniyeti ölç.','İlk siparişiniz beklentilerinizi karşıladı mı? Görüşünüzü duymak isteriz.']
      ];
      const classify=y=>!y.last?0:y.risk==='Yüksek risk'?1:y.risk==='Takip zamanı'?2:y.value?3:y.dates.length>1?4:y.revenue>=vip*100?5:6;
      function report(all){
        const total=sum(all,y=>y.revenue);
        return '<section><h2>Müşteri segmentasyonu</h2><p>Son alışveriş, farklı satış günleri ve toplam satış tutarı (RFM). Her aktif CRM kaydı tek grupta sayılır. Grup toplamları arama filtresinden bağımsızdır.</p>'+
        '<details><summary style="cursor:pointer">Gruplar nasıl belirleniyor?</summary><p>Satışı olmayanlar potansiyeldir. İki alışveriş aralığı geçtiyse yeniden kazanma, bir aralık geçtiyse yenileme önceliklidir. Diğer müşteriler farklı satış günü sayısı ve VIP tutarına göre ayrılır. Eşikleri aşağıdan değiştirebilirsin.</p></details>'+
        '<div class="grid">'+groups.map(([name,tip],i)=>{
          const members=all.filter(y=>classify(y)===i),amount=sum(members,y=>y.revenue);
          if(!members.length&&group!==i)return '';
          return '<article><button data-group="'+i+'" aria-current="'+(group===i)+'">'+name+' · '+members.length+'</button><p>'+money(amount)+' · '+(total?'%'+(amount*100/total).toLocaleString('tr-TR',{maximumFractionDigits:1})+' satış payı':'Satış yok')+'</p><progress style="width:100%;accent-color:#197348" max="'+(total||1)+'" value="'+amount+'"></progress><p>'+tip+'</p></article>';
        }).join('')+'</div>'+(group<0?'<p>Kampanya taslağı ve müşteri listesi için bir grup seç.</p>':'<h3>'+groups[group][0]+' · Kampanya taslağı</h3><textarea aria-label="Kampanya taslağı" rows="3" data-campaign>'+groups[group][2]+'</textarea><div class="row"><button data-clip>Metni kopyala</button><button data-group="-1">Tüm gruplar</button></div><small>Otomatik gönderim yapılmaz. İletişim izinlerini kontrol et.</small>')+'</section>';
      }
      const reasons=['Bilinmiyor','Fiyat','Teslimat','Ürün kalitesi','Hizmet','Stok yok','İhtiyaç sona erdi','Rakibe geçti','Diğer'];
      const actions=['Geri bildirim görüşmesi','Sorun çözümü','Yenileme hatırlatması','Özel teklif'];
      function outcomes(all,today){
        return all.flatMap(x=>x.r.history.filter(h=>h.winback).map(h=>{
          const end=addDays(h.day,30);
          const sales=x.sales.filter(d=>d.day>h.day&&d.day<=end);
          return {x,h,end,closed:end<today,returned:sales.length>0,revenue:sum(sales,d=>d.amount)};
        })).sort((a,b)=>b.h.day.localeCompare(a.h.day));
      }
      function losses(all,high){
        const events=outcomes(all,day()),closed=events.filter(e=>e.closed);
        const rate=xs=>xs.length?(100*xs.filter(e=>e.returned).length/xs.length).toLocaleString('tr-TR',{maximumFractionDigits:1})+'%':'—';
        const counts=reasons.map(r=>[r,events.filter(e=>e.h.reason===r).length]).filter(a=>a[1]).sort((a,b)=>b[1]-a[1]);
        return section('Müşteri kaybı analizi',
          '<p>Yüksek risk, beklenen iki alım aralığının geçtiğini gösterir. Kesin kayıp anlamına gelmez. Aşağıdaki özet tüm aktif CRM kayıtlarını kapsar.</p>'+
          metrics([['Yüksek risk',high.length],['Risk grubunun geçmiş satışları',money(sum(high,x=>x.revenue))],['İzlemede',events.length-closed.length],['30 günlük dönüş',rate(closed)]])+
          '<button data-risk>Riskli müşterileri göster</button><p>Müşteriyi seçip ayrıntılardan gerçekleşen görüşmeyi kaydet. Calfa mesaj göndermez.</p>'+
          (events.length?'<h3>Görüşmelerde bildirilen nedenler</h3><p>'+counts.map(([r,n])=>r+' · '+n).join(' &nbsp; / &nbsp; ')+'</p><h3>Geri kazanım sonuçları</h3>'+
          '<p>Görüşmeden sonraki 30 takvim gününde en az bir kazanılmış satış dönüş sayılır. Oran ve satış toplamına yalnızca süresi dolan görüşmeler girer. Bu satışlar tek başına kampanya etkisini kanıtlamaz.</p>'+
          table(['Yöntem','Tamamlanan','Dönüş','Oran','30 günlük satış'],actions.flatMap(a=>{
            const xs=closed.filter(e=>e.h.method===a);
            return xs.length?[[a,xs.length,xs.filter(e=>e.returned).length,rate(xs),money(sum(xs,e=>e.revenue))]]:[];
          }))+'<h3>Son 10 görüşme</h3>'+table(['Müşteri','Görüşme','Neden','Yöntem','Son gün','Durum'],events.slice(0,10).map(e=>[escape(e.x.r.name),tr(e.h.day),escape(e.h.reason),escape(e.h.method),tr(e.end),e.returned?'Tekrar aldı':e.closed?'Dönüş yok':'İzlemede'])):''));
      }
      function recovery(x){
        const options=xs=>xs.map(s=>'<option>'+s+'</option>').join('');
        const recent=outcomes([x],day())[0];
        return '<h3>Geri kazanım görüşmesi</h3>'+
          (recent?'<p>Son görüşme · '+tr(recent.h.day)+' · '+escape(recent.h.reason)+' · '+escape(recent.h.method)+' · İzleme sonu '+tr(recent.end)+'</p>':'')+
          (write?'<form class="grid" data-winback>'+input('contact','Görüşme tarihi',day(),'type="date" required min="'+x.dates[0]+'" max="'+day()+'"')+
          '<label>Müşterinin bildirdiği neden<select name="reason">'+options(reasons)+'</select></label><label>Uygulanan yöntem<select name="method">'+options(actions)+'</select></label>'+
          '<button class="primary">Görüşmeyi CRM’e kaydet</button><p role="alert"></p></form>':'');
      }
      function loyaltyView(note){
        const all=records.filter(r=>r.enabled!==false).map(analyze).sort((a,b)=>['Yüksek risk','Takip zamanı','Güncel','Satış yok'].indexOf(a.risk)-['Yüksek risk','Takip zamanı','Güncel','Satış yok'].indexOf(b.risk)||b.revenue-a.revenue);
        const rows=all.filter(x=>(group<0||classify(x)===group)&&[true,x.risk===filters[1],x.risk===filters[2],x.value,x.dates.length>1,!x.last][mode]&&normalize(x.r.name).includes(normalize(query)));
        const buyers=all.filter(x=>x.last),repeat=buyers.filter(x=>x.dates.length>1),high=buyers.filter(x=>x.risk===filters[1]);
        const x=rows.find(x=>x.r.id===active)||rows[0];
        active=x?.r.id||'';
        const field=(k,t,v,min,max,step=1)=>input(k,t,v,'required type="number" min="'+min+'" max="'+max+'" step="'+step+'"');
        let detail='';
        if(x){
          const {r,last,revenue,interval,sales,dates}=x;
          const known=sales.length>0&&sales.every(d=>Number.isSafeInteger(d.directCost)&&d.directCost>=0);
          const profit=known?revenue-sum(sales,d=>d.directCost):null;
          const future=interval?Math.round(revenue/dates.length*365*years/interval):null;
          const estimate=future!==null&&margin!==''?Math.round(future*Number(margin)/100):null;
          const pending=r.history.some(h=>h.type==='Görev'&&!h.done&&h.loyalty);
          const campaign=!last?'İlk alışveriş için ihtiyaç görüşmesi öner.':x.risk==='Yüksek risk'?'Önce ayrılma nedenini öğren. Sorun çözüldüğünde son alışverişine uygun bir dönüş teklifi hazırla.':x.risk==='Takip zamanı'?'Son alımındaki ürün için yenileme paketi hazırla.':x.value?'VIP müşteriye öncelikli teslimat veya erken erişim öner.':'Memnuniyetini öğrendikten sonra tamamlayıcı ürün öner.';
          detail=section(r.name+' · '+x.risk+(x.value?' · VIP':''),
            metrics([['Geçmiş satış tutarı',money(revenue)],['Brüt kâr',known?money(profit):'—'],['Sonraki alım tahmini',interval?tr(addDays(last,interval)):'Yetersiz veri'],['Satış yapılan gün',dates.length]])+
            '<p>'+(last?'Son satış '+tr(last)+' · '+x.age+' gün önce. ':'')+(interval?'Tipik alım aralığı '+interval+' gün.':'Tahmin için en az üç ayrı satış günü gerekir.')+'</p>'+
            '<div class="call"><b>'+x.action+'</b><p>'+campaign+'</p><p>'+escape(x.msg)+'</p><small>Mesaj taslağı · İletişim iznini kontrol et. Otomatik gönderim yapılmaz.</small></div>'+
            '<div class="row"><button data-copy>Mesajı kopyala</button>'+(pending?'<span>CRM’de açık takip görevi var</span>':write?'<button class="primary" data-task>Bugün için CRM görevi ekle</button>':'')+'</div>'+
            (last?recovery(x)+'<h3>Satış maliyetleri</h3><p>Her satışın doğrudan maliyetini TL olarak gir. Boş alanlar varsa brüt kâr hesaplanmaz.</p><form data-cost>'+
            table(['Satış','Tarih','Tutar','Maliyet (TL)'],sales.map((d,i)=>[escape(d.name),tr(d.day),money(d.amount),input('c'+i,'',d.directCost==null?'':d.directCost/100,'aria-label="Maliyet '+(i+1)+'" type="number" min="0" max="1000000000" step="0.01" '+(write?'':'disabled'))]))+
            (write?'<button>Maliyetleri CRM’e kaydet</button>':'')+'</form>':'')+
            '<h3>Müşteri yaşam boyu değeri (LTV) senaryosu</h3><p>Ortalama satış günü tutarı × yıllık tahmini alım sayısı × varsayılan kalan süre × brüt marj. Mevcut alışkanlıkların sürdüğü varsayılır. Tahsilat, kayıp olasılığı ve sabit giderler dahil değildir.</p>'+
            (interval?'<form class="grid" data-ltv>'+field('years','Kalan süre (yıl)',years,1,10)+field('margin','Varsayılan brüt marj (%)',margin,0,100,0.1)+'<button>Senaryoyu hesapla</button></form>'+(estimate===null?'':'<p><b>Gelecek '+years+' yıl için tahmini brüt katkı '+money(estimate)+'</b></p>'):'<small>Satış geçmişi tahmin için yetersiz.</small>'));
        }
        host.innerHTML='<div class="row"><h1>Müşteri Sadakat Merkezi</h1><a href="#crm">Calfa CRM →</a></div>'+
          '<p>'+(demo?'Demo · ':'')+'Kazanılan CRM fırsatları satış sayılır. Tahsilat ve iadeler ayrıca doğrulanmalıdır.</p>'+
          report(all)+losses(all,high)+metrics([['Alışveriş yapan',buyers.length],['Tekrar alan',repeat.length],['VIP',buyers.filter(x=>x.value).length],['Yüksek risk',high.length]])+
          '<section><form class="grid" data-filters>'+input('search','Müşteri ara',query)+field('cycle','Varsayılan aralık (gün)',cycle,1,3650)+field('vip','VIP satış eşiği (TL)',vip,1,1000000000)+'<button>Uygula</button></form>'+
          '<p>Üç ayrı satış gününden itibaren alımlar arasındaki günlerin medyanı kullanılır. Daha kısa geçmişte varsayılan aralık geçerlidir. Bir aralık dolunca takip, iki aralık dolunca yüksek risk işaretlenir. VIP için iki ayrı satış günü ve tutar eşiği gerekir.</p>'+
          '<div class="tabs">'+filters.map((l,i)=>'<button data-filter="'+i+'" aria-current="'+(i===mode)+'">'+l+'</button>').join('')+'</div>'+
          table(['Müşteri','Durum','Son satış','Satış günü','Satış tutarı','Önerilen takip'],rows.map(y=>['<button class="link" data-person="'+escape(y.r.id)+'">'+escape(y.r.name)+'</button>',y.risk+(y.value?' · VIP':''),tr(y.last),String(y.dates.length),money(y.revenue),y.action]))+
          (demo&&!records.some(r=>r.loyaltyExample)?'<button data-examples>Üç örnek müşteriyi demo CRM’e ekle</button>':'')+'</section><div role="status">'+escape(note)+'</div><div data-detail>'+detail+'</div>';
        host.onclick=async e=>{
          const b=e.target.closest('button');if(!b||busy||!current())return;
          if(b.hasAttribute('data-risk')){
            group=-1;mode=1;query=active='';draw();
            host.querySelector('[data-person]')?.closest('section')?.scrollIntoView({block:'start'});
            return;
          }
          if(b.hasAttribute('data-group')){group=+b.dataset.group;mode=0;active=query='';draw();host.querySelector('[data-campaign]')?.scrollIntoView({block:'center'});return}
          if(b.hasAttribute('data-clip')){const field=host.querySelector('[data-campaign]');try{await navigator.clipboard.writeText(field.value);b.textContent='Kopyalandı'}catch{field.select()}return}
          if(b.hasAttribute('data-filter')){group=-1;mode=+b.dataset.filter;active='';return draw()}
          if(b.dataset.person){active=b.dataset.person;draw();host.querySelector('[data-detail]').scrollIntoView({block:'start'});return}
          if(demo&&b.hasAttribute('data-examples')){
            mode=0;query='';
            return save(sample().slice(0,3).map((r,i)=>({...r,loyaltyExample:true,name:['Kuzey Tasarım','Ada Ofis','Çınar Ev'][i],created:day(-220),links:[],history:[],deals:[0,1,2].map(j=>({id:id(),day:day(-[83,32,5][i]-30*(2-j)),amount:[560000,250000,840000][i],directCost:[330000,170000,590000][i],stage:4,name:['Kutu seti','Kırtasiye paketi','Nevresim seti'][i]}))})));
          }
          if(!x)return;
          if(b.hasAttribute('data-task'))return save([{...x.r,history:[...x.r.history,{type:'Görev',loyalty:true,day:day(),done:false,note:x.action}]}]);
          if(b.hasAttribute('data-copy'))try{await navigator.clipboard.writeText(x.msg);notify('Mesaj kopyalandı.')}catch{notify('Taslağı seçip kopyalayabilirsin.')}
        };
        host.onsubmit=e=>{
          e.preventDefault();if(busy||!current())return;
          const f=e.target,v=Object.fromEntries(new FormData(f));
          if(f.hasAttribute('data-winback')&&write&&x?.last){
            const error=t=>f.querySelector('[role=alert]').textContent=t;
            if(!v.contact||v.contact>day()||v.contact<x.dates[0]||!reasons.includes(v.reason)||!actions.includes(v.method))return error('Tarih, neden ve yöntemi kontrol et.');
            if(x.r.history.some(h=>h.winback&&Math.abs(Date.parse(h.day)-Date.parse(v.contact))<=30*86400000))return error('Bu müşteri için başka bir görüşmenin 30 günlük izleme süresiyle çakışıyor.');
            const h={type:'Görüşme',winback:true,day:v.contact,reason:v.reason,method:v.method,note:'Geri kazanım · '+v.reason+' · '+v.method};
            return save([{...x.r,history:[...x.r.history,h]}]);
          }
          if(f.hasAttribute('data-filters')){query=v.search;cycle=+v.cycle;vip=+v.vip;return draw()}
          if(f.hasAttribute('data-ltv')){margin=v.margin;years=+v.years;return draw()}
          if(x&&f.hasAttribute('data-cost')&&write){
            const costs=new Map(x.sales.map((d,i)=>[d,v['c'+i]===''?null:Math.round(Number(v['c'+i])*100)]));
            return save([{...x.r,deals:x.r.deals.map(d=>costs.has(d)?{...d,directCost:costs.get(d)}:d)}]);
          }
        };
      }
      if(loyalty){draw();return}
      const open=r=>r.deals.filter(d=>d.stage<4);
      const tasks=r=>r.history.filter(h=>['Görev','Randevu'].includes(h.type)&&!h.done);
      const late=r=>tasks(r).some(t=>t.day<day());
      const amount=d=>d.amount;
      const total=r=>sum(won(r),amount);
      const nameLink=r=>btn(r.name,'profile',r.id,'link');
      const find=()=>records.find(r=>r.id===selected);
      const links=r=>related.filter(x=>r.links.includes(x.id));
      const balance=x=>x.kind==='receivable'?x.data.total-sum(x.data.events||[],e=>e.amount):Math.round((x.amount||0)*100);
      const match=(a,b)=> (nonempty(a.email)&&normalize(a.email)===normalize(b.email)) ||
        (a.phone?.replace(/\D/g,'').length>=7 && a.phone.replace(/\D/g,'').slice(-10)===(b.phone||'').replace(/\D/g,'').slice(-10));
      const suggest=r=>{
        const overdue=tasks(r).find(t=>t.day<day());
        if(overdue)return 'Geciken işi tamamla · '+overdue.note;
        if(links(r).some(x=>x.kind==='receivable'&&balance(x)>0))return 'Açık alacağın vadesini kontrol et.';
        if(open(r).some(d=>d.stage===2))return 'Teklife dönüş alıp almadığını kontrol et.';
        return tasks(r)[0]?.note || (open(r).length?'Bir görüşme planla.':'Yeni ihtiyaçları görüş.');
      };
      function clientForm(r={}){
        const sector=Object.keys(sectors).indexOf(r.sector);
        return form('client',input('name','Ad soyad / şirket',r.name,'required')+input('phone','Telefon',r.phone,'type="tel"')+input('email','E-posta',r.email,'type="email"')+input('city','Şehir',r.city)+input('source','Kaynak',r.source)+input('owner','Sorumlu',r.owner)+input('tags','Etiketler',r.tags)+
          '<label>İşletme türü<select name="sector">'+opts(Object.keys(sectors),Math.max(0,sector))+'</select></label>'+
          input('detail',sectors[r.sector]||'İhtiyaç',r.detail)+input('custom','Özel alan ve değer',r.custom)+input('permission','İletişim izni ve kaynağı',r.permission),'Kaydet');
      }
      function customerList(){
        const list=records.filter(r=>[true,!won(r).length,won(r).length>0,won(r).length>1,late(r),open(r).some(d=>d.stage===2),won(r).length&&!won(r).some(d=>d.day>=day(-90))][segment] &&
          normalize([r.name,r.phone,r.email,r.tags,r.city,r.owner,r.source].join(' ')).includes(normalize(filter)));
        return section('Müşteriler · '+list.length,form('search',input('filter','İsim, telefon, etiket veya sorumlu',filter)+'<label>Segment<select name="segment">'+opts(segments,segment)+'</select></label>','Filtrele')+
          table(['İsim','Sorumlu','Kaynak','Etiket','Açık fırsat','Kazanılan satış'],list.map(r=>[nameLink(r),escape(r.owner),escape(r.source),escape(r.tags),money(sum(open(r),amount)),money(total(r))]))+
          btn('CSV indir','export'))+(write?section('Yeni müşteri',clientForm()):'');
      }
      function timeline(r){
        return [...r.history,...r.deals.map(d=>({type:stages[d.stage],day:d.day,note:d.name+' · '+money(d.amount)})),...links(r).map(x=>({day:x.created_at.slice(0,10),type:sources[x.kind],note:x.title}))].sort((a,b)=>b.day.localeCompare(a.day));
      }
      function relatedTable(items){
        return table(['Kayıt','Tür','Durum','Tutar / kalan','Müşteri'],items.map(x=>[escape(x.title),sources[x.kind],escape(x.status),x.amount!=null||x.kind==='receivable'?money(balance(x)):'—',records.filter(r=>r.links.includes(x.id)).map(nameLink).join(' ')||'Eşleşmedi']));
      }
      const refs=r=>Array.isArray(r.orderRefs)?r.orderRefs:[];
      const exampleOrder='DM-360-01';
      async function orderData(numbers){
        if(demo)return {
          lines:numbers.includes(exampleOrder)?[{order_number:exampleOrder,product_name:'Pamuklu havlu seti',qty:2,revenue:1200,status:'Delivered',order_date:day(-12)}]:[],
          claims:numbers.includes(exampleOrder)?[{order_number:exampleOrder,product_name:'Pamuklu havlu seti',reason:'Renk farklı',status:'Accepted',claim_date:day(-8)}]:[]
        };
        async function read(table,fields,key){
          const rows=[];
          for(let i=0;i<numbers.length;i+=30){
            for(let offset=0;current();offset+=500){
              const {data,error}=await app.sb.from(table).select(fields).eq('store_id',store.id).in('order_number',numbers.slice(i,i+30)).order(key).range(offset,offset+499);
              if(error)throw error;
              rows.push(...data);if(data.length<500)break;
            }
          }
          return rows;
        }
        const [lines,claims]=await Promise.all([
          read('order_lines','order_number,product_name,qty,revenue,status,order_date','line_key'),
          read('claims','order_number,product_name,reason,status,claim_date','item_id')
        ]);
        return {lines,claims};
      }
      const orderStatus=s=>escape(({Delivered:'Teslim edildi',Created:'Yeni',Shipped:'Kargoda',Cancelled:'İptal',Returned:'İade',Accepted:'Kabul edildi',Rejected:'Reddedildi',InAnalysis:'İnceleniyor'})[s]||s||'—');
      async function showOrders(r,node){
        try{
          const {lines,claims}=await orderData(refs(r));
          if(!node.isConnected||!current()||(!r.isPreview&&find()!==r))return;
          const dateOf=x=>String(x||'').slice(0,10);
          const found=new Set(lines.map(l=>String(l.order_number)));
          const missing=refs(r).filter(n=>!found.has(n));
          node.innerHTML=(missing.length?'<p>Verisi bulunamayan siparişler · '+missing.map(escape).join(', ')+'</p>':'')+
            table(['Sipariş','Tarih','Ürün','Adet','Satır tutarı','Durum'],lines.sort((a,b)=>dateOf(b.order_date).localeCompare(dateOf(a.order_date))).map(l=>[escape(l.order_number),escape(tr(dateOf(l.order_date))),escape(l.product_name),escape(l.qty),l.revenue==null?'—':money(Math.round(100*l.revenue)),orderStatus(l.status)]))+
            '<h3>İade talepleri · '+claims.length+' satır</h3>'+table(['Sipariş','Tarih','Ürün','Neden','Durum'],claims.map(c=>[escape(c.order_number),escape(tr(dateOf(c.claim_date))),escape(c.product_name),escape(c.reason),orderStatus(c.status)]));
        }catch{if(node.isConnected)node.textContent='Sipariş ve iade kayıtları okunamadı. Mağaza bağlantısını kontrol et.'}
      }
      function overview360(r,preview=false){
        const x=analyze(r),linked=preview?[{kind:'receivable',title:'Havlu seti',data:{total:120000,due:day(-2),events:[{amount:80000,day:day(-10)}]}}]:links(r),bills=linked.filter(t=>t.kind==='receivable');
        const payments=bills.flatMap(t=>(t.data.events||[]).map(e=>({...e,title:t.title}))).sort((a,b)=>b.day.localeCompare(a.day));
        const priced=x.sales.filter(d=>Number.isSafeInteger(d.directCost)&&d.directCost>=0);
        const complete=priced.length&&priced.length===x.sales.length;
        const gross=complete?x.revenue-sum(priced,d=>d.directCost):null;
        const interaction=r.history.filter(h=>h.type==='Görüşme'&&h.day<=day()).sort((a,b)=>b.day.localeCompare(a.day))[0];
        return section('Müşteri 360°',
          metrics([['Ortalama CRM satışı',x.sales.length?money(x.revenue/x.sales.length):'—'],['Brüt kâr',complete?money(gross):'—'],['Tahsil edilen',bills.length?money(sum(payments,e=>e.amount)):'—'],['Gecikmiş alacak',bills.length?money(sum(bills.filter(t=>t.data.due&&t.data.due<day()),t=>Math.max(0,balance(t)))):'—']])+
          '<div class="call"><b>'+escape(x.risk)+' · '+escape(x.action)+'</b><p>Son satış '+tr(x.last)+' · '+x.dates.length+' ayrı satış günü · Tipik aralık '+(x.interval?x.interval+' gün':'En az üç satış günü gerekir')+'</p><p>Son görüşme · '+(interaction?escape(tr(interaction.day))+' · '+escape(interaction.note):'Kayıt yok')+'</p></div>'+
          '<p>Brüt kâr yalnızca kazanılmış CRM satışları ve doğrudan maliyetlerden hesaplanır. Siparişler, iadeler ve tahsilatlar ayrıca gösterilir. Maliyeti girilmiş satış '+priced.length+' / '+x.sales.length+'. <a href="#sadakat">Sadakat Merkezi →</a></p>'+
          '<h3>Tahsilat geçmişi</h3>'+table(['Tarih','Bağlı alacak','Tahsilat'],payments.map(e=>[escape(tr(e.day)),escape(e.title),money(e.amount)]))+
          '<h3>Pazaryeri siparişleri ve iadeler</h3>'+
          (refs(r).length?'<div data-orders360>Bağlı kayıtlar yükleniyor…</div>':'<p>Bağlı pazaryeri siparişi yok.</p>')+
          (write&&!preview?form('order360',input('reference','Sipariş numarası','','required')+'<small>Bu müşteriye ait olduğunu doğruladığın numarayı gir. '+(demo?'Örnek numara DM-360-01.':'Yalnızca seçili mağazanın kayıtları aranır.')+'</small>','Siparişi bağla')+
          refs(r).map(n=>btn('Bağı kaldır · '+n,'detach360',n)).join(' '):''));
      }
      const example360=demo?{isPreview:true,id:'preview',name:'Örnek Ev Tekstili',orderRefs:[exampleOrder],links:[],history:[{type:'Görüşme',day:day(-4),note:'Yeni sezon renkleri hakkında bilgi istedi.'}],deals:[72,42,12].map(days=>({stage:4,day:day(-days),amount:120000,directCost:70000}))}:null;
      let showingExample=false;
      function profile(r){
        const candidates=related.filter(x=>!records.some(c=>c.links.includes(x.id)));
        const history=timeline(r);
        return '<div class="row">'+btn('← Müşteriler','tab','1')+btn('Yazdır / PDF','print')+'</div>'+
          section(r.name,'<p>'+[r.sector,r.city,r.owner,r.source,r.tags,r.phone,r.email].filter(Boolean).map(escape).join(' · ')+'</p><p>'+[r.detail,r.custom,r.permission].filter(Boolean).map(escape).join(' · ')+'</p>'+
          metrics([['Satış',won(r).length],['Kazanılan',money(total(r))],['Açık fırsat',money(sum(open(r),amount))],['Kalan alacak',money(sum(links(r).filter(x=>x.kind==='receivable'),balance))]])+
          (write?'<details><summary>Bilgileri düzenle</summary>'+clientForm(r)+'</details>':''))+
          overview360(r)+
          section('Görüşme hazırlığı','<div class="call">'+escape(suggest(r))+'</div>'+btn('Müşteri özeti','summary')+' '+btn('Mesaj taslağı','message')+' '+btn(demo?'Örnek asistan önerisi':'Yapay zekâyla öneri al','ai')+'<pre data-assistant></pre>')+
          section('Satış fırsatları',dealTable(r)+(write?form('deal',input('name','Fırsat adı','','required')+input('amount','Tutar (TL)','','type="number" required min="0.01" max="999999999" step="0.01"')+'<label>Aşama<select name="stage">'+opts(stages.slice(0,5),0)+'</select></label>','Fırsat ekle') :''))+
          section('İletişim ve görevler',(write?form('history','<label>Tür<select name="type">'+opts(['Görüşme','Görev','Randevu','Not','Şikâyet'],0)+'</select></label>'+input('day','Tarih',day(),'type="date" required')+input('note','Açıklama','','required'),'Ekle'):'')+
            table(['Tarih','Tür','Açıklama','Durum'],history.map(h=>[tr(h.day),escape(h.type),escape(h.note),h.done?'Tamamlandı':write&&tasks(r).includes(h)?btn('Tamamla','done',r.id+'/'+r.history.indexOf(h)):''])))+
          section('Bağlantılı Calfa kayıtları',relatedTable(links(r))+(write&&candidates.length?form('link','<label>Kayıt seç<select name="link">'+candidates.map(x=>'<option value="'+escape(x.id)+'">'+sources[x.kind]+' · '+escape(x.title)+' · '+tr(x.created_at.slice(0,10))+'</option>').join('')+'</select></label>','Profile bağla'):'')+
          (write?links(r).map(x=>btn('Bağı kaldır · '+x.title,'unlink',x.id)).join(' '):''));
      }
      function stageSelect(r,d){
        return write?'<select aria-label="Aşama" data-stage="'+r.id+'/'+d.id+'">'+opts(stages,d.stage)+'</select>':stages[d.stage];
      }
      function dealTable(r){
        return table(['Fırsat','Tutar','Aşama','Kayıp nedeni'],r.deals.map(d=>[escape(d.name),money(d.amount),stageSelect(r,d),escape(d.reason)]));
      }
      function board(){
        return '<div class="board">'+stages.map((stage,i)=>{
          const list=records.flatMap(r=>r.deals.filter(d=>d.stage===i).map(d=>({r,d})));
          return '<div class="lane" data-lane="'+i+'"><h3>'+stage+' · '+list.length+'</h3><small>'+money(sum(list,x=>x.d.amount))+'</small>'+list.map(({r,d})=>'<article draggable="'+write+'" data-deal="'+r.id+'/'+d.id+'">'+nameLink(r)+'<p>'+escape(d.name)+'</p><p>'+money(d.amount)+'</p>'+stageSelect(r,d)+'</article>').join('')+'</div>';
        }).join('')+'</div>';
      }
      function agenda(all){
        const items=records.flatMap(r=>tasks(r).map(t=>({r,t}))).sort((a,b)=>a.t.day.localeCompare(b.t.day));
        return table(['Tarih','Müşteri','Tür','Plan','Sorumlu',''],items.filter(({t})=>all||t.day<=day()).map(({r,t})=>['<span class="'+(t.day<day()?'late':'')+'">'+tr(t.day)+'</span>',nameLink(r),t.type,escape(t.note),escape(r.owner),write?btn('Tamamla','done',r.id+'/'+r.history.indexOf(t)):'']));
      }
      let coachKey='';
      function opportunities(){
        const result=[];
        for(const r of records.filter(r=>r.enabled!==false)){
          const x=analyze(r),active=open(r),pending=tasks(r);
          const lastMeeting=r.history.filter(h=>h.type==='Görüşme'&&h.day<=day()).map(h=>h.day).sort().at(-1);
          const bill=links(r).some(t=>t.kind==='receivable'&&t.data.due<day()&&balance(t)>0);
          const names=new Map();
          for(const sale of x.sales){
            const code=normalize(sale.name);
            if(code)names.set(code,{sale,count:(names.get(code)?.count||0)+1});
          }
          const favorite=[...names.values()].sort((a,b)=>b.count-a.count||b.sale.day.localeCompare(a.sale.day))[0];
          for(const d of active.length?active:[null]){
            if(!d&&!favorite&&r.deals.some(t=>t.stage===5)&&!pending.length)continue;
            const token=JSON.stringify([r.id,d?.id||'repeat']);
            const task=pending.filter(h=>h.salesKey===token||(d&&h.deal===d.id)||(!h.deal&&!h.salesKey&&h.type==='Randevu')).sort((a,b)=>a.day.localeCompare(b.day))[0];
            const product=d?.name||favorite?.sale.name||'İhtiyaç görüşmesi';
            const stage=d?stages[d.stage]:favorite?'Tekrar satış':'İlk temas';
            const anchor=[d?.day||x.last||r.created||day(),lastMeeting||''].sort().at(-1);
            const completed=r.history.some(h=>h.salesKey===token&&h.done&&h.day>=anchor);
            if(completed&&!task)continue;
            const interval=x.interval||cycle;
            let due=d?addDays(anchor,[0,2,3,1][d.stage]):favorite?addDays(x.last,interval):anchor;
            if(lastMeeting&&due<=lastMeeting)due=addDays(lastMeeting,2);
            if(task)due=task.day;
            const reason=task?'Açık '+task.type.toLocaleLowerCase('tr')+' · '+task.note:d?stage+' · '+(lastMeeting&&due===addDays(lastMeeting,2)?'Son görüşmeden iki gün sonra':d.stage===0?'Yeni talebi aynı gün değerlendir':tr(anchor)+' tarihinden '+[0,2,3,1][d.stage]+' gün sonra'):favorite?favorite.count+' satışta bu ürün · '+(x.interval?'Müşterinin tipik aralığı ':'Varsayılan takip aralığı ')+interval+' gün':'Ürün geçmişi yok. Önce ihtiyacı öğren.';
            const recovery=!d&&x.risk==='Yüksek risk';
            const proposal=bill?'Önce vadesi geçmiş alacağı kontrol et.':recovery?'Yeni tekliften önce geri bildirim iste.':d?['İhtiyaç, adet ve teslim tarihini netleştir.','Talebe göre iki kapsam seçeneği hazırla.','Mevcut teklifin kapsamını ve geçerliliğini teyit et.','Karar öncesinde açık kalan koşulları sor.'][d.stage]:favorite?'Önceki alım için yenileme teklifi hazırla.':'İhtiyacı öğrendikten sonra teklif oluştur.';
            const ask=bill?'Ödeme kayıtlarımızı birlikte kontrol etmek için uygun olduğunuz bir zamanı paylaşabilir misiniz?':recovery?'Son alışverişinizle ilgili deneyiminizi paylaşabilir misiniz?':d?[
              product+' için ihtiyacınız olan adedi ve teslim tarihini paylaşabilir misiniz?',
              product+' için farklı kapsam seçeneklerini iletmemi ister misiniz?',
              product+' teklifimizde açıklamamı istediğiniz bir konu var mı?',
              product+' için karar vermeden önce netleştirmek istediğiniz bir koşul var mı?'
            ][d.stage]:favorite?product+' için yeniden teklif hazırlamamı ister misiniz?':'Şu anda hangi ürün veya hizmete ihtiyaç duyuyorsunuz?';
            result.push({r,d,token,task,product,stage,due,reason,proposal,draft:'Merhaba, '+ask,price:d?.amount||favorite?.sale.amount});
          }
        }
        return result.sort((a,b)=>a.due.localeCompare(b.due)||(b.d?.stage??-1)-(a.d?.stage??-1)||(b.price||0)-(a.price||0));
      }
      function coach(){
        const list=opportunities();
        if(!list.length)return section('Akıllı Satış Asistanı','<p>Takip bekleyen fırsat yok. Müşteri profiline yeni bir satış fırsatı ekleyebilirsin.</p>'+btn('Müşteriler','tab',1));
        const x=list.find(a=>a.token===coachKey)||list[0];
        coachKey=x.token;
        const todayCount=list.filter(a=>a.due<=day()).length;
        return section('Akıllı Satış Asistanı','<p>Önce en erken takip tarihi, eşitlikte ileri satış aşaması ve yüksek tutar gelir. Tarihler CRM kayıtlarından hesaplanan önerilerdir.</p>'+
          metrics([['Takip adayı',list.length],['Bugün ve geciken',todayCount],['Açık fırsat',list.filter(a=>a.d).length],['Tekrar satış adayı',list.filter(a=>a.stage==='Tekrar satış').length]])+
          table(['Öncelik','Müşteri','Ürün / hizmet','Aşama','Takip',''],list.map((a,i)=>[i+1,nameLink(a.r),escape(a.product),a.stage,tr(a.due),btn(a===x?'Seçili':'İncele','coachPick',String(i),a===x?'primary':'')])))+
          section(x.r.name+' · '+x.product,'<div data-coach><div class="call"><b>'+escape(x.proposal)+'</b><p>'+escape(x.reason)+'</p><p>Takip · '+tr(x.due)+(x.price?' · '+(x.d?'Fırsat tutarı ':'Geçmiş satış tutarı ')+money(x.price):'')+'</p></div>'+
          '<p>Teklif hazırlığı · '+(x.price?'Tutarı, ürün kapsamını ve teslim tarihini müşteriyle doğrula. Geçmiş tutar güncel fiyat olmayabilir.':'Fiyat vermeden önce ihtiyacı ve kapsamı belirle.')+'</p>'+
          '<p>İletişim izni · '+escape(x.r.permission||'Kayıt yok')+'. İzni ve teklif koşullarını kontrol et. Otomatik gönderim yapılmaz.</p>'+
          '<label>Görüşme taslağı<textarea rows="4" data-coach-text>'+escape(x.draft)+'</textarea></label>'+
          '<div class="row">'+btn('Taslağı kopyala','coachCopy')+nameLink(x.r)+'</div>'+
          (x.task?'<p>Mevcut takip · '+escape(x.task.note)+'</p>'+btn('Görevlere git','tab',3):write?form('coachTask',input('day','Takip tarihi',x.due<day()?day():x.due,'type="date" required min="'+day()+'"')+input('note','Görev',('Takip · '+x.product).slice(0,160),'required'),'CRM görevi oluştur'):'')+'</div>');
      }
      function content(){
        if(showingExample)return '<p>Örnek Ev Tekstili · Salt okunur demo</p>'+btn('CRM’e dön','tab',0)+overview360(example360,true);
        if(find())return profile(find());
        const deals=records.flatMap(r=>r.deals);
        const summary=metrics([['Müşteri kaydı',records.length],['Açık fırsat',money(sum(deals.filter(d=>d.stage<4),amount))],['Kazanılan satış',money(sum(records,total))],['Geciken takip',records.filter(late).length]]);
        switch(tab){
          case 9:return coach();
          case 1:return customerList();
          case 2:return board();
          case 3:return section('Açık görevler ve randevular',agenda(true));
          case 4:return section('Takvim',table(['Tarih','Müşteri','Etkinlik'],records.flatMap(r=>r.history.filter(h=>h.type==='Randevu'||h.type==='Görev').map(h=>[h.day,nameLink(r),escape(h.note)+(h.done?' · Tamamlandı':'')])).sort((a,b)=>a[0].localeCompare(b[0]))));
          case 5:case 6:return section(tabs[tab],relatedTable(related.filter(x=>x.kind===(tab===5?'quote':'receivable'))));
          case 7:return summary+section('Satış aşamaları',table(['Aşama','Fırsat','Tutar'],stages.map((s,i)=>[s,deals.filter(d=>d.stage===i).length,money(sum(deals.filter(d=>d.stage===i),amount))])))+
            section('Kaybedilen fırsatlar',table(['Fırsat','Neden','Tutar'],deals.filter(d=>d.stage===5).map(d=>[escape(d.name),escape(d.reason),money(d.amount)])))+
            section('En yüksek satış',table(['Müşteri','Kazanılan fırsat','Satış'],records.filter(total).sort((a,b)=>total(b)-total(a)).map(r=>[nameLink(r),won(r).length,money(total(r))])));
          case 8:return section('Excel ve CSV','<p>İlk sayfada İsim, Telefon, E-posta, Şehir, Kaynak, Sorumlu ve Etiketler başlıklarını kullan. Dosya en fazla 500 müşteri içerebilir.</p><input type="file" data-import accept=".xlsx,.csv">'+(pending.length?table(['İsim','Telefon','E-posta','Durum'],pending.map(x=>[escape(x.name),escape(x.phone),escape(x.email),x.duplicate?'Mevcut veya tekrarlı':'Yeni']))+btn('Yeni kayıtları ekle','commit','','primary'):''));
          default:return summary+section('Akıllı Satış Asistanı','<p>Öncelikli fırsatları, ürün önerilerini ve takip tarihlerini incele.</p>'+btn('Satış önerilerini gör','tab',9,'primary'))+section('Bugün ve gecikenler',agenda(false))+section('Önerilen takipler',table(['Müşteri','Sıradaki iş'],records.filter(r=>r.enabled!==false).sort((a,b)=>Number(late(b))-Number(late(a))).slice(0,10).map(r=>[nameLink(r),escape(suggest(r))])));
        }
      }
      function draw(note=''){
        if(!current())return;
        if(loyalty)return loyaltyView(note);
        host.innerHTML='<div class="row"><h1>Calfa CRM</h1>'+(demo?btn('Müşteri 360° örneği','preview360'):'')+btn('Müşteri listesi','tab',1,'primary')+'</div>'+(demo?'<small>Örnek işletme · Bu tarayıcıda saklanır</small>':'')+
          '<div class="tabs">'+tabs.map((t,i)=>i===8&&!write?'':btn(t,'tab',i,i===tab?'primary':'')).join('')+'</div><div role="status">'+escape(note)+'</div>'+content();
        const node=host.querySelector('[data-orders360]');
        if(node)showOrders(showingExample?example360:find(),node);
      }
      function notify(message){if(current())host.querySelector('[role=status]').textContent=message}
      async function save(items){
        if(!write||busy||!current())return;
        busy=true;
        try{
          const next=items.map(r=>({...r,id:r.id||id()}));
          if(!demo){
            const table=app.sb.from('biz_records');
            const old=next[0].updated;
            const payload=next.map(({updated,id,...data})=>({id,title:data.name,store_id:store.id,kind:'crm_contact',data}));
            const query=old?table.update({title:payload[0].title,data:payload[0].data}).eq('store_id',store.id).eq('kind','crm_contact').eq('id',payload[0].id).eq('updated_at',old):table.insert(payload);
            const result=await query.select('id,updated_at');
            if(result.error)throw result.error;
            if(result.data.length!==next.length)throw Error('Kayıt değişti. CRM ekranını yeniden açıp güncel kaydı kontrol et.');
            for(const r of next)r.updated=result.data.find(x=>x.id===r.id).updated_at;
          }
          const merged=new Map(records.map(r=>[r.id,r]));
          next.forEach(r=>merged.set(r.id,r));
          records=[...merged.values()];
          if(demo){app.DS.crmContacts=records;app.dsave()}
          pending=[];
          if(tab===8)tab=1;
          if(items.length===1&&!items[0].id)selected=next[0].id;
          draw('Kaydedildi.');
        }catch(e){notify(e.message)}finally{busy=false}
      }
      function changeStage(key,stage){
        const [rid,did]=key.split('/');
        const r=records.find(x=>x.id===rid),d=r?.deals.find(x=>x.id===did);
        if(!d||d.stage===stage||!stages[stage])return;
        const reason=stage===5?prompt('Kaybetme nedeni')?.trim():'';
        if(stage===5&&!reason)return draw();
        const h={type:'Aşama',day:day(),note:d.name+' · '+stages[d.stage]+' → '+stages[stage]};
        const history=[...r.history,h];
        if(stage===2 && !tasks(r).some(t=>t.deal===did))history.push({type:'Görev',day:day(3),deal:did,note:'Teklifi takip et · '+d.name});
        if(stage>=4)for(let i=0;i<history.length;i++)if(history[i].deal===did)history[i]={...history[i],done:true};
        save([{...r,history,deals:r.deals.map(x=>x===d?{...d,stage,reason,day:day()}:x)}]);
      }
      host.ondragstart=e=>{const el=e.target.closest('[data-deal]');if(el)e.dataTransfer.setData('application/x-calfa',el.dataset.deal)};
      host.ondragover=e=>{if(e.target.closest('[data-lane]'))e.preventDefault()};
      host.ondrop=e=>{const lane=e.target.closest('[data-lane]');if(lane){e.preventDefault();changeStage(e.dataTransfer.getData('application/x-calfa'),+lane.dataset.lane)}};
      host.onsubmit=async e=>{
        e.preventDefault();
        const data=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]));
        const action=e.target.dataset.form,r=find();
        if(action==='coachTask'&&write&&!busy&&current()&&tab===9){
          const x=opportunities().find(a=>a.token===coachKey);
          if(!x||x.task||!data.note||data.day<day())return notify('Tarihi ve mevcut görevleri kontrol et.');
          const job={type:'Görev',day:data.day,note:data.note,done:false,salesKey:x.token,...(x.d?{deal:x.d.id}:{})};
          return save([{...x.r,history:[...x.r.history,job]}]);
        }
        if(action==='search'){filter=data.filter;segment=+data.segment;return draw()}
        if(action==='client'){
          if(!data.name)return notify('İsim gir.');
          if(records.some(x=>x.id!==r?.id&&match(data,x)))return notify('Bu telefon veya e-posta zaten kayıtlı.');
          data.sector=Object.keys(sectors)[+data.sector];
          return save([{deals:[],history:[],links:[],created:day(),...r,...data}]);
        }
        if(!r)return;
        if(action==='order360'&&write&&current()&&!busy){
          const notice=e.target.querySelector('small');
          const notify=text=>{notice.textContent=text;notice.setAttribute('role','status')};
          const ref=data.reference;
          if(!ref||ref.length>80||!/^[-a-zA-Z0-9_.]+$/.test(ref))return notify('Geçerli bir sipariş numarası gir.');
          if(records.some(c=>refs(c).includes(ref)))return notify('Bu sipariş zaten bir müşteri profiline bağlı.');
          busy=true;
          let result;
          try{result=await orderData([ref])}catch{return notify('Sipariş doğrulanamadı. Mağaza bağlantısını kontrol et.')}finally{busy=false}
          if(!current()||find()!==r)return;
          if(!result.lines.some(l=>String(l.order_number)===ref))return notify('Bu mağazada sipariş bulunamadı.');
          return save([{...r,orderRefs:[...refs(r),ref]}]);
        }
        if(action==='link'&&data.link)save([{...r,links:[...r.links,data.link]}]);
        if(action==='deal'&&data.name){
          const deal={id:id(),name:data.name,amount:Math.round(+data.amount*100),stage:+data.stage,day:day()};
          const history=[...r.history];
          if(deal.stage===2)history.push({type:'Görev',day:day(3),deal:deal.id,note:'Teklifi takip et · '+deal.name});
          save([{...r,deals:[...r.deals,deal],history}]);
        }
        if(action==='history'&&data.note)save([{...r,history:[...r.history,{...data,type:['Görüşme','Görev','Randevu','Not','Şikâyet'][+data.type]}]}]);
      };
      host.onclick=async e=>{
        const b=e.target.closest('[data-crm]');if(!b||busy)return;
        const action=b.dataset.crm,k=b.dataset.key,r=find();
        if(action==='coachPick'){
          coachKey=opportunities()[+k]?.token;draw();
          host.querySelector('[data-coach]')?.scrollIntoView({block:'center'});return;
        }
        if(action==='coachCopy'){
          const field=host.querySelector('[data-coach-text]');
          try{await navigator.clipboard.writeText(field.value);b.textContent='Kopyalandı'}catch{field.select();b.textContent='Seçili metni kopyala'}
          return;
        }
        if(action==='preview360'&&demo){selected='';showingExample=true;return draw()}
        if(action==='tab'){showingExample=false;tab=+k;selected='';return draw()}
        if(action==='detach360'&&write&&r)return save([{...r,orderRefs:refs(r).filter(n=>n!==k)}]);
        if(action==='profile'){selected=k;return draw()}
        if(action==='print')return window.print();
        if(action==='done'){
          const [cid,i]=k.split('/'),c=records.find(x=>x.id===cid);
          return save([{...c,history:c.history.map((h,j)=>j===+i?{...h,done:true}:h)}]);
        }
        if(action==='unlink')return save([{...r,links:r.links.filter(x=>x!==k)}]);
        if(action==='commit'){
          const fresh=pending.filter(x=>!x.duplicate);
          if(!fresh.length)return notify('Eklenebilecek yeni müşteri yok.');
          return save(fresh);
        }
        if(action==='export'){
          const rows=[['İsim','Telefon','E-posta','Şehir','Kaynak','Sorumlu','Etiketler'],...records.map(x=>[x.name,x.phone,x.email,x.city,x.source,x.owner,x.tags])];
          const csv=rows.map(row=>row.map(v=>'"'+String(v||'').replace(/^([=+@-])/,"'$1").replaceAll('"','""')+'"').join(';')).join('\r\n');
          const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='Calfa-CRM.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);return;
        }
        const target=host.querySelector('[data-assistant]');if(!target||!r)return;
        const summary=won(r).length+' satış, '+open(r).length+' açık fırsat, '+tasks(r).length+' bekleyen iş.';
        if(action==='summary')target.textContent=summary+' '+suggest(r);
        if(action==='message')target.textContent='Merhaba '+r.name+', '+(open(r)[0]?.name||'son görüşmemiz')+' hakkında ek sorunuz var mı? Uygun olduğunuzda görüşebiliriz.';
        if(action==='ai'){
          if(demo)return target.textContent='Örnek öneri · '+suggest(r);
          target.textContent='Öneri hazırlanıyor…';
          try{
            const {data,error}=await app.sb.functions.invoke('ai-tool',{body:{store_id:store.id,action:'ask',question:'Bu CRM özeti için yalnızca bir sonraki satış takibini öner. '+summary+' Gecikme var mı? '+(late(r)?'Evet':'Hayır')}});
            target.textContent=error||!data?.answer?'Asistan şu anda kullanılamıyor. '+suggest(r):data.answer;
          }catch{target.textContent=suggest(r)}
        }
      };
      host.onchange=async e=>{
        const t=e.target;
        if(t.dataset.stage)return changeStage(t.dataset.stage,+t.value);
        if(t.name==='sector'){t.form.elements.detail.parentNode.firstChild.textContent=Object.values(sectors)[+t.value];return}
        if(!t.matches('[data-import]')||!t.files[0])return;
        const file=t.files[0];
        pending=[];notify('Dosya okunuyor…');
        try{
          if(file.size>2000000)throw Error('Dosya 2 MB sınırını aşıyor.');
          if(!window.XLSX)await new Promise((resolve,reject)=>{
            const s=document.createElement('script');s.src='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';s.onload=resolve;s.onerror=()=>reject(Error('Excel okuyucu yüklenemedi.'));document.head.append(s);
          });
          const book=window.XLSX.read(await file.arrayBuffer(),{sheetRows:502,cellFormula:false,codepage:65001});
          const sheet=book.Sheets[book.SheetNames[0]];
          const range=window.XLSX.utils.decode_range(sheet['!fullref']||sheet['!ref']);
          if(range.e.r>500||range.e.c>99)throw Error('En çok 500 müşteri ve 100 sütun yükle.');
          const [header,...rows]=window.XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:''});
          const names=header.map(x=>normalize(x).replace(/[^a-z0-9]/g,''));
          const field=(row,...labels)=>nonempty(row[names.findIndex(x=>labels.includes(x))]);
          if(!t.isConnected)return;
          for(const row of rows){
            const c={name:field(row,'isim','adsoyad','sirket','name','musteri'),phone:field(row,'telefon','phone'),email:field(row,'eposta','email'),city:field(row,'sehir'),source:field(row,'kaynak'),owner:field(row,'sorumlu'),tags:field(row,'etiketler'),history:[],links:[],deals:[],sector:'Genel',created:day()};
            if(!c.name)continue;
            c.duplicate=[...records,...pending].some(x=>match(c,x)||(!c.email&&!c.phone&&normalize(x.name)===normalize(c.name)));
            pending.push(c);
          }
          draw(pending.length?'Önizlemeyi kontrol et.':'İsim sütunu veya geçerli müşteri bulunamadı.');
        }catch(error){draw(error.message)}
      };
      draw();
    }
    if(demo){
      for(const page of ['crm','sadakat'])views[page]=()=>{
        const token=id();
        queueMicrotask(()=>{
          const host=view.querySelector('[data-crm-root="'+token+'"]');if(!host)return;
          const related=[{id:'sample-quote',kind:'quote',title:'Numune teklifi',amount:18000,status:'acik',created_at:day(-4)},...(app.DS.receivable||[]).map(x=>({...x,kind:'receivable',created_at:x.data.due,status:'Kayıt'}))];
          start(host,null,app.DS.crmContacts ||= sample(),related,page==='sadakat');
        });
        return '<div class="crm" data-crm-root="'+token+'"></div>';
      };
    }else{
      for(const page of ['crm','sadakat'])views[page]=async()=>{
        if(app.needStore())return;
        const store=app.S.store;
        const host=document.createElement('div');host.className='crm';host.textContent='Müşteriler yükleniyor…';view.replaceChildren(host);
        try{
          const all=[];
          while(host.isConnected){
            const {data,error}=await app.sb.from('biz_records').select('id,title,kind,status,amount,created_at,updated_at,data').eq('store_id',store.id).in('kind',page==='sadakat'?['crm_contact']:['crm_contact',...Object.keys(sources)]).order('id').range(all.length,all.length+499);
            if(error)throw error;
            all.push(...data);if(data.length<500)break;
          }
          if(host.isConnected&&app.S.store===store)start(host,store,all.filter(x=>x.kind==='crm_contact').map(x=>({...x.data,id:x.id,updated:x.updated_at})),all.filter(x=>x.kind!=='crm_contact'),page==='sadakat');
        }catch(error){host.textContent=error.message}
      };
      if(['#crm','#sadakat','#vardiya'].includes(location.hash)&&!document.querySelector('#shell')?.hidden)app.route();
    }
  }
  (window.CALFA_DASH_EXT ||= []).push(app=>install(app,true));
  document.addEventListener('DOMContentLoaded',()=>{if(window.CALFA_PANEL)install(window.CALFA_PANEL,false)});
})();
