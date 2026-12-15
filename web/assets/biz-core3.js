// Calfa temel araçlar, üçüncü grup: Nakit Takvimi, Desi Düşürücü, Ölü Stok Eritici. Yan etkisiz hesaplar.
// Panel, demo ve testler aynı kodu kullanır. Tutar, tarih ve ölçü burada kuralla hesaplanır; tahmin yapılmaz.
(function (g) {
  const num = (v) => { if (typeof v === 'number') return isFinite(v) ? v : 0; let s = String(v ?? '').trim().replace(/\s|TL|₺/gi, ''); if (!s) return 0;
    if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); else s = s.replace(/,/g, '');
    const n = parseFloat(s); return isFinite(n) ? n : 0; };
  const r2 = (n) => Math.round(n * 100) / 100;
  const DAY = 864e5;
  const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const gun = (s) => { const [, m, d] = String(s).split('-').map(Number); return `${d} ${AY[m - 1]}`; };
  const tl = (x) => Math.round(x).toLocaleString('tr-TR') + ' TL';
  const iso = (d) => { const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const addMonths = (s, n) => { const d = new Date(s + 'T12:00:00'); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return iso(d); };

  // ---------- Nakit Takvimi ----------
  // Girişler (hakediş ödemeleri) ve çıkışlar (tedarikçi, reklam, kira; tekrarlı olabilir) gün gün işlenir.
  // Sonuç: her günün kapanış bakiyesi, ilk eksiye düştüğü gün, en düşük bakiye ve o güne kadar bulunması gereken tutar.
  function cashCompare(plan,settings){
    const {sales,change,expense,delay,staff,first,exclude}=settings;
    const original=cashCalendar({...plan,days:90});
    const simulate=stress=>{
      const monthly=Math.round(sales*100*(stress?1+change/100:1));
      const inflows=[],outflows=[];
      let late=0,skipped=0;
      const receive=(date,amount)=>{
        if(!amount)return;
        const due=stress?addDays(date,delay):date;
        if(due>original.end)late+=amount;
        else inflows.push({date:due,amount});
      };
      for(const e of original.events){
        if(e.amount<0)outflows.push({date:e.date,amount:r2(-e.amount*(stress?1+expense/100:1))});
        else if(stress&&exclude&&!e.sure)skipped+=e.amount;
        else receive(e.date,e.amount);
      }
      original.days.forEach((d,i)=>receive(d.date,(Math.round(monthly*(i+1)/30)-Math.round(monthly*i/30))/100));
      if(stress&&staff>0)outflows.push({date:addDays(plan.start,first-1),amount:staff,repeat:'aylik'});
      const result=cashCalendar({cash:plan.cash,start:plan.start,days:90,inflows,outflows});
      return {...result,late:r2(late),skipped:r2(skipped)};
    };
    return {original,base:simulate(false),test:simulate(true)};
  }
  function cashSimulator(plan,demo=false){
    const id='cash-'+crypto.randomUUID();
    const money=n=>n.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
    const date=d=>d?d.split('-').reverse().join('.'):'Yok';
    const definitions=[
      ['sales','Ek satışlardan 30 günlük net tahsilat (TL)',0,100000000,demo?15000:0],
      ['change','Ek satış değişimi (%)',-100,500,demo?-20:0],
      ['expense','Planlı gider değişimi (%)',-100,500,demo?10:0],
      ['delay','Tahsilat gecikmesi (gün)',0,90,demo?7:0],
      ['staff','Yeni personel aylık toplam maliyeti (TL)',0,100000000,0],
      ['first','İlk personel ödemesi (1–90. gün)',1,90,30]
    ];
    queueMicrotask(()=>{
      const root=document.getElementById(id);if(!root)return;
      const inputs=[...root.querySelectorAll('input')],out=root.querySelector('[data-cash-result]');
      function draw(){
        if(inputs.some(x=>!x.validity.valid)){out.textContent='Girişleri kontrol et. Tüm sayısal alanları doldur ve günleri tam sayı olarak gir.';return}
        const v=Object.fromEntries(definitions.map(([k],i)=>[k,inputs[i].valueAsNumber]));
        v.exclude=inputs.at(-1).checked;
        const {original,base,test}=cashCompare(plan,v);
        const table=(labels,rows)=>'<div style="overflow:auto"><table style="width:100%;white-space:nowrap;text-align:left;border-spacing:12px 8px"><thead><tr>'+labels.map(l=>'<th>'+l+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
        const series=[base,test],balances=series.flatMap(r=>r.days.map(d=>d.bal));
        const low=Math.min(0,...balances),high=Math.max(0,...balances),y=n=>Math.round(8+115*(high-n)/(high-low||1));
        const graph='<svg viewBox="0 0 540 135" role="img" aria-label="90 günlük gün sonu bakiyesi. Kesikli çizgi baz plan, düz çizgi senaryo." style="width:100%;max-height:220px"><path d="M3 '+y(0)+'H537" stroke="currentColor" opacity=".3"/>'+
          series.map((r,i)=>'<polyline fill="none" stroke="'+(i?'#16936d':'#9384cc')+'" stroke-width="2.5" '+(i?'':'stroke-dasharray="6 4"')+' points="'+r.days.map((d,j)=>(3+j*6)+','+y(d.bal)).join(' ')+'"/>').join('')+'</svg>';
        out.innerHTML='<div class="call"><b>90. gün kasa · '+money(test.end_bal)+'</b><p>Baz plana göre fark '+money(r2(test.end_bal-base.end_bal))+' · En yüksek açık '+money(test.need)+(test.need?' ('+date(test.min.date)+')':'')+'</p></div>'+
          (v.change&&!v.sales?'<p>Satış değişimini görmek için ek tahsilat gir.</p>':'')+
          table(['Plan','30. gün','60. gün','90. gün','İlk eksi gün','En yüksek açık'],[original,base,test].map((r,i)=>[['Mevcut takvim','Baz plan','Senaryo'][i],...[29,59,89].map(j=>money(r.days[j].bal)),date(r.first_negative),money(r.need)]))+
          '<p>Kesikli mor çizgi baz planı, yeşil çizgi senaryoyu gösterir. Yatay çizgi sıfır bakiyedir.</p>'+graph+
          '<p>'+date(original.start)+' – '+date(original.end)+' · Dönem dışına sarkan tahsilat '+money(test.late)+' · Hariç tutulan belirsiz giriş '+money(test.skipped)+'</p>'+
          '<details><summary style="cursor:pointer">90 günlük döküm</summary>'+table(['Tarih','Baz kasa','Senaryo girişi','Senaryo çıkışı','Senaryo kasası'],test.days.map((d,i)=>[date(d.date),money(base.days[i].bal),money(d.in),money(d.out),money(d.bal)]))+'</details>';
      }
      root.oninput=draw;
      root.querySelector('button').onclick=()=>{definitions.forEach(([k],i)=>inputs[i].value=k==='first'?30:0);inputs.at(-1).checked=false;draw()};
      draw();
    });
    return '<section class="pn-card box" style="padding:20px;margin:18px 0" id="'+id+'"><h2>Finansal Senaryo Simülatörü</h2>'+
      '<p>Mevcut planı 90 güne uzatır. Baz plan, takvime ek satış tahsilatını 30 güne eşit yayarak ekler. Yalnızca takvimde olmayan net tutarı gir. Denemeler kaydedilmez.</p>'+
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:14px;margin:16px 0">'+definitions.map(([k,label,min,max,val])=>'<label style="display:grid;gap:6px">'+label+'<input style="width:100%;padding:9px;border:1px solid var(--line);background:transparent;color:inherit;border-radius:8px" type="number" required min="'+min+'" max="'+max+'" step="'+(['first','delay'].includes(k)?1:0.01)+'" value="'+val+'"></label>').join('')+'</div>'+
      '<label><input type="checkbox"> Belirsiz girişleri senaryodan çıkar</label> <button type="button" class="btn sm" style="cursor:pointer">Senaryoyu sıfırla</button>'+
      '<p>Satış yüzdesi yalnız ek tahsilatı, gecikme tüm girişleri etkiler. Gider değişimi mevcut çıkışlara uygulanır. Yeni personel maliyeti seçilen günden itibaren her ay ayrıca düşülür. Bugün 1. gündür.</p><div data-cash-result></div></section>';
  }
  function cashCalendar(o) {
    const start = o.start || iso(Date.now()), days = Math.max(7, Math.min(180, num(o.days) || 60)), end = addDays(start, days - 1);
    const ev = [];
    const push = (x, sign) => { const amt = Math.abs(num(x.amount)); if (!amt || !x.date) return;
      let d = x.date, k = 0; const rep = x.repeat || '';
      while (d <= end && k < 400) { if (d >= start) ev.push({ date: d, amount: sign * amt, label: x.label || (sign > 0 ? 'Giriş' : 'Çıkış'), kind: sign > 0 ? 'giris' : 'cikis', sure: x.sure !== false });
        k++; if (rep === 'haftalik') d = addDays(x.date, 7 * k); else if (rep === 'aylik') d = addMonths(x.date, k); else break; } };
    (o.inflows || []).forEach((x) => push(x, 1)); (o.outflows || []).forEach((x) => push(x, -1));
    ev.sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);
    let bal = num(o.cash); const daysOut = []; let firstNeg = null, min = { bal, date: start }; let i = 0;
    for (let d = start; d <= end; d = addDays(d, 1)) {
      const todays = []; while (i < ev.length && ev[i].date === d) todays.push(ev[i++]);
      const inn = todays.filter((x) => x.amount > 0).reduce((a, x) => a + x.amount, 0), out = todays.filter((x) => x.amount < 0).reduce((a, x) => a - x.amount, 0);
      bal = r2(bal + inn - out); daysOut.push({ date: d, in: r2(inn), out: r2(out), bal, events: todays });
      if (bal < 0 && !firstNeg) firstNeg = d; if (bal < min.bal) min = { bal, date: d };
    }
    const unsure = ev.filter((x) => !x.sure && x.amount > 0).reduce((a, x) => a + x.amount, 0);
    const tips = [];
    if (firstNeg) { const big = ev.filter((x) => x.amount < 0 && x.date <= firstNeg).sort((a, b) => a.amount - b.amount)[0];
      tips.push(`${gun(firstNeg)} günü kasa eksiye düşüyor; en düşük nokta ${gun(min.date)}, ${tl(-min.bal)} eksik.`);
      if (big) tips.push(`O güne kadarki en büyük çıkış: ${big.label} (${gun(big.date)}, ${tl(-big.amount)}). Bu ödemeyi ertelemek ya da bölmek ilk seçenektir.`); }
    else tips.push(`${days} gün boyunca kasa eksiye düşmüyor. En düşük bakiye ${gun(min.date)} günü ${tl(min.bal)}.`);
    if (unsure > 0) tips.push(`${tl(unsure)} giriş henüz kesin değil (teslim bekleyen siparişler); bunlar gecikirse tablo kötüleşir.`);
    return { start, end, days: daysOut, events: ev, first_negative: firstNeg, min, need: firstNeg ? r2(-min.bal) : 0,
      total_in: r2(ev.filter((x) => x.amount > 0).reduce((a, x) => a + x.amount, 0)), total_out: r2(-ev.filter((x) => x.amount < 0).reduce((a, x) => a + x.amount, 0)), end_bal: bal, tips };
  }

  // Trendyol hakediş satırlarından (settlements) gelecek ödemeler: ödeme tarihine göre toplanır.
  function payoutsFromSettlements(rows, today) {
    const t = today || iso(Date.now()); const by = {};
    for (const r of rows || []) { if (!r.payment_date) continue; const d = iso(r.payment_date); if (d < t) continue;
      by[d] = (by[d] || 0) + num(r.credit) - num(r.debt); }
    return Object.entries(by).filter(([, v]) => v > 0).sort().map(([date, amount]) => ({ date, amount: r2(amount), label: 'Trendyol hakedişi', sure: true }));
  }

  // ---------- Desi Düşürücü ----------
  // Desi = en x boy x yükseklik (cm) / bölen (varsayılan 3000). Kargo ücreti, ağırlık ile desiden büyük olana göre alınır.
  const desiOf = (w, l, h, div = 3000) => r2((num(w) * num(l) * num(h)) / (num(div) || 3000));
  const billable = (desi, kg) => Math.max(Math.ceil(desi), Math.ceil(num(kg) || 0), 1);
  function priceFor(units, table) { const t = (table || []).map((r) => ({ max: num(r.max), price: num(r.price) })).filter((r) => r.max > 0).sort((a, b) => a.max - b.max);
    if (!t.length) return null; const row = t.find((r) => units <= r.max); if (row) return row.price;
    const last = t[t.length - 1], prev = t[t.length - 2]; const step = prev ? (last.price - prev.price) / Math.max(1, last.max - prev.max) : last.price / last.max;
    return r2(last.price + step * (units - last.max)); }
  // Ürün kutuya her yönde sığıyor mu (pay: her kenara eklenen dolgu payı, cm).
  function fits(item, box, pad = 1) { const a = [num(item.w), num(item.l), num(item.h)].map((x) => x + 2 * pad).sort((x, y) => x - y); const b = [num(box.w), num(box.l), num(box.h)].sort((x, y) => x - y);
    return a.every((x, i) => x <= b[i]); }
  function boxFit(item, boxes, o = {}) {
    const div = num(o.divisor) || 3000, pad = o.pad == null ? 1 : num(o.pad), table = o.rates || [], monthly = num(item.monthly);
    const res = (boxes || []).filter((b) => num(b.w) && num(b.l) && num(b.h)).map((b) => { const ds = desiOf(b.w, b.l, b.h, div); const units = billable(ds, num(item.kg) + num(b.kg));
      const ship = priceFor(units, table); const fit = fits(item, b, pad); return { name: b.name || `${b.w}x${b.l}x${b.h}`, w: num(b.w), l: num(b.l), h: num(b.h), desi: ds, units, ship, box_cost: num(b.cost), total: ship == null ? null : r2(ship + num(b.cost)), fit }; });
    const ok = res.filter((x) => x.fit && x.total != null).sort((a, b) => a.total - b.total || a.desi - b.desi);
    const cur = res.find((x) => o.current && x.name === o.current) || null; const best = ok[0] || null;
    const save = cur && best && cur.total != null ? r2(cur.total - best.total) : 0;
    const warn = []; if (!table.length) warn.push('Kargo fiyat tablosu girilmedi; yalnızca desi karşılaştırılır.');
    if (!ok.length) warn.push('Ürün hiçbir kutuya sığmıyor; ölçüleri ve dolgu payını kontrol et.');
    if (cur && !cur.fit) warn.push(`Şu an kullanılan kutu (${cur.name}) ölçüye göre sığmıyor görünüyor; ölçüleri kontrol et.`);
    const own = desiOf(item.w, item.l, item.h, div);
    return { boxes: res, best, current: cur, save_per_order: save > 0 ? save : 0, save_monthly: save > 0 ? r2(save * monthly) : 0, save_yearly: save > 0 ? r2(save * monthly * 12) : 0, product_desi: own, warn };
  }

  // ---------- Ölü Stok Eritici ----------
  // Satmayan (son N günde satışı yok) ve yavaş (stok > 180 günlük satış) ürünler; bağlı para ve aylık tutma maliyeti.
  // Öneri kuralı: zarar etmeden indirim payı varsa indirim, yoksa çok satanla set, o da yoksa maliyetine eritme.
  function deadStock(items, o = {}) {
    const days = num(o.days) || 60, hold = o.hold_pct == null ? 2 : num(o.hold_pct), slowDays = num(o.slow_days) || 180, today = o.today || iso(Date.now());
    const list = (items || []).map((x) => ({ code: x.code || x.barcode || '', name: x.name || x.title || '', stock: num(x.stock), cost: num(x.cost), price: num(x.price), comm: x.comm == null || x.comm === '' ? 15 : num(x.comm), sold30: num(x.sold30), sold90: num(x.sold90), last: x.last || null }));
    const best = [...list].filter((x) => x.sold30 > 0).sort((a, b) => b.sold30 - a.sold30)[0] || null;
    const out = [];
    for (const x of list) { if (x.stock <= 0) continue;
      const since = x.last ? Math.floor((new Date(today + 'T12:00:00') - new Date(String(x.last).slice(0, 10) + 'T12:00:00')) / DAY) : null;
      const dead = x.sold90 === 0 ? (since == null || since >= days) : since != null && since >= days;
      const rate = x.sold90 / 90; const cover = rate > 0 ? Math.round(x.stock / rate) : null; const slow = !dead && cover != null && cover > slowDays;
      if (!dead && !slow) continue;
      const tied = r2(x.stock * x.cost), holdM = r2(tied * hold / 100);
      const floor = x.cost > 0 && x.comm < 100 ? r2(x.cost / (1 - x.comm / 100)) : 0; const room = x.price > 0 && floor > 0 ? (x.price - floor) / x.price : 0;
      let act, text, newPrice = null;
      if (x.cost <= 0) { act = 'maliyet'; text = 'Maliyet girilmemiş; önce maliyeti yaz, sonra öneri çıkar.'; }
      else if (room >= 0.1) { newPrice = Math.ceil(Math.max(floor * 1.03, x.price * (1 - Math.min(0.3, room - 0.03)))); act = 'indirim'; text = `Fiyatı ${newPrice.toLocaleString('tr-TR')} TL'ye çek: komisyon sonrası maliyetin üstünde kalır (taban ${floor.toLocaleString('tr-TR')} TL).`; }
      else if (best && best.code !== x.code) { act = 'set'; text = `${best.name} ile set yap: çok satanın trafiği bu ürünü de taşır.`; }
      else { act = 'eritme'; newPrice = floor ? Math.ceil(floor) : null; text = 'İndirim payı yok: maliyetine sat ya da kampanyaya koy; tutma maliyeti her ay büyüyor.'; }
      out.push({ ...x, state: dead ? 'olu' : 'yavas', since, cover, tied, hold_month: holdM, floor, room: r2(room * 100), act, text, new_price: newPrice });
    }
    out.sort((a, b) => b.tied - a.tied);
    const tied = r2(out.reduce((a, x) => a + x.tied, 0));
    return { items: out, dead: out.filter((x) => x.state === 'olu').length, slow: out.filter((x) => x.state === 'yavas').length, tied, hold_month: r2(tied * hold / 100), hold_year: r2(tied * hold / 100 * 12), best: best ? best.name : null };
  }


  // ---------- Set Önerici ----------
  // Aynı siparişte birlikte alınan ürün çiftleri. Destek: birlikte geçtiği sipariş sayısı. Lift > 1: tesadüften sık.
  // Set fiyatı: iki fiyatın toplamından indirim; komisyon sonrası iki maliyetin altına inmez.
  function bundlePairs(lines, items, o = {}) {
    const minN = num(o.min) || 3, disc = o.disc == null ? 10 : num(o.disc), comm = o.comm == null ? 15 : num(o.comm);
    const margin=num(o.margin), extra=num(o.extra);
    const byOrder=new Map();
    for(const l of lines||[]){
      if(!l.order||!l.code)continue;
      if(!byOrder.has(l.order))byOrder.set(l.order,new Set());
      byOrder.get(l.order).add(l.code);
    }
    const orders=[...byOrder.values()], N=orders.length,cnt=Object.create(null),pair=Object.create(null);
    for(const set of orders){
      const a=[...set].sort();
      a.forEach(c=>cnt[c]=(cnt[c]||0)+1);
      for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
        const key=JSON.stringify([a[i],a[j]]);
        pair[key]=(pair[key]||0)+1;
      }
    }
    const I = Object.fromEntries((items || []).map((x) => [x.code, {...x,name:x.name||x.code}]));
    const out = [];
    for (const [k, n] of Object.entries(pair)) { if (n < minN) continue; const [a, b] = JSON.parse(k); const A = I[a] || { code: a, name: a }, Bx = I[b] || { code: b, name: b };
      const lift = N ? r2((n / N) / ((cnt[a] / N) * (cnt[b] / N))) : 0; const pa = num(A.price), pb = num(Bx.price), ca = num(A.cost), cb = num(Bx.cost);
      const sum=r2(pa+pb),cost=r2(ca+cb+extra);
      let note='';
      if(!(pa>0&&pb>0&&ca>0&&cb>0))note='İki ürünün de fiyat ve maliyeti gerekli.';
      else if(minN<1||disc<0||disc>=100||comm<0||margin<0||extra<0||comm+margin>=100||o.invalid)
        note='Tutarları kontrol et. Komisyon ve marj toplamı %100 altında olmalı.';
      const floor=note?null:Math.ceil(cost*100/(1-(comm+margin)/100)-1e-7)/100;
      if(floor>sum)note='Ayrı satış toplamında bile hedef marj sağlanmıyor.';
      const canSell=!note;
      const calc=d=>{
        const price=r2(sum*(1-d/100)),profit=r2(price*(1-comm/100)-cost);
        return {d,price,profit,ok:price>=floor};
      };
      const scenarios=floor==null?[]:[...new Set([0,5,10,15,disc])].sort((a,b)=>a-b).map(calc);
      const price=canSell?Math.max(floor,calc(disc).price):null;
      const profit=canSell?r2(price*(1-comm/100)-cost):null;
      if(canSell&&price>calc(disc).price)note='İndirim hedef marja göre sınırlandı.';
      const actual=canSell?r2(100*(sum-price)/sum):null;
      const pitch=price==null?'':price<sum?
        A.name+' ve '+Bx.name+' birlikte '+price.toLocaleString('tr-TR')+' TL. Ayrı alıma göre '+r2(sum-price).toLocaleString('tr-TR')+' TL avantaj.':
        A.name+' ve '+Bx.name+' tek pakette '+price.toLocaleString('tr-TR')+' TL.';
      out.push({a:A,b:Bx,together:n,share_a:r2(n/cnt[a]*100),share_b:r2(n/cnt[b]*100),lift,sum,price,floor,profit,note,actual,scenarios,pitch,
        title: `${A.name} + ${Bx.name} seti` }); }
    out.sort((x, y) => y.together - x.together || y.lift - x.lift);
    return { orders: N, multi: orders.filter((s) => s.size > 1).length, pairs: out };
  }

  function bundlePreview(x,esc,tl){
    if(!x.scenarios.length)return '—';
    return `<details><summary style="cursor:pointer">İndirimleri karşılaştır</summary>
      <div style="min-width:215px;white-space:normal;padding:10px 0;line-height:1.6">
      <b>En düşük fiyat ${tl(x.floor)}</b><br>Birlikte alınma gücü ${x.lift}×
      ${x.scenarios.map(v=>`<p>%${v.d} · ${tl(v.price)}<br>Katkı ${tl(v.profit)} · ${v.ok?'Hedefe uygun':'Hedefin altında'}</p>`).join('')}
      ${x.pitch?'<b>Kampanya taslağı · %'+x.actual+'</b><p>'+esc(x.pitch)+'</p>':''}</div></details>`;
  }

  // ---------- Lansman Planı ----------
  // Yeni ürünün ilk 30 günü: başlangıç fiyatı (rakip medyanının biraz altı, taban üstü), 15. günden hedef fiyat, günlük reklam ve gün gün iş listesi.
  function launchPlan(o) {
    const cost = num(o.cost), comm = o.comm == null ? 15 : num(o.comm), margin = o.margin == null ? 20 : num(o.margin), start = o.start || iso(Date.now());
    const comp = (o.comp || []).map(num).filter((x) => x > 0).sort((a, b) => a - b);
    const med = comp.length ? (comp.length % 2 ? comp[(comp.length - 1) / 2] : (comp[comp.length / 2 - 1] + comp[comp.length / 2]) / 2) : 0;
    const floor = cost > 0 && comm < 100 ? r2(cost / (1 - comm / 100)) : 0;
    const target = cost > 0 && comm + margin < 100 ? Math.ceil(cost / (1 - (comm + margin) / 100)) : 0;
    let intro = med ? Math.floor(med * 0.95) : target; const warn = [];
    if (floor && intro < floor) { intro = Math.ceil(floor * 1.02); warn.push('Rakiplerin altına inmek zarara sokuyor; başlangıç fiyatı tabanın hemen üstünde.'); }
    let after = med ? Math.max(target, Math.floor(med)) : target; if (med && target > med * 1.15) { after = Math.floor(med * 1.1); warn.push(`Hedef marjla fiyat (${target} TL) rakip ortasının çok üstünde; ikinci dönem ${after} TL önerildi, marj hedefin altında kalır.`); }
    if (!comp.length) warn.push('Rakip fiyatı girilmedi; başlangıç fiyatı hedef fiyattır.');
    const budget = num(o.budget); const ad = budget ? [{ from: 1, to: 7, daily: r2(budget * 0.4 / 7) }, { from: 8, to: 21, daily: r2(budget * 0.4 / 14) }, { from: 22, to: 30, daily: r2(budget * 0.2 / 9) }] : [];
    const T = [[1, 'İlan kontrolü: başlık, 8 görsel, beden/ölçü tablosu, anahtar kelimeler'], [1, `Başlangıç fiyatı ${intro} TL`], [2, 'İlk soruları aynı gün cevapla; cevapları Onaylı SSS\'ye ekle'],
      [3, 'İlk 10 siparişi aynı gün kargola: geç kargo puanı ilk haftada belirleyici'], [5, 'İlk siparişlere teşekkür ve yorum ricası notu (pakete kart)'], [7, 'İlk hafta: görüntülenme, sepete ekleme, satış. Dönüşüm düşükse görsel ve fiyatı gözden geçir'],
      [10, 'İade nedeni varsa ilanı düzelt (ölçü, renk, malzeme)'], [15, `Fiyatı ${after || intro} TL'ye çıkar (ilk yorumlar geldiyse)`], [21, 'Reklamı en iyi dönüşen kelimelerde bırak, kalanını kapat'], [30, 'Değerlendir: net kâr, yorum puanı, iade oranı. Devam, kampanya ya da ölü stok kararı']];
    const days = T.map(([d, t]) => ({ day: d, date: addDays(start, d - 1), task: t }));
    const unitIntro = intro && comm < 100 ? r2(intro * (1 - comm / 100) - cost) : null, unitAfter = after && comm < 100 ? r2(after * (1 - comm / 100) - cost) : null;
    return { median: med, floor, target, intro, after: after || intro, unit_intro: unitIntro, unit_after: unitAfter, ad, days, warn };
  }

  // ---------- Fiyat Deneyi ----------
  // İki fiyat dönemini günlük kâra göre karşılaştırır. Her dönemde en az 7 gün ve 20 satış yoksa sonuç "henüz erken".
  function priceTest(o) {
    const cost = num(o.cost), comm = o.comm == null ? 15 : num(o.comm);
    const per = (x) => { const price = num(x.price), units = num(x.units), days = Math.max(1, num(x.days)); const unit = r2(price * (1 - comm / 100) - cost);
      return { price, units, days, unit, per_day_units: r2(units / days), per_day_profit: r2(unit * units / days) }; };
    const A = per(o.a || {}), Bv = per(o.b || {});
    const enough = A.days >= 7 && Bv.days >= 7 && A.units >= 20 && Bv.units >= 20;
    const win = A.per_day_profit === Bv.per_day_profit ? null : A.per_day_profit > Bv.per_day_profit ? 'A' : 'B';
    const diff = r2(Math.abs(A.per_day_profit - Bv.per_day_profit)); const rel = Math.max(A.per_day_profit, Bv.per_day_profit) ? r2(diff / Math.max(Math.abs(A.per_day_profit), Math.abs(Bv.per_day_profit)) * 100) : 0;
    let text;
    if (!enough) text = 'Henüz erken: her fiyatta en az 7 gün ve 20 satış gerekiyor.';
    else if (rel < 10) text = `Fark küçük (%${rel}); iki fiyat da aynı kârı bırakıyor. Yüksek olan fiyatta kalmak stok ve iade açısından daha az risklidir.`;
    else text = `${win} fiyatı günde ${diff.toLocaleString('tr-TR')} TL daha fazla kâr bırakıyor; ayda yaklaşık ${Math.round(diff * 30).toLocaleString('tr-TR')} TL.`;
    if (A.unit <= 0 || Bv.unit <= 0) text += ' Uyarı: fiyatlardan biri komisyon sonrası zarar ediyor.';
    return { a: A, b: Bv, enough, winner: enough && rel >= 10 ? win : null, diff_day: diff, diff_month: r2(diff * 30), rel, text };
  }
  // Deney takvimi: haftalar dönüşümlü A ve B (gün etkisini dengeler).
  function testSchedule(start, weeks = 4) { const w = Math.max(2, Math.min(8, num(weeks) || 4)); return Array.from({ length: w }, (_, i) => ({ from: addDays(start, i * 7), to: addDays(start, i * 7 + 6), arm: i % 2 ? 'B' : 'A' })); }
  // Sipariş satırlarından dönem satışı: takvimdeki her kolun günlerine düşen adet.
  function armUnits(lines, code, sched) { const r = { A: { units: 0, days: 0 }, B: { units: 0, days: 0 } }; const today = iso(Date.now());
    for (const s of sched) { if (s.from > today) continue; const to = s.to < today ? s.to : today; r[s.arm].days += Math.round((new Date(to + 'T12:00:00') - new Date(s.from + 'T12:00:00')) / DAY) + 1;
      for (const l of lines || []) { const d = iso(l.order_date || l.date); if (l.barcode === code && d >= s.from && d <= to) r[s.arm].units += num(l.qty) || 1; } }
    return r; }
  g.CALFA_BIZ3 = { num, r2, iso, addDays, addMonths, gun, cashCalendar, cashCompare, cashSimulator, payoutsFromSettlements, desiOf, billable, priceFor, fits, boxFit, deadStock, bundlePairs, bundlePreview, launchPlan, priceTest, testSchedule, armUnits };
})(typeof window !== 'undefined' ? window : globalThis);
