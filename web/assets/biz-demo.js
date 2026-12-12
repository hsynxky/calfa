// isletmeler.html: biz-core ile küçük canlı örnekler (sunucuya bir şey gönderilmez).
(() => {
  const B = window.CALFA_BIZ; if (!B) return;
  const $ = (s) => document.getElementById(s); const n = (id) => B.num($(id).value);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tl = (x) => Math.round(x).toLocaleString('tr-TR') + ' TL';
  const on = (ids, fn) => { ids.forEach((i) => $(i)?.addEventListener('input', fn)); fn(); };
  if ($('t-out')) on(['t-p0', 't-c0', 't-c1', 't-m'], () => {
    const p = n('t-p0'); const w = B.changeWarning({ totalFrom: p, totalTo: p, costFrom: n('t-c0'), costTo: n('t-c1') }, n('t-m') / 100);
    $('t-out').innerHTML = w ? `<p class="${w.under ? 'warn' : ''}">${esc(w.text)}</p>${w.targetPrice ? `<p>Hedef marjı koruyan fiyat: <b>${tl(w.targetPrice)}</b></p>` : ''}` : '<p>Maliyet değişmedi; fiyat aynı kalabilir.</p>';
  });
  if ($('s-out')) on(['s-r', 's-d'], () => {
    const rooms = $('s-r').value.split(',').map((s) => s.trim()).filter(Boolean); const doneRooms = new Set($('s-d').value.split(',').map((s) => s.trim().toLocaleLowerCase('tr-TR')));
    const list = B.shotList('emlak', rooms, []); const done = Object.fromEntries(list.filter((s) => doneRooms.has(s.room.toLocaleLowerCase('tr-TR'))).map((s) => [s.id, true]));
    const w = B.shotWarnings('emlak', list, done, rooms);
    $('s-out').innerHTML = `<p><b>${Object.keys(done).length}/${list.length}</b> kare çekildi.</p>${w.length ? `<ul>${w.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p>Çekim listesi tamam.</p>'}`;
  });
  if ($('k-out')) on(['k-n', 'k-a', 'k-b'], () => {
    const k = Math.max(1, n('k-n')); const a = n('k-a'), b = n('k-b') * k;
    $('k-out').innerHTML = `<ul><li>Sadece mekân: ${tl(a)} · kişi başı <b>${(a / k).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} TL</b></li><li>Mekân + menü: ${tl(b)} · kişi başı <b>${(b / k).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} TL</b></li></ul><p>Fark: ${tl(b - a)}. Bu iki satırı müşteriye tek mesajla gönderirsin.</p>`;
  });
  if ($('b-out')) on(['b-a', 'b-b'], () => {
    const prices = [{ code: 'K-10', name: 'Koli bandı', price: 45, case_qty: 12, stock: 240 }, { code: 'K-20', name: 'Streç film', price: 108, case_qty: 6, stock: 4 }];
    const r = B.reorder([{ code: 'K-10', qty: n('b-a'), price: 40 }, { code: 'K-20', qty: n('b-b'), price: 108 }], prices);
    $('b-out').innerHTML = `<ul>${r.map((l) => `<li>${esc(l.name)}: <b>${l.qty}</b> adet${l.rounded ? ' (koli katına yuvarlandı)' : ''} · ${tl(l.line)}${l.flag === 'fiyat' ? ` · fiyat ${tl(l.oldPrice)} → ${tl(l.price)}` : ''}${l.stockShort ? ' · <span class="warn">stok yetersiz, bayiye söylenir</span>' : ''}</li>`).join('')}</ul>`;
  });
})();
