// Müşteri ve şube sayfaları, ikinci grup: Şube Kontrolü (şube fotoğraf ve not ekler, merkez doğrular).
{
const X = window.CALFA_PUB; if (X) {
const { R, call, root, head, esc, dd, msg, busy, shrink, $ } = X;
R.branch_check = (rec) => {
  const draw = () => {
    const done = rec.items.filter((i) => i.verified).length;
    root.innerHTML = head({ business: rec.business, title: rec.branch || rec.title || 'Şube kontrolü' }, `${rec.items.length} maddeden ${done} tanesi doğrulandı${rec.due ? ` · son tarih ${dd(rec.due)}` : ''}. Her madde için fotoğraf ya da kısa not ekle; merkez kontrol edip onaylar.`) +
      `<section class="pb-card"><label class="pb-in" style="display:grid;gap:6px">Adın<input id="bc-n" maxlength="60" placeholder="Ör. Ayşe, sabah vardiyası"></label></section>` +
      rec.items.map((it, i) => `<section class="pb-card" data-i="${i}"><h2>${esc(it.t)}</h2>${it.hint ? `<p>${esc(it.hint)}</p>` : ''}
        ${it.verified ? '<p><b>Doğrulandı.</b></p>' : `${it.rejected ? `<p><b>Düzeltme istendi:</b> ${esc(it.rejected === true ? '' : it.rejected)}</p>` : it.sent ? '<p>Gönderildi, merkez kontrol ediyor. İstersen yenisini ekleyebilirsin.</p>' : ''}
        <form class="pb-form" data-f="${i}"><label>Fotoğraf<input type="file" name="p" accept="image/*" capture="environment"></label>${it.ask_price ? '<label>Raftaki fiyat (TL)<input name="price" inputmode="decimal"></label>' : ''}<label>Not<input name="note" maxlength="400" placeholder="Kısa açıklama"></label><button class="pb-btn" type="submit">Gönder</button><p class="pb-msg" aria-live="polite"></p></form>`}</section>`).join('') +
      '<p class="pb-small">Fotoğraf telefonunda küçültülür ve yalnızca bu kontrol için işletmeye gider. Kişi fotoğrafı çekme.</p>';
  };
  draw();
  root.addEventListener('submit', (e) => { const f = e.target.closest('[data-f]'); if (!f) return; e.preventDefault(); const m = f.querySelector('.pb-msg');
    busy(f.querySelector('button'), async () => { try {
      const file = f.p.files[0]; const photo = file ? await shrink(file, 900) : null; const note = f.note.value.trim(); if (!photo && !note) return msg(m, 'Fotoğraf ya da not ekle.', true);
      const price = f.price ? parseFloat(f.price.value.replace(',', '.')) : null;
      await call({ action: 'submit', idx: +f.dataset.f, photo, note, price: Number.isFinite(price) ? price : null, name: $('#bc-n').value.trim() });
      rec.items[+f.dataset.f].sent = true; rec.items[+f.dataset.f].rejected = false; draw(); } catch (x) { msg(m, x.message, true); } }); });
};
}
}
