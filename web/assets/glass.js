/* Calfa cam bileşenleri: sekmeler (gt), açılır menü (lg-dd), kaydırınca beliren öğeler (rv).
   Liquid Glass UI'nin davranışlarından esinlenmiş, bağımlılıksız CSS + JS sürümü. */
(() => {
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- sekmeler: seçili öğenin altında kayan cam mercek
  const initTabs = g => {
    if (g._gt) return; g._gt = true; g.classList.add('gt');
    const lens = document.createElement('span'); lens.className = 'gt-lens'; lens.setAttribute('aria-hidden', 'true'); g.prepend(lens);
    let shown = false;
    const key = g.getAttribute('aria-label') || '';
    const carry = window.__gtCarry || (window.__gtCarry = {});
    g.addEventListener('click', () => { if (key && lens.style.opacity === '1') carry[key] = {t: lens.style.transform, w: lens.style.width, h: lens.style.height, at: Date.now()}; }, true);
    const c0 = key && carry[key] && Date.now() - carry[key].at < 1500 ? carry[key] : null;
    if (c0 && !RM()) { lens.style.transition = 'none'; lens.style.transform = c0.t; lens.style.width = c0.w; lens.style.height = c0.h; lens.style.opacity = '1'; lens.offsetWidth; lens.style.transition = ''; shown = true; delete carry[key]; }
    const place = anim => {
      const b = g.querySelector('button[aria-pressed="true"]');
      if (!b || !b.offsetWidth) { lens.style.opacity = '0'; shown = false; return; }
      if (anim && shown && !RM()) {
        g.classList.add('gt-moving'); clearTimeout(g._t);
        g._t = setTimeout(() => g.classList.remove('gt-moving'), 480);
      }
      if (!shown) lens.style.transition = 'none';
      lens.style.width = b.offsetWidth + 'px'; lens.style.height = b.offsetHeight + 'px';
      lens.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`; lens.style.opacity = '1';
      if (!shown) { lens.offsetWidth; lens.style.transition = ''; }
      shown = true;
    };
    new MutationObserver(() => place(true)).observe(g, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
    if ('ResizeObserver' in window) new ResizeObserver(() => place(false)).observe(g);
    g.addEventListener('keydown', e => {
      const bs = [...g.querySelectorAll('button:not([disabled])')], i = bs.indexOf(document.activeElement);
      if (i < 0) return;
      const n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!n) return; e.preventDefault(); const t = bs[(i + n + bs.length) % bs.length]; t.focus(); t.click();
    });
    place(!!c0);
  };

  // ---------- açılır menü: düğmeden şişen cam liste
  const initMenu = dd => {
    if (dd._lg) return; dd._lg = true;
    const trig = dd.querySelector('.lg-trigger'), menu = dd.querySelector('.lg-menu'), lab = dd.querySelector('.lg-label');
    const items = [...menu.querySelectorAll('.lg-item')];
    menu.querySelectorAll('.lg-group,.lg-item,.lg-sep').forEach((el, i) => el.style.setProperty('--i', i));
    let open = false, pos2 = () => {};
    const mark = it => {
      items.forEach(x => x.setAttribute('aria-checked', x === it));
      if (lab) lab.textContent = it.querySelector('.lg-t').textContent;
    };
    const close = focus => {
      if (!open) return; open = false; trig.setAttribute('aria-expanded', 'false');
      const done = () => { if (!open) { menu.hidden = true; menu.classList.remove('is-closing'); if (!dd.isConnected) menu.remove(); } };
      if (RM()) done(); else { menu.classList.remove('is-open'); menu.classList.add('is-closing'); setTimeout(done, 200); }
      if (focus) trig.focus();
    };
    const show = () => {
      if (open) return; open = true; trig.setAttribute('aria-expanded', 'true');
      menu.classList.remove('is-closing', 'up'); menu.hidden = false; menu.classList.add('is-open');
      if (dd.classList.contains('lg-sel')) {
        // pencere ve tablo içinde kesilmesin diye gövdeye taşınır ve düğmeyi takip eder
        const host = dd.closest('.modal, .drawer') || document.body;
        if (menu.parentElement !== host) host.appendChild(menu);
        menu.style.position = 'fixed'; menu.style.bottom = 'auto'; menu.style.zIndex = '200';
        let up = null;
        const pos = () => {
          const t = trig.getBoundingClientRect();
          menu.style.minWidth = t.width + 'px';
          menu.style.width = menu.classList.contains('lg-wide') ? Math.min(Math.max(t.width, 460), innerWidth - 16) + 'px' : t.width + 'px';
          menu.style.left = Math.max(8, Math.min(t.left, innerWidth - menu.offsetWidth - 8)) + 'px';
          const h = menu.offsetHeight;
          if (up === null) up = innerHeight - t.bottom < h + 16 && t.top > h + 16;
          menu.classList.toggle('up', up);
          menu.style.top = (up ? t.top - h - 8 : t.bottom + 8) + 'px';
        };
        pos(); [60, 180, 400].forEach(ms => setTimeout(() => { if (open) pos(); }, ms));
        if (!dd._pos) { dd._pos = true; const rp = () => { if (open && menu.style.position === 'fixed') pos2(); }; addEventListener('scroll', rp, true); addEventListener('resize', rp); }
        pos2 = pos;
        (items.find(x => x.getAttribute('aria-checked') === 'true') || items[0]).focus({ preventScroll: true });
        return;
      }
      const r = menu.getBoundingClientRect();
      if (r.bottom > innerHeight - 8 && trig.getBoundingClientRect().top > r.height + 16) menu.classList.add('up');
      (items.find(x => x.getAttribute('aria-checked') === 'true') || items[0]).focus({ preventScroll: true });
    };
    trig.addEventListener('click', () => open ? close() : show());
    trig.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(); } });
    items.forEach(x => x.addEventListener('click', () => { mark(x); close(true); }));
    // başka bir kod seçimi değiştirirse (aria-pressed) menü de güncellenir
    new MutationObserver(ms => ms.forEach(m => { if (m.target.getAttribute('aria-pressed') === 'true') mark(m.target); }))
      .observe(menu, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
    menu.addEventListener('keydown', e => {
      const i = items.indexOf(document.activeElement), L = items.length;
      const go = j => { e.preventDefault(); items[(j + L) % L].focus(); };
      if (e.key === 'ArrowDown') go(i + 1); else if (e.key === 'ArrowUp') go(i - 1);
      else if (e.key === 'Home') go(0); else if (e.key === 'End') go(L - 1);
      else if (e.key === 'Escape') { e.preventDefault(); close(true); } else if (e.key === 'Tab') close();
    });
    document.addEventListener('pointerdown', e => { if (open && !dd.contains(e.target) && !menu.contains(e.target)) close(); });
  };


  // ---------- yerel <select> öğelerini cam açılır menüye çevir (form değeri select'te kalır)
  const CHEV = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let sid = 0;
  const initSelect = sel => {
    if (sel._lg || sel.multiple || sel.hasAttribute('data-native')) return; sel._lg = true;
    const id = 'lgs' + (++sid);
    const opts = [...sel.options];
    const dd = document.createElement('div'); dd.className = 'lg-dd lg-sel'; dd.setAttribute('data-gen', '');
    const wide = opts.length > 8;
    const item = o => `<button class="lg-item" type="button" role="menuitemradio" tabindex="-1" aria-checked="${o.selected}" data-v="${o.value.replace(/"/g, '&quot;')}"><span class="lg-check" aria-hidden="true"></span><span class="lg-t"></span></button>`;
    const half = Math.ceil(opts.length / 2);
    const body = wide ? `<div class="lg-items lg-cols"><div class="lg-col">${opts.slice(0, half).map(item).join('')}</div><div class="lg-col">${opts.slice(half).map(item).join('')}</div></div>` : `<div class="lg-items">${opts.map(item).join('')}</div>`;
    dd.innerHTML = `<button class="lg-trigger" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="${id}"><span class="lg-label"></span>${CHEV}</button><div class="lg-menu${wide ? ' lg-wide' : ''}" id="${id}" role="menu" hidden><div class="lg-sheen" aria-hidden="true"></div>${body}</div>`;
    const its = [...dd.querySelectorAll('.lg-item')];
    its.forEach((b, i) => { b.querySelector('.lg-t').textContent = opts[i].textContent; });
    dd.querySelector('.lg-label').textContent = (sel.selectedOptions[0] || opts[0] || {}).textContent || '';
    const lab = sel.closest('label');
    if (lab) dd.querySelector('.lg-trigger').setAttribute('aria-label', (lab.firstChild && lab.firstChild.nodeType === 3 ? lab.firstChild.textContent.trim() + ': ' : ''));
    sel.classList.add('lg-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    sel.after(dd);
    its.forEach((b, i) => b.addEventListener('click', () => {
      if (sel.value !== opts[i].value) { sel.value = opts[i].value; sel.dispatchEvent(new Event('input', {bubbles: true})); sel.dispatchEvent(new Event('change', {bubbles: true})); }
    }));
    sel.addEventListener('change', () => { const i = sel.selectedIndex; its.forEach((b, j) => b.setAttribute('aria-checked', j === i)); dd.querySelector('.lg-label').textContent = opts[i] ? opts[i].textContent : ''; });
    initMenu(dd);
  };

  const scan = () => {
    document.querySelectorAll('select').forEach(initSelect);
    document.querySelectorAll('.gt, .seg').forEach(initTabs);
    document.querySelectorAll('.lg-dd').forEach(initMenu);
  };
  window.CalfaGlass = { scan };
  scan();
  let q = 0;
  new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; scan(); }); }).observe(document.body, { childList: true, subtree: true });


  // ---------- aksiyon butonu: damla birleşir, kısa yükleme, sonra sayfa açılır (bükülme yok)
  const root = document.documentElement;
  const reset = () => { root.classList.remove('bending'); document.querySelectorAll('.sweep').forEach(n => n.remove()); document.querySelectorAll('.ab').forEach(b => b.classList.remove('is-merging', 'is-pending')); };
  window.addEventListener('pageshow', e => { if (e.persisted) reset(); });
  // ekran bükülmesi: sadece dashboard'a geçerken kullanılır
  window.CalfaBend = (href, el) => {
    const demo = !!(el && el.hasAttribute('data-demo'));
    let dark = false, name = '';
    try { const t = localStorage.getItem('calfa-theme'); dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches); name = localStorage.getItem('calfa-auth') || ''; sessionStorage.setItem('calfa-splash', 'bend'); } catch (_) {}
    if (RM()) { location.href = href; return; }
    const r = el ? el.getBoundingClientRect() : {left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0};
    const bx = r.left + r.width / 2, by = r.top + r.height / 2;
    root.style.setProperty('--bx', bx + 'px'); root.style.setProperty('--by', by + 'px');
    if (el && el.classList.contains('ab')) { el.classList.add('is-merging'); setTimeout(() => el.classList.add('is-pending'), 200); }
    const logo = document.querySelector('.brand svg');
    const sw = document.createElement('div');
    sw.className = 'sweep' + (dark ? ' dark' : '') + (demo ? ' is-demo' : '');
    sw.setAttribute('aria-hidden', 'true');
    sw.style.setProperty('--bx', bx + 'px'); sw.style.setProperty('--by', by + 'px');
    sw.innerHTML = '<div class="sp-in"><div class="sp-logo">' + (logo ? logo.outerHTML : '') + '</div><p class="sp-t"><span class="sp-w">calfa</span><span class="sp-d">Dashboard</span><span class="sp-demo">Demo</span></p><p class="sp-s"></p><div class="sp-bar"><i></i></div></div>';
    sw.querySelector('.sp-s').textContent = demo ? 'Ayşe Tekstil örnek mağazası' : 'Hoş geldin' + (name && name !== '1' ? ', ' + name : '');
    setTimeout(() => { root.classList.add('bending'); root.appendChild(sw); }, 100);
    setTimeout(() => { location.href = href; }, 1250);
  };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a.ab');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || RM()) return;
    e.preventDefault();
    if (a.classList.contains('is-pending')) return;
    a.classList.add('is-merging');
    setTimeout(() => a.classList.add('is-pending'), 60);
    setTimeout(() => { location.href = a.href; }, 140);
  });

  // ---------- sayfaları önceden yükle (dokununca ya da üzerine gelince)
  const pf = new Set();
  const prefetch = a => { const h = a && a.getAttribute('href'); if (!h || h.startsWith('#') || h.startsWith('http') || pf.has(h)) return; pf.add(h); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = h.split('#')[0]; document.head.appendChild(l); };
  ['pointerenter', 'touchstart', 'focusin'].forEach(ev => document.addEventListener(ev, e => { const a = e.target.closest && e.target.closest('a[href$=".html"], a[href*=".html#"]'); if (a) prefetch(a); }, {passive: true, capture: true}));

  // ---------- kaydırınca beliren öğeler
  if (RM() || !('IntersectionObserver' in window) || !document.querySelector('.tool, .band')) return;
  const groups = [
    '.tool-copy > *', '.tool-copy .steps li', '.tool-grid > .pv', '.tool-grid > .rs-wrap',
    '.band .wrap > h2', '.band .wrap > .lede', '.band .wrap > p', '.mods > *', '.plans > *', '.faq > *', '.pilot', '.toolnav a', '.sec-head', '.hws > li', '.fts > li', '.facts > *', '.ots > *', '.tool-go'
  ];
  const els = new Set();
  groups.forEach(sel => document.querySelectorAll(sel).forEach(el => { if (!el.closest('.hero, nav, header')) els.add(el); }));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .04, rootMargin: '0px 0px 12% 0px' });
  els.forEach(el => {
    const sib = el.parentElement ? [...el.parentElement.children].filter(c => els.has(c)) : [];
    el.style.setProperty('--d', Math.min(sib.indexOf(el), 5));
    el.classList.add('rv'); io.observe(el);
  });
})();
