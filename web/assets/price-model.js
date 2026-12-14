(()=>{
 const tl=n=>n==null?'—':n.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
 const pct=n=>n==null?'—':'%'+(n*100).toLocaleString('tr-TR',{maximumFractionDigits:2});
 const fields=[
 ['price','Liste fiyatı (TL)',.01,100000000],['discount','İndirim (%)',0,100],['cost','Ürün maliyeti (TL)',0,100000000],
 ['commission','Komisyon (%)',0,100],['cargo','Kargo (TL)',0,1000000],['other','Diğer birim gider (TL)',0,1000000],
 ['vat','KDV (%)',0,100],['ads','Dönem reklam bütçesi (TL)',0,100000000],['units','Satış adedi',0,1000000]];
 const samples=[[500,0,220,15,50,5,20,2000,100],[500,10,220,15,50,5,20,3000,135],[540,0,220,15,50,5,20,1500,90]];
 const names=['Mevcut','Senaryo A','Senaryo B'];
 function calc(x,profit){
   const price=Math.round(x.price*(100-x.discount))/100,kom=price*x.commission/100;
   const vat=price*x.vat/(100+x.vat)-(x.cost*x.vat/(100+x.vat)+(kom+x.cargo+x.other)*20/120);
   const unit=profit?profit({...x,price}).net:price-x.cost-kom-x.cargo-x.other-vat;
   const revenue=price*x.units,net=unit*x.units-x.ads;
   return {price,unit,revenue,net,margin:revenue?net/revenue:null,ads:x.ads,units:x.units,kom:kom*x.units,shipping:x.cargo*x.units,vat:vat*x.units};
 }
 function required(x,target){
   const need=x.ads+target;
   return need<=0?0:x.unit>1e-8?Math.ceil(need/x.unit-1e-9):null;
 }
 function render(root,app,demo){
   root.className='crm';root.style.scrollMarginTop='80px';
   const key='calfa:price-model:v1:'+(demo?'demo':app.S.store.id);
   const saved=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
   const initial=saved();
   root.innerHTML='<section><h2>Fiyat senaryoları</h2><p>Aynı ürün ve dönem için üç seçeneği karşılaştır. Satış adedi senin tahminindir. Mağaza fiyatları değişmez.</p><div class="row"><button data-copy="1">Mevcudu A’ya kopyala</button><button data-copy="2">Mevcudu B’ye kopyala</button><button data-example>Örneği yükle</button></div><form><div style="overflow-x:auto"><table style="width:100%;border-spacing:8px;text-align:left"><thead><tr><th>Değişken</th>'+names.map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'+
   fields.map(([k,label,min,max])=>'<tr><th scope="row">'+label+'</th>'+names.map((n,i)=>'<td><input style="min-width:91px;width:100%;box-sizing:border-box" aria-label="'+n+' '+label+'" type="number" required name="'+k+i+'" min="'+min+'" max="'+max+'" step="'+(k==='units'?1:.01)+'"></td>').join('')+'</tr>').join('')+'</tbody><tbody data-results></tbody></table></div><p role="status"></p><button class="primary">Bu tarayıcıya kaydet</button></form><details><summary style="cursor:pointer">Hesaplama ve varsayımlar</summary><p>Fiyat ve birim giderler KDV dahil girilir. Ürün ve maliyete seçilen oran, komisyon, kargo ve diğer giderlere Calfa kâr hesabındaki %20 varsayımı uygulanır. Reklam bütçesi dönem toplamından bir kez düşülür, ayrıca KDV ayrıştırılmaz. İade, gelir vergisi ve girilmeyen sabit giderler hariçtir.</p><p>Başabaş adedi reklamı karşılayan en düşük satış miktarıdır. Mevcut kârı yakalamak için gereken adet, mevcut sonuç negatifse sıfır kârı hedefler. Çizgi, sonucun tanımsız veya hedefin ulaşılamaz olduğunu gösterir.</p></details></section>';
   const f=root.querySelector('form'),out=root.querySelector('[data-results]'),note=root.querySelector('[role=status]');
   const get=i=>Object.fromEntries(fields.map(([k])=>[k,f.elements[k+i].valueAsNumber]));
   const put=(i,values)=>fields.forEach(([k],j)=>f.elements[k+i].value=values[j]??'');
   const update=()=>{
     if(!f.checkValidity()){out.innerHTML='';note.textContent='Tüm alanları geçerli değerlerle doldur.';return}
     const a=names.map((_,i)=>calc(get(i),demo?null:app.profit)),base=a[0],best=Math.max(...a.map(x=>Math.round(x.net*100)));
     const lines=[['İndirimli fiyat',x=>tl(x.price)],['Birim kâr · reklam öncesi',x=>tl(x.unit)],['Ciro',x=>tl(x.revenue)],['Toplam komisyon',x=>tl(x.kom)],['Toplam kargo',x=>tl(x.shipping)],['KDV farkı',x=>tl(x.vat)],['Reklam sonrası kâr',x=>tl(x.net)],['Mevcuda göre fark',x=>tl(x.net-base.net)],['Kâr marjı',x=>pct(x.margin)],['Başabaş adedi',x=>required(x,0)??'—'],['Mevcut kârı yakalama adedi',x=>required(x,Math.max(0,base.net))??'—']];
     out.innerHTML=lines.map(([label,fn],j)=>'<tr><th scope="row">'+label+'</th>'+a.map(x=>'<td style="padding:8px 4px;white-space:nowrap;'+(j===6?'font-weight:800;background:'+(x.net<0?'#e35a5a26':Math.round(x.net*100)===best?'#22af7033':'#8881'):'')+'">'+fn(x)+'</td>').join('')+'</tr>').join('');
     const choices=names.filter((_,i)=>Math.round(a[i].net*100)===best).join(', ');
     note.textContent=(best<0?'Üç seçenek de zararda. En düşük zarar':'En yüksek dönem sonucu')+' · '+choices+' · '+tl(best/100);
   };
   function load(v){names.forEach((_,i)=>put(i,v[i]));update()}
   load(Array.isArray(initial)&&initial.length===3&&initial.every(r=>Array.isArray(r)&&r.length===fields.length)?initial:samples);
   note.textContent+=(initial?' · Kayıtlı değerler':' · Örnek değerler');
   f.oninput=update;
   f.onsubmit=e=>{e.preventDefault();try{localStorage.setItem(key,JSON.stringify(names.map((_,i)=>Object.values(get(i)))));update();note.textContent+=' · Bu tarayıcıya kaydedildi.'}catch{note.textContent='Tarayıcıya kaydedilemedi.'}};
   root.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.copy){put(+b.dataset.copy,Object.values(get(0)));update()}if(b.hasAttribute('data-example'))load(samples)};
 }
 (window.CALFA_DASH_EXT||=[]).push(app=>{
   const a=document.querySelector('.sb-nav a[data-v="kampanya"]');
   if(a&&!document.querySelector('.sb-nav a[data-v="simule"]')){
     const link=a.cloneNode(true);link.dataset.v='simule';link.href='#simule';link.querySelector('span').textContent='Fiyat Simülatörü';a.before(link);
   }
   app.V.simule=()=>{
     const id=crypto.randomUUID();
     queueMicrotask(()=>{const root=app.view.querySelector('[data-model="'+id+'"]');if(root)render(root,app,true)});
     return '<div class="vh"><div><h1>Fiyat Simülatörü</h1><p>Ya şöyle olursa?</p></div></div><div data-model="'+id+'"></div>';
   };
 });
 document.addEventListener('DOMContentLoaded',()=>{
   const app=window.CALFA_PANEL;if(!app)return;
   const original=app.VIEWS.simule;
   app.VIEWS.simule=async()=>{
     const store=app.S.store,pending=original(),form=app.view.querySelector('#f-sim');
     if(store&&form){
       const root=document.createElement('div');form.closest('section').before(root);render(root,app,false);
     }
     return pending;
   };
 });
})();