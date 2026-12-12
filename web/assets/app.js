{
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const $ = (s, r = document) => r.querySelector(s);

  // nav + mega menu
  const nav = $('.nav'), mega = $('#mega'), mb = $('.mega-btn');
  const setMega = open => { if (!mega) return; mega.classList.toggle('open', open); mb.setAttribute('aria-expanded', open); };
  if (mb) {
    mb.addEventListener('click', () => setMega(!mega.classList.contains('open')));
    let t;
    const fine = matchMedia('(hover: hover) and (min-width: 901px)');
    [mb, mega].forEach(el => {
      el.addEventListener('mouseenter', () => { if (fine.matches) { clearTimeout(t); setMega(true); } });
      el.addEventListener('mouseleave', () => { if (fine.matches) t = setTimeout(() => setMega(false), 180); });
    });
    document.addEventListener('click', e => { if (!e.target.closest('.nav-bar')) setMega(false); });
  }
  // mega: iki bölmeli menü (masaüstünde üzerine gelince, telefonda dokununca açılır)
  if (mega) {
    const tabs = [...mega.querySelectorAll('.mg-tab')], panes = [...mega.querySelectorAll('.mg-pane')];
    const wide = matchMedia('(min-width: 901px)');
    const act = (k, toggle) => { tabs.forEach((t, i) => { const on = toggle && !wide.matches ? (i === k && !t.classList.contains('on')) : i === k; t.classList.toggle('on', on); t.setAttribute('aria-expanded', on); panes[i].classList.toggle('on', on); }); };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => act(k, true));
      let ht; // fare grubun üzerinde kısa süre durunca değişir; çapraz geçişte öbür gruplar açılmaz
      t.addEventListener('mouseenter', () => { if (!wide.matches) return; clearTimeout(ht); ht = setTimeout(() => act(k), 130); });
      t.addEventListener('mouseleave', () => clearTimeout(ht));
      t.addEventListener('focus', () => { if (wide.matches) act(k); });
    });
    const sync = () => { if (!wide.matches) act(-1); else if (!tabs.some((t) => t.classList.contains('on'))) act(0); };
    sync(); wide.addEventListener('change', sync);
  }
  // ürünler sayfası: grup sekmeleri (#g-3 yalnızca o grubu gösterir)
  const pdTabs = document.querySelector('.pd-tabs');
  if (pdTabs) {
    const secs = [...document.querySelectorAll('.pd-sec')];
    const apply = (scroll) => {
      const h = location.hash; let g = 'all';
      const m = h.match(/^#g-(\d+)$/); if (m) g = m[1];
      else { const gm = h.match(/^#grp-(\d+)$/); if (gm) g = gm[1]; }
      secs.forEach((s) => { s.hidden = g !== 'all' && s.dataset.g !== g; });
      pdTabs.querySelectorAll('a').forEach((a) => a.dataset.g === g ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      if (scroll && (g !== 'all' || h === '#hepsi')) requestAnimationFrame(() => pdTabs.scrollIntoView({ block: 'start' }));
      else if (h && g === 'all' && h !== '#hepsi') { const t = document.getElementById(h.slice(1)); if (t) requestAnimationFrame(() => t.scrollIntoView({ block: 'start' })); }
    };
    apply(true); addEventListener('hashchange', () => apply(true));
  }
  // ana sayfa: işletme aracı sekmeleri
  document.querySelectorAll('.hx-tab').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.k; document.querySelectorAll('.hx-tab').forEach((x) => x.setAttribute('aria-pressed', x === b));
    document.querySelectorAll('.hx-grid').forEach((g) => { g.hidden = g.dataset.k !== k; });
  }));
  const menu = $('.menu-btn');
  const setMenu = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); const l = menu.querySelector('.mb-t'); if (l) l.textContent = o ? 'Kapat' : 'Menü'; menu.setAttribute('aria-label', o ? 'Menüyü kapat' : 'Menüyü aç'); document.documentElement.classList.toggle('m-lock', o); if (o) { const p = document.getElementById('m-panel'); if (p) p.scrollTop = 0; } };
  if (menu) {
    menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
    const sh = document.querySelector('.m-shade'); if (sh) sh.addEventListener('click', () => setMenu(false));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#m-panel a'); if (a && nav.classList.contains('open')) setTimeout(() => setMenu(false), 60); });
    matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  }

  // search palette
  const pal = $('#pal'), palIn = $('#pal-in'), palList = $('#pal-list');
  const PAGES = [['Fiyatlar','fiyatlar.html','Paketler ve sınırlar','paket ücret abonelik deneme'],['Sık sorulanlar','fiyatlar.html#sss','API, iptal, sınırlar','sss soru iptal api'],['Demoyu incele','dashboard.html#demo','Örnek mağaza ile panele göz at','demo örnek dene'],['Kaydol','kaydol.html','Hesap oluştur','üye ol kayıt hesap'],['Giriş yap','giris.html','Panele gir','giriş oturum şifre'],['Panel','panel.html','Satıcı paneli','dashboard pano']];
  const ITEMS = (window.CALFA_CATALOG || []).map(x => [x.n, x.p || 'panel.html#' + x.v, x.d, x.g + ' ' + (x.k || ''), x.g]).concat(PAGES.map(x => [x[0], x[1], x[2], x[3], 'Sayfalar']));
  const norm = s => String(s).toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const HAY = ITEMS.map(x => norm(x[0] + ' ' + x[2] + ' ' + x[3]));
  const NAME = ITEMS.map(x => norm(x[0]));
  let sel = 0;
  const renderPal = () => {
    const ws = norm(palIn.value).split(/\s+/).filter(Boolean);
    let r = ITEMS.map((x, i) => [x, i]).filter(([, i]) => ws.every(w => HAY[i].includes(w)));
    if (ws.length) r.sort((A, B) => (NAME[B[1]].includes(ws[0]) ? 1 : 0) - (NAME[A[1]].includes(ws[0]) ? 1 : 0));
    r = r.map(([x]) => x);
    sel = Math.min(sel, Math.max(r.length - 1, 0));
    let g = '';
    palList.innerHTML = r.length ? r.map((x, i) => { const h = !ws.length && x[4] !== g ? `<li class="pal-g">${esc(g = x[4])}</li>` : ''; return `${h}<li><a href="${x[1]}"${i === sel ? ' class="sel"' : ''}>${esc(x[0])}<span>${esc(x[2])}</span></a></li>`; }).join('') : '<li class="note" style="padding:10px 12px">Sonuç yok. Başka bir kelime dene.</li>';
    const s = palList.querySelector('.sel'); if (s) s.scrollIntoView({block: 'nearest'});
  };
  const openPal = () => { pal.hidden = false; palIn.value = ''; sel = 0; renderPal(); palIn.focus(); };
  const closePal = () => { pal.hidden = true; };
  if (pal) {
    $('#open-pal').addEventListener('click', openPal);
    palIn.addEventListener('input', () => { sel = 0; renderPal(); });
    pal.addEventListener('click', e => { if (e.target === pal) closePal(); });
    addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? openPal() : closePal(); }
      if (pal.hidden) { if (e.key === 'Escape') setMega(false); return; }
      if (e.key === 'Escape') closePal();
      const links = palList.querySelectorAll('a');
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, links.length - 1); renderPal(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); renderPal(); }
      if (e.key === 'Enter' && links[sel]) { e.preventDefault(); location.href = links[sel].href; closePal(); }
    });
  }

  // reveal + timeline
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.querySelectorAll('.tl-fill').forEach(f => f.style.transform = `scaleX(${f.dataset.to})`);
    io.unobserve(e.target);
  }), {threshold: .2});
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // hero card: tabs + question loop
  const hc = $('#hcard');
  if (hc) {
    const tabs = [...hc.querySelectorAll('.demo-tab')], views = [...hc.querySelectorAll('.dv')];
    let cur = 0, hold = false, cycleDone = 0;
    const show = i => {
      cur = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === cur); t.tabIndex = k === cur ? 0 : -1; });
      views.forEach((v, k) => { v.hidden = k !== cur; v.classList.toggle('on', k === cur); });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { hold = true; show(i); });
      t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); hold = true; show(cur + (e.key === 'ArrowRight' ? 1 : -1)); tabs[cur].focus(); } });
    });
    hc.addEventListener('mouseenter', () => hold = true);
    hc.addEventListener('mouseleave', () => hold = false);
    const items = [
      {p:'Keten gömlek, bej', q:'1.78 boyum 75 kilo, hangi bedeni almalıyım?', a:'Merhaba! Beden tablomuza göre 1.78 boy ve 75 kilo için L beden öneriyoruz. L bedenin göğüs genişliği 112 cm, boyu 76 cm. Daha bol durmasını istersen XL alabilirsin.', s:'İlan, beden tablosu'},
      {p:'Ranforce nevresim takımı', q:'Çarşaf lastikli mi? Yatağım 160x200.', a:'Merhaba! Bu takımdaki çarşaf lastiksiz düz çarşaftır, ölçüsü 240 x 260 cm. 160 x 200 yatağına rahatça yeter, kenarlardan yaklaşık 40 cm sarkar.', s:'İlan, set içeriği ve ölçüler'}
    ];
    const v0 = views[0], A = $('.msg.a', v0), ghost = $('.a-ghost', v0), act = $('.demo-actions', v0), ok = $('.chip-ok', v0), appr = $('.approve', v0);
    const loop = async () => {
      let i = 0;
      for (;;) {
        if (cur === 0) {
          const it = items[i++ % items.length];
          $('.prod-name', v0).textContent = it.p; ghost.textContent = it.a; $('.q-t', v0).textContent = it.q; $('.s-t', v0).textContent = ' ' + it.s;
          A.classList.add('hide'); act.classList.add('hide'); ok.hidden = true; $('.clock', v0).textContent = '0 sn';
          await wait(800); A.classList.remove('hide');
          const at = $('.a-t', v0); at.textContent = ''; at.classList.add('typing');
          for (let k = 0; k < it.a.length; k += 3) { at.textContent = it.a.slice(0, k + 3); await wait(18); }
          at.classList.remove('typing'); $('.clock', v0).textContent = '6 sn';
          act.classList.remove('hide'); await wait(1300);
          appr.classList.add('press'); await wait(160); appr.classList.remove('press');
          act.classList.add('hide'); ok.hidden = false; await wait(1800);
          cycleDone++;
          if (!hold && cycleDone % 2 === 0) { for (let t = 1; t < tabs.length; t++) { if (hold) break; show(t); await wait(3600); } if (!hold) show(0); }
        } else await wait(400);
      }
    };
    ghost.textContent = $('.a-t', v0).textContent;
    if (!reduce) loop(); else { A.classList.remove('hide'); act.classList.remove('hide'); }
  }

  // live demo
  const ld = $('#ld');
  if (ld) {
    const D = [
      {mp:'Trendyol', p:'Keten gömlek, bej', q:'Merhaba, 1.78 boyum 75 kilo. Hangi bedeni almalıyım?', a:'Merhaba! Beden tablomuza göre 1.78 boy ve 75 kilo için L beden öneriyoruz. Gömleğimiz normal kalıptır; L bedenin göğüs genişliği 112 cm, boyu 76 cm. Daha bol durmasını istersen XL alabilirsin. Kumaşı %100 keten olduğu için ilk yıkamada %2-3 çekebilir, 30 derecede yıkamanı öneririz.', src:['İlan: beden tablosu','İlan: kalıp ve kumaş','SSS: yıkama']},
      {mp:'Hepsiburada', p:'Ranforce nevresim takımı, çift kişilik', q:'Çarşaf lastikli mi? Yatağım 160x200.', a:'Merhaba! Bu takımdaki çarşaf lastiksiz düz çarşaftır, ölçüsü 240 x 260 cm. 160 x 200 yatağına rahatça yeter, kenarlardan yaklaşık 40 cm sarkar. Lastikli çarşaf istersen aynı desenin 160 x 200 cm lastikli seçeneği de mağazamızda var, 30 cm yatak yüksekliğine kadar uyar.', src:['İlan: set içeriği','İlan: ölçüler','Mağaza: varyantlar']},
      {mp:'Trendyol', p:'Müslin bebek battaniyesi', q:'Hediye alacağım, iade süresi kaç gün?', a:'', src:[], flag:'İlan açıklamasında "30 gün içinde iade", mağaza bilgilerinde "14 gün" yazıyor. İki bilgi çelişiyor, bu yüzden taslak yazmadım. Doğru süreyi sen yaz; Calfa sonra ilan ile mağaza bilgisini eşitlemeyi önerecek.'}
    ];
    const flow = $('#ld-flow'), steps = [...document.querySelectorAll('#ld-steps li')];
    const step = n => steps.forEach((s, i) => { s.classList.toggle('done', i < n); s.classList.toggle('now', i === n); });
    let run = 0, t0 = 0, orig = '';
    ld.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', async () => {
      ld.querySelectorAll('[data-i]').forEach(x => x.setAttribute('aria-pressed', x === b));
      const my = ++run, d = D[+b.dataset.i];
      step(1); t0 = performance.now();
      flow.innerHTML = `<div class="ld-q"><small>${esc(d.mp)}, ${esc(d.p)}</small>${esc(d.q)}</div><div class="ld-a" id="ld-a"><small>Calfa taslak hazırlıyor…</small></div>`;
      await wait(700); if (my !== run) return;
      const box = $('#ld-a');
      if (d.flag) {
        box.innerHTML = `<p class="flag">${esc(d.flag)}</p><label class="note" for="ld-t">Cevabın</label><textarea id="ld-t" placeholder="Örneğin: Merhaba! Siparişini teslim aldıktan sonra 14 gün içinde ücretsiz iade edebilirsin."></textarea>`;
      } else {
        box.innerHTML = `<small>Calfa taslağı, düzenleyebilirsin</small><label class="skip" for="ld-t">Taslak</label><textarea id="ld-t"></textarea><div class="ld-src">${d.src.map(s => `<span>${esc(s)}</span>`).join('')}</div>`;
        const ta = $('#ld-t');
        for (let k = 0; k <= d.a.length; k += 3) { if (my !== run) return; ta.value = d.a.slice(0, k); await wait(14); }
        ta.value = d.a;
      }
      orig = d.a;
      const secs = ((performance.now() - t0) / 1000).toFixed(1).replace('.', ',');
      step(2);
      box.insertAdjacentHTML('afterend', `<div class="ld-act"><span class="note" id="ld-n" aria-live="polite">Taslak ${secs} saniyede hazırlandı.</span><button class="btn btn-primary" type="button" id="ld-ok">Onayla ve gönder</button></div>`);
      $('#ld-ok').addEventListener('click', () => {
        const v = $('#ld-t').value.trim();
        if (v.length < 10) { $('#ld-n').textContent = 'Pazaryerleri en az 10 karakterlik cevap kabul ediyor.'; $('#ld-t').focus(); return; }
        step(3);
        const edited = v !== orig.trim();
        flow.innerHTML = `<div class="ld-q"><small>${esc(d.mp)}, ${esc(d.p)}</small>${esc(d.q)}</div><div class="ld-a"><small>Gönderilen cevap</small>${esc(v)}</div>
          <div class="ld-res"><div><small>Taslak hazırlama</small><strong>${secs} sn</strong></div><div><small>Düzenleme</small><strong>${d.flag ? 'Sen yazdın' : edited ? 'Düzenlendi' : 'Gerekmedi'}</strong></div><div><small>Senin harcadığın</small><strong>${Math.max(1, Math.round((performance.now() - t0) / 1000))} sn</strong></div></div>
          <p class="note">Örnek mağaza. Gerçekte cevap pazaryerine gönderilir ve süreler panelinde haftalık raporlanır.</p>`;
        steps.forEach(s => { s.classList.add('done'); s.classList.remove('now'); });
      });
    }));
  }

  if (ld) { const ldo = new IntersectionObserver(es => { if (es[0].isIntersecting) { if (!ld.querySelector('[aria-pressed=true]')) ld.querySelector('[data-i="0"]').click(); ldo.disconnect(); } }, {threshold: .5}); ldo.observe(ld); }

  // research: sample products only, real prices
  const rs = $('#rs');
  if (rs && window.CALFA_RS) {
    const D = window.CALFA_RS;
    const body = $('#rs-body'), ai = $('#rs-ai'), nm = $('#rs-name');
    const tl = n => n == null ? 'Yok' : n.toLocaleString('tr-TR', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' TL';
    let run = 0;
    const search = async key => {
      const my = ++run, d = D[key];
      rs.querySelectorAll('[data-rk]').forEach(b => b.setAttribute('aria-pressed', b.dataset.rk === key));
      nm.textContent = d.name + ', Akakçe\'de ' + d.offers + ' teklif';
      body.innerHTML = d.rows.map(() => '<tr><td>&nbsp;</td><td></td><td></td></tr>').join('');
      ai.innerHTML = '<p class="note">Kaynaklar taranıyor…</p>';
      const prices = d.rows.map(r => r[1]).filter(x => x != null), min = Math.min(...prices);
      const trs = body.querySelectorAll('tr');
      for (let i = 0; i < d.rows.length; i++) { await wait(160); if (my !== run) return; const r = d.rows[i]; trs[i].className = r[1] === min ? 'best' : ''; trs[i].innerHTML = `<td>${esc(r[0])}</td><td class="r">${tl(r[1])}</td><td class="r"><small>${esc(r[2])}</small></td>`; }
      await wait(200); if (my !== run) return;
      ai.innerHTML = `<div class="cols"><div><small>Önerilen fiyat</small><strong>${esc(d.price)}</strong></div><div><small>Piyasa aralığı</small><strong>${esc(d.range)}</strong></div><div><small>Rekabet</small><strong>${esc(d.comp)}</strong></div></div><p><b>Calfa özeti:</b> ${esc(d.note)}</p>`;
    };
    rs.querySelectorAll('[data-rk]').forEach(b => b.addEventListener('click', () => search(b.dataset.rk)));
    const ro = new IntersectionObserver(es => { if (es[0].isIntersecting) { search(Object.keys(D)[0]); ro.disconnect(); } }, {threshold: .3});
    ro.observe(rs);
  }

  // studio
  const st = $('#st');
  if (st) {
    const pic = $('#st-pic'), na = $('#st-na'), cap = $('#st-cap'), tag = $('#st-tag'), use = $('#st-use');
    const M = [
      ['beyaz-fon','Beyaz fon','Ana görsel olur','Ana görsel için beyaz fon. Arka plan temizlendi, ürünün rengi ve oyması olduğu gibi kaldı, altına yumuşak bir temas gölgesi eklendi. Trendyol\'un önerdiği 1200 x 1800 px boyutunda.'],
      ['aci-seti','Açı seti','Galeri','Senin 5 fotoğrafından: ön, iki çapraz, yan ve arka. Hepsi aynı beyaz fonda, aynı ışıkta ve aynı ölçekte. Müşteri ürünü elinde çeviriyormuş gibi görür; galeride ana görselden sonra bu açılar gelir.'],
      ['studyo-isigi','Stüdyo ışığı','Galeri','Kesintisiz stüdyo fonu, soldan tek yumuşak ışık. Ürün yandan görünüyor, gölgesi zemine oturuyor. Ahşabın damarı ve oyma çizgileri öne çıkar; galerinin 2. görseli olarak kaliteyi gösterir.'],
      [null,'Hayalet manken','Giyimde ana görsel','Gömlek, elbise ya da ceket fotoğrafını içi boş, üç boyutlu bir mankene giydirilmiş gibi gösterir. Fil biblosu giyim olmadığı için bu mod kapalı; Calfa ürün türüne uymayan modları önermez.'],
      ['yasam-alani','Yaşam alanı','Galeri','Biblo ahşap bir masada, arkada odak dışı, pencereden ışık alan bir salon. Müşteri ürünün evde nasıl duracağını ve boyunu bu görselden anlar; boyutla ilgili soruları ve iadeleri azaltır.'],
      ['powerbank/duz-serim','Düz serim','Galeri','Üstten çekim, açık renk zemin ve pencereden düşen yaprak gölgesi. Düz ürünlerde (elektronik, kitap, kozmetik kutusu) çalışır; fil gibi duran objelerde Calfa bu modu önermez. Örnek: powerbank. Kare, 1200 x 1200 px.'],
      ['doku-yakin','Doku yakın plan','Galeri','Hortum ve dişlerdeki oyma çizgilerine yakın plan. Yeni detay eklenmedi, senin fotoğrafındaki doku keskinleştirildi. El işçiliğini göstermenin en kısa yolu.'],
      ['olcu','Ölçü görseli','Galeri','Yükseklik ve genişlik okları. Ölçüleri sen girersin, Calfa tahmin etmez; buradaki 18 cm ve 15 cm örnek değerler. Bu görsel "kaç cm?" sorularının çoğunu bitirir.'],
      ['renk-varyanti','Renk varyantı','Galeri','Aynı kadrajda doğal, koyu ceviz ve beyaz boyalı. Sadece gerçekten sattığın renkler için üret; her varyant kendi ana görseli olarak da ayrı indirilir.'],
      ['kampanya','Kampanya','Reklam','Marka yeşili fon, safran kemer ve krem kaide, ürün önden. İndirim yazılı görsel sadece reklam, mağaza vitrini ve sosyal medya için. Ana görselde yazı ya da indirim etiketi kullanma; pazaryerleri reddedebilir.'],
      ['story','Story ve post','Sosyal medya','Instagram story için 1080 x 1920, post için 1080 x 1350. Story\'de üstte ve altta uygulama düğmelerine yer bırakıldı, metin en fazla iki satır.'],
      ['dergi/elde-tutma','Elde tutma','Galeri','Senin elde çektiğin fotoğraf, arka planı stüdyo fonuyla değişmiş hali. El hiçbir zaman yapay zekâ ile üretilmez; müşteri ürünün boyutunu elle kıyaslayarak anlar. Örnek: dergi.'],
      ['powerbank/ozellik-karti','Özellik kartı','Galeri','Ürün solda, sağda numaralı 4 kısa madde. Maddeler sadece etikette ya da senin girdiğin bilgide yazanlardır, Calfa özellik uydurmaz. Örnek: powerbank etiketinden alınan bilgiler.'],
      ['hediye-paketi','Hediye paketi','Kampanya','Sıcak kırmızı fon, ışık bokehleri ve kurdeleli hediye kutusu. Yılbaşı, anneler günü ve sevgililer günü öncesi vitrin ve reklam için.'],
      ['mevsim','Mevsim sahnesi','Kampanya','Kış sahnesi: soğuk mavi fon, sıcak ışıklar, karlı zemin ve köşelerde çam dalları. Bahar, yaz, sonbahar ve bayram için de aynı mod farklı dekorla çalışır.']
    ];
    const show = i => {
      const m = M[i];
      pic.hidden = !m[0]; na.hidden = !!m[0];
      if (m[0]) { pic.src = 'assets/studio/' + (m[0].includes('/') ? m[0] : 'fil/' + m[0]) + '.jpg'; pic.alt = 'Calfa Stüdyo çıktısı, ' + m[1].toLowerCase(); }
      const slug = m[0] && m[0].includes('/') ? m[0].split('/')[0] : 'fil', ref = $('.st-ref img', st);
      if (ref && !ref.src.endsWith('/' + slug + '/referans.jpg')) { ref.src = 'assets/studio/' + slug + '/referans.jpg'; ref.alt = 'Satıcının telefonla çektiği ürün fotoğrafı'; }
      tag.textContent = m[1]; use.textContent = m[2]; cap.innerHTML = '<b>Calfa notu:</b> ' + esc(m[3]);
    };
    st.querySelectorAll('.lg-item[data-m]').forEach(x => x.addEventListener('click', () => show(+x.dataset.m)));
    show(0);
  }

  // price alarm with undo
  const fy = $('#fy');
  if (fy) {
    const ap = $('#fy-apply'), p = $('#fy-p'), undo = $('#fy-undo'), sec = $('#fy-sec'), note = $('#fy-note'), r1 = $('#fy-r1');
    const n0 = note.innerHTML; let tm, left;
    const stop = () => { clearInterval(tm); undo.hidden = true; undo.classList.remove('run'); };
    ap.addEventListener('click', () => {
      p.textContent = '1.225 TL'; ap.disabled = true; ap.textContent = 'Uygulandı'; r1.classList.remove('flash'); void r1.offsetWidth; r1.classList.add('flash');
      note.innerHTML = '<b>Calfa notu:</b> Fiyat 1.225 TL oldu, buybox sende. Rakip yeniden düşerse haber veririm; 1.104 TL\'nin altına inmem, çünkü o noktada birim net kârın 150 TL\'lik alt sınırının altına düşer.';
      left = 8; sec.textContent = left; undo.hidden = false; undo.classList.remove('run'); void undo.offsetWidth; undo.classList.add('run');
      clearInterval(tm); tm = setInterval(() => { left--; sec.textContent = left; if (left <= 0) stop(); }, 1000);
    });
    $('#fy-back').addEventListener('click', () => { stop(); p.textContent = '1.279 TL'; ap.disabled = false; ap.textContent = 'Uygula'; note.innerHTML = n0; });
    $('#fy-why').addEventListener('click', () => { note.innerHTML = '<b>Neden bekle?</b> Keten gömlekteki rakibin 529 TL\'si yılbaşı kampanyasına bağlı ve 2 gün sonra bitiyor. Şimdi 529 TL\'ye inersen kampanya bitince de o fiyatta kalırsın ve 2 günde yaklaşık 40 satışta adet başı 20 TL kaybedersin. Kampanya bitince rakip 559 TL\'ye döner, buybox kendiliğinden sana geçer.'; });
  }

  // listing writer before/after
  const il = $('#il');
  if (il) {
    const V = [['Gömlek Bej Keten','Keten gömlek. Bej renk. Yazlık.'],[$('#il-t').textContent, $('#il-d').textContent]];
    il.querySelectorAll('[data-il]').forEach(b => b.addEventListener('click', () => {
      il.querySelectorAll('[data-il]').forEach(x => x.setAttribute('aria-pressed', x === b));
      const v = V[+b.dataset.il]; $('#il-t').textContent = v[0]; $('#il-d').textContent = v[1];
    }));
  }

  // demo + auth state
  const store = {get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }};
  const ss = {set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} }};
  const authed = !!store.get('calfa-auth');
  document.querySelectorAll('[data-demo]').forEach(a => a.addEventListener('click', () => { store.set('calfa-demo', '1'); ss.set('calfa-demo', '1'); ss.set('calfa-splash', '1'); }));
  // kayıt olmadan dashboard açılmaz: kaydol ekranına gider
  document.querySelectorAll('[data-dash]').forEach(a => {
    if (!authed) a.href = 'kaydol.html#panel';
    a.addEventListener('click', () => { if (authed) { ss.set('calfa-splash', '1'); store.set('calfa-demo', ''); } });
  });
  if (authed) { const na = $('#nav-auth'); if (na) { na.textContent = 'Panele git'; na.href = 'dashboard.html'; na.addEventListener('click', () => ss.set('calfa-splash', '1')); } }
  const gm = $('#gate-msg'); if (gm && location.hash === '#panel') gm.hidden = false;
  // ürün sayfaları: Hemen başla / Demoyu incele
  const nextSet = v => { try { sessionStorage.setItem('calfa-next', v); } catch (e) {} };
  const nextGet = () => { try { const v = sessionStorage.getItem('calfa-next') || ''; sessionStorage.removeItem('calfa-next'); return v; } catch (e) { return ''; } };
  const bend = (href, el) => window.CalfaBend ? window.CalfaBend(href, el) : (location.href = href);
  document.querySelectorAll('[data-start]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const v = a.dataset.start;
    if (authed) { ss.set('calfa-splash', '1'); store.set('calfa-demo', ''); bend('dashboard.html#' + v, a); return; }
    nextSet(v);
    const msg = $('.start-msg');
    if (msg && a.closest('.pp-hero')) { msg.hidden = false; msg.focus({preventScroll: true}); msg.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'nearest'}); }
    else location.href = 'kaydol.html';
  }));
  // üst bar dışındaki Demoyu incele / Dashboard bağlantıları: ekran bükülür, karşılama ekranı dolar
  document.querySelectorAll('[data-bend], [data-demo], [data-dash]').forEach(a => {
    if (a.closest('.nav') || a.classList.contains('ab')) return;
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (a.hasAttribute('data-dash') && !authed) return;
      e.preventDefault(); bend(a.href, a);
    });
  });
  const goDash = () => { const v = nextGet(); location.href = 'dashboard.html' + (v ? '#' + v : ''); };
  const valid = form => {
    let bad = false;
    form.querySelectorAll('[required]').forEach(inp => {
      const help = document.getElementById(inp.getAttribute('aria-describedby'));
      const v = inp.type === 'checkbox' ? inp.checked : inp.value.trim();
      const msg = !v ? (inp.type === 'checkbox' ? 'Devam etmek için onayla.' : 'Bu alanı doldur.')
        : inp.type === 'email' && !/^\S+@\S+\.\S+$/.test(inp.value) ? 'E-posta adresini kontrol et.'
        : inp.type === 'tel' && inp.value.replace(/\D/g, '').length < 10 ? 'Telefon numarasını kontrol et.'
        : inp.minLength > 0 && inp.value.length < inp.minLength ? 'Şifre en az ' + inp.minLength + ' karakter olmalı.' : '';
      inp.setAttribute('aria-invalid', !!msg);
      if (help) help.textContent = msg || (inp.name === 'sifre' && inp.minLength > 0 ? 'En az 8 karakter.' : '');
      if (msg) bad = true;
    });
    return !bad;
  };
  const su = $('#signup');
  if (su) {
    const k = location.hash.slice(1); if (['baslangic','pro','isletme'].includes(k)) ss.set('calfa-plan', k);
    su.addEventListener('submit', e => { e.preventDefault(); if (!valid(su)) return; store.set('calfa-auth', su.magaza.value.trim() || 'Mağazam'); store.set('calfa-demo', ''); ss.set('calfa-splash', '1'); goDash(); });
  }
  const lg = $('#login');
  if (lg) {
    if (location.hash === '#panel') $('#login-msg').hidden = false;
    lg.addEventListener('submit', e => { e.preventDefault(); if (!valid(lg)) return; store.set('calfa-auth', 'Ayşe Tekstil'); store.set('calfa-demo', ''); ss.set('calfa-splash', '1'); goDash(); });
    const gb = $('#g-login');
    if (gb) gb.addEventListener('click', () => { gb.classList.add('busy'); gb.disabled = true; gb.querySelector('span').textContent = 'Google hesabın açılıyor'; setTimeout(() => { store.set('calfa-auth', 'Ayşe Tekstil'); store.set('calfa-demo', ''); ss.set('calfa-splash', '1'); goDash(); }, 700); });
    $('#forgot').addEventListener('click', () => { $('#login-msg').hidden = false; $('#login-msg').textContent = 'Önizleme: gerçekte e-posta adresine şifre sıfırlama bağlantısı gönderilir.'; });
  }

  const pf = $('#pilot-form');
  if (pf) {
    // İlk soru işi belirler; hacim sorusu ona göre değişir (teklifçiden aylık teklif, toptancıdan dış sipariş, otelden günlük talep).
    const VOL = { pazaryeri: ['Ayda kaç sipariş?', ['100\'den az', '100-500', '500-2.000', '2.000\'den fazla']], siparis: ['Ayda dışarıdan kaç sipariş belgesi geliyor?', ['10\'dan az', '10-50', '50-200', '200\'den fazla']], teklif: ['Ayda kaç teklif hazırlıyorsun?', ['10\'dan az', '10-30', '30-100', '100\'den fazla']], restoran: ['Menüde kaç ürün var?', ['20\'den az', '20-50', '50-100', '100\'den fazla']], otel: ['Günde kaç misafir mesajı ya da talebi geliyor?', ['5\'ten az', '5-20', '20-50', '50\'den fazla']], diger: ['Bu iş ayda kaç kez tekrarlanıyor?', ['10\'dan az', '10-50', '50-200', '200\'den fazla']] };
    const isSel = $('#p-is'), hc = $('#p-hacim'), hl = $('#p-hl');
    const setJob = () => { const v = isSel.value, q = VOL[v]; hl.textContent = q ? q[0] : 'İşi seçince sorulur'; hc.innerHTML = '<option value="">Seç</option>' + (q ? q[1].map((o) => `<option>${o}</option>`).join('') : '');
      const pz = v === 'pazaryeri'; $('#p-pz').hidden = !pz; $('#p-kat').hidden = !pz; pf.soru.required = pz; };
    if (isSel) { isSel.addEventListener('change', setJob); setJob(); }
    pf.addEventListener('submit', async e => {
      e.preventDefault(); if (!valid(pf)) return;
      const low = pf.is.value === 'pazaryeri' && pf.soru.value === '0', ad = pf.ad.value.trim().split(' ')[0];
      const btn = pf.querySelector('button[type=submit]'), note = $('#pilot-note'), cfg = window.CALFA_CFG;
      const body = { action: 'pilot', ad: pf.ad.value.trim(), eposta: pf.eposta.value.trim(), tel: pf.tel.value.trim(), magaza: pf.magaza.value.trim(), pazaryeri: pf.is.value === 'pazaryeri' ? pf.pazaryeri.value : '', soru: pf.is.value === 'pazaryeri' ? pf.soru.value : '', kategori: pf.is.value === 'pazaryeri' ? pf.kategori.value : '', is: pf.is.value, hacim: pf.hacim.value, not: pf.not.value.trim(), kvkk: pf.kvkk.checked, hp: pf.website ? pf.website.value : '' };
      btn.disabled = true; btn.textContent = 'Gönderiliyor…';
      let ok = false;
      try {
        const r = await fetch(cfg.url + '/functions/v1/biz-public', { method: 'POST', headers: { 'content-type': 'application/json', apikey: cfg.key, authorization: 'Bearer ' + cfg.key }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({})); ok = r.ok && j.ok;
        if (!ok && note) note.textContent = j.error || 'Başvuru gönderilemedi. Biraz sonra yeniden dene.';
      } catch (_) { if (note) note.textContent = 'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.'; }
      if (!ok) { btn.disabled = false; btn.textContent = 'Başvurumu gönder'; if (note) note.classList.add('bad'); return; }
      const box = document.createElement('div'); box.className = 'pilot-ok'; box.setAttribute('role', 'status'); box.tabIndex = -1;
      box.innerHTML = '<span class="pilot-ok-ic" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5l4 4 8-9"/></svg></span><h2 class="form-h">Teşekkürler' + (ad ? ', ' + esc(ad) : '') + '.</h2><p>' + (low ? 'Başvurunu kaydettik. Şu an günde 5\'ten az soru aldığın için seni bekleme listesine aldık; genel kullanıma açıldığında ilk sen haberdar olacaksın.' : 'Başvurunu kaydettik. Pilot için seçilirsen 3 iş günü içinde seni arayıp kurulum için bir saat belirleyeceğiz.') + '</p><p style="margin-top:14px"><a class="btn btn-ghost" href="guvenlik.html">Veri güvenliğini incele</a></p>';
      pf.replaceWith(box); box.focus();
    });
  }

  // ---------- stüdyo sayfası
  const SC = $('#sc');
  if (SC) {
    const SD = window.CALFA_STUDIO || {};
    const MODES = [
      ['beyaz-fon','Beyaz fon','Ana görsel','Saf beyaz fon, yumuşak gölge, ürün kadrajın ortasında. Trendyol ve Hepsiburada ana görsel kurallarına uygun.'],
      ['studyo-isigi','Stüdyo ışığı','Galeri','Renkli fon, yön verilmiş ışık ve belirgin gölge. Galeride ürünü öne çıkarır.'],
      ['yasam-alani','Yaşam alanı','Galeri','Ürün, kullanılacağı ortamda: konsol, masa ya da raf. Ölçeği ve havayı birlikte anlatır.'],
      ['olcu','Ölçü görseli','Galeri','Satıcının girdiği ölçüler ürünün üstüne çizilir. Calfa ölçü uydurmaz.'],
      ['ozellik-karti','Özellik kartı','Galeri','Ürün solda, öne çıkan özellikler çizgilerle sağda. Kısa ve okunur.'],
      ['hediye-paketi','Hediye paketi','Kampanya','Kutu, kurdele ve kart ile hediye sunumu. Yılbaşı ve özel günler için.'],
      ['mevsim','Mevsim sahnesi','Kampanya','Kış, bahar ya da yaz havası. Sezon kampanyalarında galeriye eklenir.'],
      ['kampanya','Kampanya','Reklam','Kemer, kaide ve marka renkleri ile kampanya görseli. Yazı alanı boş bırakılır.'],
      ['story','Story ve post','Sosyal medya','9:16 story ve kare post. Üst ve alt güvenli alanlar boş kalır.'],
    ];
    const WHY = {
      'duz-serim':'Düz ürünlerde açılır. Bu ürün ayakta duran bir obje.',
      'hayalet-manken':'Sadece giyim ürünlerinde açılır.',
      'olcu':'Satıcı ölçüleri girince hazırlanır.',
      'renk-varyanti':'Ürünün birden fazla rengi satılıyorsa açılır.',
      'hediye-paketi':'Hediyelik ürünlerde ve özel günlerde önerilir.',
      'mevsim':'Sezon kampanyalarında önerilir.',
      'story':'Kampanya görselinden türetilir; bu üründe henüz istenmedi.',
      'doku-yakin':'Dokusu öne çıkan ürünlerde önerilir.',
      'yasam-alani':'Bu ürün için galeride stüdyo ışığı tercih edildi.',
      'ozellik-karti':'Teknik özelliği olan ürünlerde önerilir.',
    };
    const has = (p, k) => !!(SD[p] && SD[p].files.some(f => f.file === k));
    const PRODS = Object.keys(SD);
    const firstWith = k => PRODS.find(p => has(p, k));
    const src = (p, k) => `assets/studio/${p}/${k}.jpg`;
    const img = $('#sc-img'), mName = $('#sc-mode'), mUse = $('#sc-use'), note = $('#sc-note');
    const showMode = k => {
      const m = MODES.find(x => x[0] === k); if (!m) return;
      const p = firstWith(k);
      mName.textContent = m[1]; mUse.textContent = m[2];
      if (p) {
        img.classList.add('swap');
        setTimeout(() => { img.src = src(p, k); img.alt = m[1] + ' modunda örnek görsel'; img.onload = () => img.classList.remove('swap'); }, reduce ? 0 : 180);
        note.textContent = 'Örnek çıktı: ' + SD[p].name.toLocaleLowerCase('tr') + '.';
      } else {
        note.textContent = m[1] + ': ' + (WHY[k] || 'Uygun ürünlerde açılır.');
      }
    };
    SC.querySelectorAll('.lg-item[data-sm]').forEach(b => b.addEventListener('click', () => showMode(b.dataset.sm)));
    // yalnızca bu tarayıcıda küçük önizleme; dosya hiçbir yere gönderilmez
    const file = $('#sc-file'), thumbs = $('#thumbs'), drop = $('#drop');
    const addFiles = fs => { [...fs].filter(f => f.type.startsWith('image/')).slice(0, 8).forEach(f => { const i = new Image(); i.alt = f.name; i.src = URL.createObjectURL(f); thumbs.appendChild(i); }); };
    file.addEventListener('change', () => addFiles(file.files));
    ['dragenter','dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave','drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));
    // kılavuz
    const guide = $('#guide');
    const gs = {get: () => { try { return sessionStorage.getItem('calfa-st-guide'); } catch (e) { return null; } }, set: v => { try { sessionStorage.setItem('calfa-st-guide', v); } catch (e) {} }};
    const closeGuide = () => { gs.set('closed'); if (reduce) { guide.hidden = true; return; } guide.classList.add('out'); setTimeout(() => { guide.hidden = true; guide.classList.remove('out'); }, 280); $('#guide-open').focus(); };
    if (gs.get() !== 'closed') guide.hidden = false;
    $('#guide-x').addEventListener('click', closeGuide);
    $('#guide-ok').addEventListener('click', closeGuide);
    $('#guide-open').addEventListener('click', () => { guide.hidden = false; guide.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'center'}); $('#guide-ok').focus(); });
    // tüm modlar galerisi
    const gp = $('#gal-p'), gal = $('#gal'), lb = $('#lb');
    gp.innerHTML = PRODS.map((p, i) => `<button type="button" aria-pressed="${i === 0}" data-gp="${p}">${esc(SD[p].name.split(',')[0])}</button>`).join('');
    const renderGal = p => {
      gal.innerHTML = MODES.map((m, i) => has(p, m[0])
        ? `<button class="tile" type="button" style="--i:${i}" data-k="${m[0]}"><span class="tile-use">${m[2]}</span><img src="${src(p, m[0])}" alt="${esc(m[1])}" loading="lazy"><span class="tile-c"><b>${m[1]}</b><span>${esc(m[3].split('.')[0])}.</span></span></button>`
        : `<div class="tile off" style="--i:${i}"><div class="tile-off"><div><i aria-hidden="true">◌</i>${esc(WHY[m[0]] || 'Uygun ürünlerde açılır.')}</div></div><span class="tile-c"><b>${m[1]}</b><span>${m[2]}</span></span></div>`).join('');
      gal.querySelectorAll('.tile[data-k]').forEach(t => t.addEventListener('click', () => {
        const m = MODES.find(x => x[0] === t.dataset.k);
        $('#lb-img').src = src(p, m[0]); $('#lb-img').alt = m[1] + ', ' + SD[p].name;
        $('#lb-t').textContent = m[1]; $('#lb-d').textContent = m[3] + ' Kullanım: ' + m[2].toLocaleLowerCase('tr') + '.';
        if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
      }));
    };
    gp.querySelectorAll('[data-gp]').forEach(b => b.addEventListener('click', () => {
      gp.querySelectorAll('[data-gp]').forEach(x => x.setAttribute('aria-pressed', x === b)); renderGal(b.dataset.gp);
    }));
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    if (PRODS.length) renderGal(PRODS[0]);
  }
}

// Giriş kapısı: işletme türü sekmeleri
(() => {
  const box = document.getElementById('giris-kapisi'); if (!box) return;
  const tabs = [...box.querySelectorAll('[role=tab]')];
  const pick = (t, focus) => { tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; }); if (focus) t.focus(); try { localStorage.setItem('calfa-gk', t.id); } catch (_) {} };
  tabs.forEach((t, i) => { t.addEventListener('click', () => pick(t)); t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } }); });
  try { const s = localStorage.getItem('calfa-gk'); const t = s && document.getElementById(s); if (t) pick(t); } catch (_) {}
})();
