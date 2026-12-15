(()=>{
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const day=ms=>new Date(ms+10800000).toISOString().slice(0,10);
 const today=()=>day(Date.now()),add=(d,n)=>day(Date.parse(d)+86400000*n);
 const monday=d=>add(d,-((new Date(d).getUTCDay()+6)%7));
 const date=d=>d.split('-').reverse().join('.'),money=n=>Number(n).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const norm=s=>s.trim().toLocaleLowerCase('tr-TR');
 const key=x=>JSON.stringify([x.rival,x.product,x.channel].map(norm));
 const diff=(n,p)=>p>0?(n>p?'+':'')+((n-p)*100/p).toLocaleString('tr-TR',{maximumFractionDigits:2})+'%':'—';
 function latest(rows,start){
   const map=new Map();
   for(const x of rows)if(x.date>=start&&x.date<add(start,7)&&(!map.has(key(x))||map.get(key(x)).date<x.date))map.set(key(x),x);
   return map;
 }
 function sample(){
   return [0,1,2,3].map(i=>({id:crypto.randomUUID(),rival:i%2?'Kuzey':'Ada',channel:i%2?'Hepsiburada':'Trendyol',product:'500 ml termos',date:add(today(),i<2?0:-7),price:[330,285,300,300][i],range:[21,18,19,18][i],rating:[4.7,4.2,4.5,4.3][i],reviews:[126,98,102,90][i],promo:i===1?'Sepette indirim':'',feedback:i===0?'Isı koruması beğeniliyor.':i===1?'Paketleme eleştiriliyor.':'',marketing:i===0?'Instagram ürün videosu':''}));
 }
 function opportunity(prices,base,plan,advantages){
   const [price,cost,extra,commission]=base;
   const [lot,demand,setup,budget]=plan;
   const cents=v=>Math.round(v*100);
   const unit=cents(price)-cents(cost)-cents(extra)-cents(price*commission/100);
   const entry=cents(cost)*lot+cents(setup);
   const sold=Math.min(lot,demand);
   const result=sold*unit-cents(setup);
   const below=prices.filter(v=>v<=price).length;
   const margin=unit/cents(price);
   const points=[
     ['Katkı marjı',Math.round(30*Math.max(0,Math.min(1,margin/0.30))),30],
     ['İlk stokun 30 günde satılabilecek payı',Math.round(25*sold/lot),25],
     ['Bütçe yeterliliği',entry?Math.round(15*Math.min(1,cents(budget)/entry)):15,15],
     ['Fiyat rekabeti',Math.round(15*(1-below/prices.length)),15],
     ['Farklılaşma',advantages*5,15]
   ];
   const score=points.reduce((n,x)=>n+x[1],0);
   return {unit,entry,sold,result,below,margin,points,score,short:Math.max(0,entry-cents(budget)),breakEven:unit>0?Math.ceil(cents(setup)/unit):null};
 }
 function opportunityUI(out,fields,group,state){
   const labels=['İlk stok (adet)','30 günlük satış beklentisi (adet)','Tek seferlik başlangıç gideri (TL)','Giriş bütçesi (TL)'];
   const checks=['Rakiplerde olmayan bir özellik','Daha hızlı teslimat','Ek hizmet veya paket içeriği'];
   out.innerHTML='<h3>Pazar Fırsat Analizi</h3><p>Hesap yukarıdaki Fiyatım değerini kullanır. Satış beklentini bu fiyat için gir. Ek giderlere satılan ürün başına düşen giderleri, başlangıç giderine yalnızca tek seferlik tutarları yaz.</p>'+
     '<div class="grid">'+labels.map((l,i)=>'<label>'+l+'<input type="number" required min="'+(i===0?1:0)+'" max="'+(i<2?10000:999999999)+'" step="'+(i<2?1:0.01)+'" value="'+esc(state.values[i])+'"></label>').join('')+'</div>'+
     '<p>Rakiplere göre doğruladığın avantajları işaretle.</p><div class="row">'+checks.map((l,i)=>'<label><input style="width:auto" type="checkbox" '+(state.checked[i]?'checked':'')+'> '+l+'</label>').join('')+'</div>'+
     '<div data-score aria-live="polite"></div><details><summary style="cursor:pointer">Puan nasıl hesaplanıyor?</summary><p>Katkı marjı %30’a kadar 30 puan, ilk stokun beklenen satış payı 25 puan, bütçenin giriş maliyetini karşılama oranı 15 puan getirir. Fiyatından daha pahalı kayıtların oranı 15 puan, doğruladığın her avantaj 5 puan getirir. Her bölüm kendi üst sınırında durur ve tam sayıya yuvarlanır.</p><p>Puan bir senaryo karşılaştırmasıdır. Başarı olasılığı veya pazarın toplam talebi değildir. Satış beklentisi ve avantajlar senin varsayımlarındır.</p></details>';
   const nums=[...out.querySelectorAll('input[type=number]')],boxes=[...out.querySelectorAll('input[type=checkbox]')],target=out.querySelector('[data-score]');
   return ()=>{
     state.values=nums.map(f=>f.value);state.checked=boxes.map(f=>f.checked);
     const base=fields.slice(0,4).map(f=>f.valueAsNumber);
     if([...nums,...fields.slice(0,4)].some(f=>!f.validity.valid)||base[3]>=100||base[1]<=0){
       target.textContent='Puan için fiyat, pozitif ürün maliyeti, komisyon ve dört giriş alanını kontrol et. Adet sınırı 10.000.';return;
     }
     const plan=nums.map(f=>f.valueAsNumber);
     const r=opportunity(group.map(t=>Number(t.price)),base,plan,state.checked.filter(Boolean).length);
     const fmt=n=>money(n/100);
     const warnings=[];
     if(r.short)warnings.push('Giriş bütçesi '+fmt(r.short)+' eksik. İlk stok miktarını veya başlangıç giderini gözden geçir.');
     if(r.unit<=0)warnings.push('Birim katkı pozitif değil. Satış arttıkça başlangıç giderini karşılayamazsın.');
     else if(r.result<0)warnings.push('İlk 30 günde başlangıç gideri karşılanmıyor.');
     if(plan[1]>plan[0])warnings.push('Beklenti stoktan yüksek. Hesaba yalnızca ilk stok dahil edildi.');
     if(group.length<3)warnings.push('Üçten az rakip fiyatı var. Karşılaştırmayı daha fazla gözlemle destekle.');
     if(!state.checked.some(Boolean))warnings.push('Rakip yorumlarında tekrarlanan bir şikâyeti seç ve çözümünü küçük bir denemeyle doğrula.');
     target.innerHTML='<div class="call"><b>Fırsat puanı · '+r.score+' / 100</b><p>'+r.below+' / '+group.length+' rakip kaydı fiyatına eşit veya altında. Birim katkı '+fmt(r.unit)+' · Marj %'+(r.margin*100).toLocaleString('tr-TR',{maximumFractionDigits:1})+'</p>'+warnings.map(w=>'<p>'+w+'</p>').join('')+'</div>'+
       '<div class="metrics">'+[['Giriş maliyeti',fmt(r.entry)],['30 günlük satış',r.sold+' adet'],['Başlangıç gideri sonrası katkı',fmt(r.result)],['Başlangıç giderini karşılayan satış',r.breakEven==null?'Ulaşılamaz':r.breakEven+' adet']].map(([label,v])=>'<article><small>'+label+'</small><b>'+v+'</b></article>').join('')+'</div>'+
       r.points.map(([label,p,max])=>'<div style="margin:10px 0">'+label+' · <b>'+p+' / '+max+'</b><div style="height:6px;background:#8882;border-radius:6px;overflow:hidden"><div style="height:100%;background:#29956e;width:'+100*p/max+'%"></div></div></div>').join('')+
       '<small>Giriş maliyeti ilk stok alımı ve başlangıç gideridir. Katkı, yalnızca satılan adetlerin birim katkısından başlangıç gideri düşülerek hesaplanır. Satılmayan stok gider yazılmaz. Vergi ve girilmeyen giderler hariçtir.</small>';
   };
 }
 async function mount(app,root,demo,store){
   const valid=()=>root.isConnected&&(demo||app.S.store===store);
   const write=demo||app.canWrite();
   let rows=[],week=monday(today()),edit='',busy=false,serial=0;
   const jump=document.createElement('button');jump.type='button';jump.className='btn pri';jump.textContent='Haftalık rekabet raporu ↓';
   jump.onclick=()=>root.scrollIntoView({block:'start'});root.style.scrollMarginTop='90px';
   const radar=jump.cloneNode(false);radar.textContent='Rakip Fiyat Radarı ↓';
   radar.onclick=()=>root.querySelector('[data-radar]')?.scrollIntoView({block:'start'});
   const score=jump.cloneNode(false);score.textContent='Pazar Fırsat Analizi ↓';
   score.onclick=()=>(root.querySelector('[data-opportunity]')||root.querySelector('[data-radar]'))?.scrollIntoView({block:'start'});
   app.view.querySelector('h1')?.parentElement.append(jump,radar,score);
   root.className='crm';root.innerHTML='<section><h2>Haftalık rekabet raporu</h2><p>Yükleniyor…</p></section>';
   if(demo)rows=app.DS.marketNotes||=sample();
   else{
     for(;;){
       const {data,error}=await app.sb.from('biz_records').select('id,data,updated_at').eq('store_id',store.id).eq('kind','market_note').order('id').range(rows.length,rows.length+499);
       if(!valid())return;
       if(error){root.textContent='Rekabet raporu alınamadı.';return}
       rows.push(...data.map(r=>({...r.data,id:r.id,updated_at:r.updated_at})));if(data.length<500)break;
     }
   }
   async function history(out,start){
     const n=++serial;
     if(!demo&&!store.connected_at){out.textContent='Buybox geçmişi için mağazanı bağla.';return}
     const map=new Map();
     try{
       if(demo){
         if(start===monday(today()))map.set('Örnek termos',{a:300,b:285});
       }
       else{
         for(let i=0;;i+=500){
           const {data,error}=await app.sb.from('buybox_history').select('at,barcode,buybox_price').eq('store_id',store.id).gte('at',add(start,-7)+'T00:00:00+03:00').lt('at',add(start,7)+'T00:00:00+03:00').order('at').order('barcode').range(i,i+499);
           if(!valid()||n!==serial)return;
           if(error)throw error;
           for(const h of data){
             if(!(h.buybox_price>0))continue;
             const pair=map.get(h.barcode)||{};
             pair[day(Date.parse(h.at))<start?'a':'b']=Number(h.buybox_price);
             map.set(h.barcode,pair);
           }
           if(data.length<500)break;
         }
       }
       const pairs=[...map].filter(([,v])=>v.a&&v.b).sort((a,b)=>Math.abs(b[1].b/b[1].a-1)-Math.abs(a[1].b/a[1].a-1));
       out.innerHTML=(!pairs.length?'İki haftada da fiyat kaydı bulunan ürün yok.':'<p>'+pairs.length+' karşılaştırılabilir ürün · En büyük 10 değişim</p>'+pairs.slice(0,10).map(([code,v])=>'<p>'+esc(code)+' · '+money(v.a)+' → '+money(v.b)+' · '+diff(v.b,v.a)+'</p>').join(''));
     }catch{out.textContent='Buybox fiyat geçmişi alınamadı.'}
   }
   let chosen='',channel='';
   const scenarios=new Map(),plans=new Map();
   function mountRadar(el,items){
     const products=[...new Map(items.map(x=>[norm(x.product),x.product])).values()];
     if(!products.length){
       el.innerHTML='<h2>Rakip Fiyat Radarı</h2><p>Pazar Fırsat Analizi için bu hafta Yeni gözlem bölümünden ürün, kanal ve rakip fiyatı ekle veya kayıt olan bir hafta seç.</p>';
       return;
     }
     if(!products.includes(chosen))chosen=products[0];
     const options=(list,current)=>list.map(v=>'<option '+(v===current?'selected':'')+' value="'+esc(v)+'">'+esc(v)+'</option>').join('');
     el.innerHTML='<h2>Rakip Fiyat Radarı</h2><p>Seçilen haftanın son gözlemleri · Fiyatlar elle kaydedilir. Kampanyalı fiyatı indirim sonrası tutarla gir.</p><div class="grid"><label>Ürün ve varyant<select data-product>'+options(products,chosen)+'</select></label><label>Kanal<select data-channel></select></label></div><div data-quotes></div>';
     const product=el.querySelector('[data-product]'),market=el.querySelector('[data-channel]'),out=el.querySelector('[data-quotes]');
     function refresh(){
       const set=items.filter(t=>norm(t.product)===norm(chosen));
       const channels=[...new Map(set.map(t=>[norm(t.channel),t.channel])).values()];
       if(!channels.includes(channel))channel='';
       market.innerHTML='<option value="">Tüm kanallar</option>'+options(channels,channel);
       const group=set.filter(t=>!channel||norm(t.channel)===norm(channel)).sort((a,b)=>a.price-b.price);
       const n=group.length,low=group[0].price,median=(group[Math.floor(n/2)].price+group[Math.floor((n-1)/2)].price)/2;
       const id=JSON.stringify([norm(chosen),norm(channel)]);
       const values=scenarios.get(id)||(demo&&norm(chosen)==='500 ml termos'?['320','180','25','15','15','5']:['','','0','','10','5']);
       const input=(label,i,max)=>'<label>'+label+'<input required type="number" min="'+(i===0?'0.01':'0')+'" max="'+max+'" step="0.01" value="'+esc(values[i])+'"></label>';
       out.innerHTML='<div class="metrics">'+[['En düşük',money(low)],['Ortanca',money(median)],['En yüksek',money(group[n-1].price)],['Kampanyalı kayıt',group.filter(t=>t.promo).length]].map(([k,v])=>'<article><small>'+k+'</small><b>'+v+'</b></article>').join('')+'</div>'+
       '<h3>Fiyat senaryosu</h3><div class="grid" data-params>'+['Fiyatım (TL)','Ürün maliyeti (TL)','Kargo ve ek gider (TL)','Komisyon (%)','Hedef katkı marjı (%)','Düşüş uyarısı (%)'].map((l,i)=>input(l,i,i<3?999999999:100)).join('')+'</div><div data-advice aria-live="polite"></div>'+
       '<small>Taban fiyat = (maliyet + ek gider) / (1 − komisyon oranı − hedef marj). Yalnızca girilen giderleri kapsar. Senaryo geçicidir, fiyat değiştirmez.</small><section data-opportunity style="scroll-margin-top:90px"></section><h3>Son 8 hafta · Rakip ve kanal bazında</h3><p>Fiyat değişimi bir önceki haftanın son kaydıyla karşılaştırılır. Uyarılar yalnızca bu ekranda görünür.</p><div data-series></div>';
       const fields=[...out.querySelectorAll('[data-params] input')];
       const example=demo&&norm(chosen)==='500 ml termos';
       if(!plans.has(id))plans.set(id,{values:example?[100,70,1500,22000]:['','','0',''],checked:[example,false,example]});
       const updateScore=opportunityUI(out.querySelector('[data-opportunity]'),fields,group,plans.get(id));
       const histories=new Map(group.map(t=>[key(t),[]]));
       for(const t of rows){
         if(t.date>=add(week,-49)&&t.date<add(week,7))histories.get(key(t))?.push(t);
       }
       histories.forEach(xs=>xs.sort((a,b)=>b.date.localeCompare(a.date)));
       function calculate(){
         updateScore();
         scenarios.set(id,fields.map(f=>f.value));
         const [own,cost,extra,comm,margin,alert]=fields.map(f=>f.valueAsNumber);
         const target=out.querySelector('[data-advice]');
         if(fields.slice(0,5).some(f=>!f.validity.valid))target.textContent='Öneri için fiyatını, maliyetlerini ve oranları gir.';
         else if(comm+margin>=100||cost+extra<=0)target.textContent='Maliyet ve ek gider toplamı pozitif, komisyon ve marj toplamı %100 altında olmalı.';
         else{
           const floor=Math.ceil((cost+extra)*100/(1-(comm+margin)/100)-1e-7)/100;
           const price=Math.max(floor,Math.min(own,low));
           const gain=price*(1-comm/100)-cost-extra;
           const why=low<floor?'En düşük rakip fiyatı hedef marjını karşılamıyor.':own<floor?'Mevcut fiyatın hedef marjın altında.':own<=low?'Fiyatın zaten en düşük seviyede veya altında.':'En düşük fiyatı eşleştirebilirsin.';
           target.innerHTML='<div class="call"><b>Önerilen fiyat '+money(price)+'</b><p>'+why+'</p><p>Taban '+money(floor)+' · Birim katkı '+money(gain)+' · Fiyatının en düşük rakibe göre farkı '+diff(own,low)+'</p></div>';
         }
         out.querySelector('[data-series]').innerHTML=group.map(t=>{
           const xs=histories.get(key(t)),old=xs.find(y=>y.date<week&&y.date>=add(week,-7));
           const down=old&&t.price<old.price&&fields[5].validity.valid&&(old.price-t.price)*100>=old.price*alert-1e-7;
           return '<article><b>'+esc(t.rival)+' · '+esc(t.channel)+' · '+money(t.price)+'</b><p>'+(old?diff(t.price,old.price):'Önceki hafta veri yok')+(down?' · Düşüş eşiğine ulaşıldı':'')+(t.promo?' · '+esc(t.promo):'')+'</p><details><summary style="cursor:pointer">Fiyat geçmişi ('+xs.length+')</summary>'+xs.map(y=>'<p>'+date(y.date)+' · '+money(y.price)+' '+esc(y.promo)+'</p>').join('')+'</details></article>';
         }).join('');
       }
       out.oninput=calculate;calculate();
     }
     product.onchange=()=>{chosen=product.value;channel='';refresh()};
     market.onchange=()=>{channel=market.value;refresh()};
     refresh();
   }
   function draw(msg=''){
     const prev=latest(rows,add(week,-7)),cur=latest(rows,week),items=[...cur.values()],x=rows.find(t=>t.id===edit)||{};
     const all=rows.filter(t=>t.date>=week&&t.date<add(week,7)).sort((a,b)=>b.date.localeCompare(a.date));
     const field=(k,l,attr='',req=false)=>'<label>'+l+'<input name="'+k+'" maxlength="150" '+attr+(req?' required':'')+' value="'+esc(x[k]??(k==='date'?(week===monday(today())?today():week):''))+'"></label>';
     const delta=(a,b)=>a==null||b==null?'':(a>b?' +':' ')+(a-b).toLocaleString('tr-TR',{maximumFractionDigits:2});
     const figures=[['Rakip',new Set(items.map(t=>norm(t.rival))).size],['Kampanyalı kayıt',items.filter(t=>t.promo).length],['Fiyatı düşen',items.filter(t=>prev.get(key(t))?.price>t.price).length],['Fiyatı artan',items.filter(t=>prev.get(key(t))?.price<t.price).length]];
     root.innerHTML='<section><h2>Haftalık rekabet raporu</h2><div class="row"><button data-shift="-7">← Önceki hafta</button><b>'+date(week)+' – '+date(add(week,6))+'</b><button data-shift="7" '+(week>=monday(today())?'disabled':'')+'>Sonraki hafta →</button><a href="#rakip">Rakip takibi →</a></div><p>'+(demo?'Örnek veriler. ':'')+'Rakip, ürün ve kanal bazında her haftanın son gözlemi karşılaştırılır. Gözlemler elle girilir. Bağlı mağazanın Buybox geçmişi ayrı gösterilir.</p><div class="metrics">'+figures.map(([l,v])=>'<article><small>'+l+'</small><b>'+v+'</b></article>').join('')+'</div><p role="status">'+esc(msg)+'</p></section><section data-radar style="scroll-margin-top:90px"></section><div class="grid"><section><h2>Rakip gözlemleri</h2>'+
     (items.map(t=>{
       const p=prev.get(key(t));
       return '<article><b>'+esc(t.rival)+' · '+esc(t.product)+'</b><p>'+esc(t.channel)+' · '+date(t.date)+'</p><p>'+(p?money(p.price)+' → '+money(t.price)+' · '+diff(t.price,p.price):money(t.price)+' · Önceki hafta veri yok')+'</p>'+
       [['range','Ürün çeşidi'],['rating','Puan'],['reviews','Yorum sayısı']].filter(([k])=>t[k]!=null).map(([k,l])=>'<p>'+l+' · '+esc(t[k])+(p?.[k]!=null?' ('+delta(t[k],p[k]).trim()+')':'')+'</p>').join('')+
       [['promo','Kampanya'],['feedback','Yorum özeti'],['marketing','Pazarlama']].filter(([k])=>t[k]||p?.[k]).map(([k,l])=>'<p>'+l+' · '+(p?.[k]&&p[k]!==t[k]?esc(p[k])+' → ':'')+esc(t[k]||'Kaydedilmedi')+'</p>').join('')+'</article>';
     }).join('')||'<p>Bu hafta gözlem yok.</p>')+
     '<h2>Buybox fiyat hareketleri</h2><small>Her iki haftada da kaydedilmiş son fiyatlar kullanılır. Satıcı kimliği değişebilir.</small><div data-history>Yükleniyor…</div></section><section>'+
     (write?'<h2>'+(edit?'Gözlemi düzenle':'Yeni gözlem')+'</h2><form class="pn-form">'+field('rival','Rakip','',true)+field('product','Ürün ve varyant','',true)+field('channel','Pazaryeri veya kanal','',true)+field('date','Gözlem tarihi','type="date" max="'+today()+'"',true)+field('price','Satış fiyatı (TL)','type="number" min="0.01" max="999999999" step="0.01"',true)+field('range','Mağazadaki ürün çeşidi','type="number" min="0"')+field('rating','Puan (0–5)','type="number" min="0" max="5" step="0.01"')+field('reviews','Toplam yorum sayısı','type="number" min="0"')+field('promo','Kampanya')+field('feedback','Yorumların özeti')+field('marketing','Pazarlama faaliyeti')+'<button class="primary">Gözlemi kaydet</button>'+(edit?'<button type="button" data-cancel>Vazgeç</button>':'')+'</form>':'')+
     '<h2>Haftanın kayıtları</h2>'+all.map(t=>'<p>'+date(t.date)+' · '+esc(t.rival)+' · '+esc(t.product)+' · '+money(t.price)+(write?' <button data-edit="'+esc(t.id)+'">Düzenle</button>':'')+'</p>').join('')+'</section></div>';
     mountRadar(root.querySelector('[data-radar]'),items);
     history(root.querySelector('[data-history]'),week);
   }
   root.onclick=e=>{
     const b=e.target.closest('button');if(!b||busy||!valid())return;
     const d=b.dataset;if(!d.shift&&!d.edit&&d.cancel==null)return;
     if(d.shift)week=add(week,+d.shift);edit=d.edit||'';draw();
     if(edit)root.querySelector('form input').focus();
   };
   root.onsubmit=async e=>{
     e.preventDefault();if(busy||!write||!valid())return;
     const t=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]));
     const note=m=>root.querySelector('[role=status]').textContent=m;
     if(!t.product||!t.channel||!t.rival)return note('Rakip, ürün ve kanalı girin.');
     if(rows.some(y=>y.id!==edit&&y.date===t.date&&key(y)===key(t)))return note('Bu gün için bir kayıt var. Mevcut gözlemi düzenleyin.');
     for(const k of ['price','range','reviews','rating'])t[k]=t[k]===''?null:Number(t[k]);
     busy=root.inert=true;
     try{
       let saved={...t,id:edit||crypto.randomUUID()};
       if(!demo){
         const table=app.sb.from('biz_records'),payload={title:t.rival,data:t};
         const q=edit?table.update(payload).eq('store_id',store.id).eq('kind','market_note').eq('id',edit).eq('updated_at',rows.find(y=>y.id===edit).updated_at):table.insert({...payload,store_id:store.id,kind:'market_note'});
         const r=await q.select('id,updated_at').single();if(r.error)throw r.error;
         saved={...t,...r.data};
       }
       rows=[saved,...rows.filter(y=>y.id!==edit)];
       if(demo){app.DS.marketNotes=rows;app.dsave()}
       week=monday(t.date);edit='';if(valid())draw('Gözlem kaydedildi.');
     }catch{note('Kayıt tamamlanamadı. Güncel verileri ve yetkinizi kontrol edin.')}finally{busy=root.inert=false}
   };
   draw();
 }
 (window.CALFA_DASH_EXT||=[]).push(app=>{
   const original=app.V.arastirma;
   app.V.arastirma=()=>{
     const id=crypto.randomUUID();
     queueMicrotask(()=>{const root=app.view.querySelector('[data-intel="'+id+'"]');if(root)mount(app,root,true)});
     return original()+'<div data-intel="'+id+'"></div>';
   };
 });
 document.addEventListener('DOMContentLoaded',()=>{
   const app=window.CALFA_PANEL;if(!app)return;
   const original=app.VIEWS.arastirma;
   app.VIEWS.arastirma=async()=>{
     const store=app.S.store;
     await original();
     if(!store||app.S.store!==store||!app.view.querySelector('#pa')||app.view.querySelector('[data-intel]'))return;
     const root=document.createElement('div');root.dataset.intel='';app.view.append(root);mount(app,root,false,store);
   };
 });
})();
