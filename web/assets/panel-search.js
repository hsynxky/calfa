// Panel araması: bütün ürün ve özellikleri (catalog.js) bulur, Ctrl+K ile açılır.
{
  const C = window.CALFA_CATALOG || [];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = s => String(s).toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  const HAY = C.map(x => norm(x.n + ' ' + x.d + ' ' + x.g + ' ' + (x.k || '')));
  const btn = document.getElementById('pn-find');
  const box = document.createElement('div');
  box.className = 'pn-pal'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Panelde ara');
  box.innerHTML = '<div class="pn-pal-in"><input id="pn-pal-in" placeholder="Ne yapmak istiyorsun? (ör. iade, komisyon, fotoğraf)" autocomplete="off" aria-controls="pn-pal-list"><ul id="pn-pal-list" role="listbox"></ul><p class="pn-pal-k">↑ ↓ seç · Enter aç · Esc kapat</p></div>';
  document.body.appendChild(box);
  const inp = box.querySelector('input'), list = box.querySelector('ul');
  let sel = 0, res = [];
  const visible = v => { const a = document.querySelector('.sb-nav a[data-v="' + v + '"]'); return !a || !a.hidden; };
  const render = () => {
    const ws = norm(inp.value).split(/\s+/).filter(Boolean);
    res = C.map((x, i) => [x, i]).filter(([x, i]) => visible(x.v) && ws.every(w => HAY[i].includes(w)));
    if (ws.length) res.sort((a, b) => (norm(b[0].n).includes(ws[0]) ? 1 : 0) - (norm(a[0].n).includes(ws[0]) ? 1 : 0));
    res = res.map(([x]) => x);
    sel = Math.min(sel, Math.max(res.length - 1, 0));
    let g = '';
    list.innerHTML = res.length ? res.map((x, i) => (!ws.length && x.g !== g ? `<li class="pn-pal-g">${esc(g = x.g)}</li>` : '') + `<li><a href="#${x.v}" data-i="${i}"${i === sel ? ' class="sel" aria-selected="true"' : ''}>${esc(x.n)}<span>${esc(x.d)}</span></a></li>`).join('') : '<li class="pn-pal-none">Sonuç yok. Başka bir kelime dene.</li>';
    const s = list.querySelector('.sel'); if (s) s.scrollIntoView({block: 'nearest'});
  };
  const open = () => { box.hidden = false; inp.value = ''; sel = 0; render(); inp.focus(); };
  const close = () => { box.hidden = true; if (btn) btn.focus(); };
  const go = x => { if (!x) return; box.hidden = true; if (location.hash === '#' + x.v) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = x.v; };
  if (btn) btn.addEventListener('click', open);
  inp.addEventListener('input', () => { sel = 0; render(); });
  box.addEventListener('click', e => { if (e.target === box) close(); const a = e.target.closest('a[data-i]'); if (a) { e.preventDefault(); go(res[+a.dataset.i]); } });
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box.hidden ? open() : close(); return; }
    if (box.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, res.length - 1); render(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); render(); }
    if (e.key === 'Enter') { e.preventDefault(); go(res[sel]); }
  });
}
