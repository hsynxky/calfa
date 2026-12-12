// Müşteri sayfaları: Calfa Site, Mağaza Seçkisi (Evimde Gör), bakım kartı, bayi, boş saat.
{
const X = window.CALFA_PUB; if (X) {
const { R, call, root, head, esc, tl, nf, dd, dt, msg, busy, shrink, $, Q } = X;
const kvkk = '<label class="pb-in"><input type="checkbox" name="kvkk" required> <span>Bilgilerimin bu talep için işletmeyle paylaşılmasını kabul ediyorum (<a href="kvkk.html" target="_blank">KVKK</a>).</span></label>';

// ---------- Calfa Site ----------
R.site = (rec) => {
  const s = rec.site; document.documentElement.style.setProperty('--g', s.color);
  const field = (q) => { const req = q.req ? ' required' : ''; const L = `${esc(q.label)}${q.req ? '' : ' <small class="pb-small">isteğe bağlı</small>'}`;
    if (q.type === 'select') return `<label>${L}<select name="${esc(q.key)}"${req}><option value="">Seç</option>${(q.options || []).map((o) => `<option>${esc(o)}</option>`).join('')}</select></label>`;
    if (q.type === 'textarea') return `<label>${L}<textarea name="${esc(q.key)}" rows="3" maxlength="600"${req}></textarea></label>`;
    if (q.type === 'photo') return `<label>${L}<input type="file" name="__photo" accept="image/*" multiple></label><p class="pb-small">En fazla 3 fotoğraf; küçültülerek gönderilir.</p>`;
    return `<label>${L}<input name="${esc(q.key)}" type="${q.type === 'number' ? 'number' : q.type === 'date' ? 'date' : 'text'}" maxlength="200"${req}></label>`; };
  const qs = (s.questions || []).filter((q) => !q.off);
  root.innerHTML = `<section class="pb-hero" style="background:${esc(s.color)}"><p class="pb-biz" style="color:#fff;opacity:.85">${esc(rec.business)}</p><h1>${esc(s.headline || rec.business)}</h1>${s.intro ? `<p>${esc(s.intro)}</p>` : ''}${s.region ? `<p><b>Hizmet bölgesi:</b> ${esc(s.region)}</p>` : ''}${s.price_mode === 'baslangic' && s.price_from ? `<p>${tl(s.price_from)}'den başlayan fiyatlarla</p>` : ''}<a class="pb-btn" href="#form" style="background:#fff;color:${esc(s.color)};display:inline-grid;place-items:center;text-decoration:none">${esc(s.cta || 'Fiyat al')}</a></section>
  ${(s.photos || []).length ? `<div class="pb-grid">${s.photos.map((p) => `<img src="${p}" alt="Örnek iş" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px">`).join('')}</div>` : ''}
  ${(rec.refs || []).length ? `<section><h2>Tamamladığımız işler</h2><div class="pb-refs">${rec.refs.map((r) => `<article class="pb-item"><div class="pb-ba">${r.before ? `<img src="${r.before}" alt="Önce">` : ''}${r.after ? `<img src="${r.after}" alt="Sonra">` : ''}</div><b>${esc(r.title)}</b><span class="pb-small">${esc(r.scope)}${r.region ? ' · ' + esc(r.region) : ''}</span><button class="pb-btn ghost" type="button" data-ref="${esc(r.id)}" data-scope="${esc(r.scope)}">Benzerini istiyorum</button></article>`).join('')}</div></section>` : ''}
  <form class="pb-card" id="form"><h2>${esc(s.cta || 'Talep gönder')}</h2><p class="pb-small" id="ref-note" hidden></p>${qs.map(field).join('')}
  <label>Adın<input name="__name" required maxlength="80" autocomplete="name"></label><label>Telefon ya da e-posta<input name="__contact" required maxlength="120" autocomplete="tel"></label>
  <label class="hp" aria-hidden="true">Web<input name="__hp" tabindex="-1" autocomplete="off"></label>${kvkk}
  <button class="pb-btn" type="submit">Gönder</button><p class="pb-msg" id="f-m" hidden></p></form>`;
  let ref = null;
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-ref]'); if (!b) return; ref = b.dataset.ref; const n = $('#ref-note'); n.hidden = false; n.textContent = 'Seçtiğin iş: ' + b.dataset.scope; const k = $('#form [name=kapsam]') || $('#form [name=not]'); if (k && !k.value) k.value = 'Benzeri: ' + b.dataset.scope; $('#form').scrollIntoView({ behavior: 'smooth' }); });
  $('#form').addEventListener('submit', (e) => { e.preventDefault(); const f = e.target; const m = $('#f-m');
    if (!f.reportValidity()) return;
    busy(f.querySelector('button[type=submit]'), async () => { try {
      const answers = {}; for (const q of qs) if (q.type !== 'photo') answers[q.key] = f[q.key]?.value || '';
      const photos = []; const pf = f.__photo; if (pf?.files) for (const file of [...pf.files].slice(0, 3)) photos.push(await shrink(file, 900));
      await call({ action: 'lead', name: f.__name.value, contact: f.__contact.value, answers, photos, ref, kvkk: f.kvkk.checked, hp: f.__hp.value });
      f.innerHTML = '<h2>Teşekkürler</h2><p>Talebin işletmeye ulaştı. En kısa sürede seninle iletişime geçecekler.</p>'; } catch (x) { msg(m, x.message, true); } }); });
};

// ---------- Mağaza Seçkisi + Evimde Gör ----------
R.selection = (rec) => {
  const removed = new Set(rec.removed || []); const room = rec.room !== false && rec.items.some((i) => i.hex) && Q.get('oda') !== '0';
  const draw = () => {
    root.innerHTML = head(rec, `${rec.items.length} ürün${rec.valid_until ? ` · fiyat ve stok ${dd(rec.valid_until)} tarihine kadar geçerli` : ''}`) +
    `<div class="pb-grid">${rec.items.map((i) => `<article class="pb-item${removed.has(i.code) ? ' off' : ''}">${i.img ? `<img src="${i.img}" alt="">` : ''}<b>${esc(i.name)}</b><span class="pb-small">${esc(i.code)}${i.note ? ' · ' + esc(i.note) : ''}</span>${i.price != null ? `<b>${tl(i.price)}</b>` : ''}<button class="pb-btn ghost" type="button" data-rm="${esc(i.code)}">${removed.has(i.code) ? 'Geri al' : 'Listeden çıkar'}</button></article>`).join('')}</div>
    <p class="pb-small">Bu listeyi evdeki diğer karar vericiye iletebilirsin; çıkardığın ürünü işletme görür.</p>
    ${room ? roomHtml(rec.items.filter((i) => !removed.has(i.code))) : ''}
    <form class="pb-card" id="sf"><h2>Sonraki adım</h2><fieldset><label class="pb-in"><input type="radio" name="want" value="teklif" checked> Teklif istiyorum</label><label class="pb-in"><input type="radio" name="want" value="kesif"> Ölçü ve keşif istiyorum</label><label class="pb-in"><input type="radio" name="want" value="numune"> Numune istiyorum</label></fieldset>
    <label>Adın<input name="name" required maxlength="80"></label><label>Telefon<input name="contact" required maxlength="120" inputmode="tel"></label><label>Not<input name="note" maxlength="600"></label>${kvkk}<button class="pb-btn" type="submit">Gönder</button><p class="pb-msg" id="s-m" hidden></p></form>`;
    if (room) roomInit(rec.items.filter((i) => !removed.has(i.code)));
  };
  root.addEventListener('click', async (e) => { const b = e.target.closest('[data-rm]'); if (!b) return; const c = b.dataset.rm; const on = removed.has(c); try { await call({ action: on ? 'restore' : 'remove', code: c }); on ? removed.delete(c) : removed.add(c); draw(); } catch (x) { alert(x.message); } });
  root.addEventListener('submit', (e) => { if (e.target.id !== 'sf') return; e.preventDefault(); const f = e.target; busy(f.querySelector('button'), async () => { try { await call({ action: 'request', name: f.name.value, contact: f.contact.value, note: f.note.value, want: f.want.value, sample: f.want.value === 'numune' || window.__roomPick ? (window.__roomPick || '') : '' }); f.innerHTML = '<h2>Teşekkürler</h2><p>Seçimin işletmeye iletildi.</p>'; } catch (x) { msg($('#s-m'), x.message, true); } }); });
  draw();
};
const roomHtml = (items) => `<section class="pb-card"><h2>Evimde Gör</h2><p>Odanın fotoğrafını yükle, denemek istediğin yüzeyin köşelerine dokun (duvar ya da zemin), sonra bir renk seç.</p><input type="file" id="rm-f" accept="image/*"><canvas class="pb-room" id="rm-c" hidden></canvas><div class="pb-sw" id="rm-sw" hidden>${items.filter((i) => i.hex).map((i) => `<button type="button" style="background:${esc(i.hex)}" data-hex="${esc(i.hex)}" data-code="${esc(i.code)}" aria-label="${esc(i.name)}" aria-pressed="false"></button>`).join('')}</div><div class="pb-row" id="rm-tools" hidden><button class="pb-btn ghost" type="button" id="rm-reset">Köşeleri sıfırla</button></div><p class="pb-small">Renk ve ölçek yaklaşıktır; ekran ve ışık rengi değiştirir. Karar vermeden önce numune iste.</p></section>`;
function roomInit(items) {
  const f = $('#rm-f'), c = $('#rm-c'); if (!f) return; const g = c.getContext('2d'); let img = null, pts = [], hex = null;
  const paint = () => { if (!img) return; g.drawImage(img, 0, 0, c.width, c.height);
    if (pts.length >= 3 && hex) { g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
      // Işığı korumak için: önce gri tonlama, sonra rengi "multiply" ile bindir.
      const id = g.getImageData(0, 0, c.width, c.height); const p = id.data; for (let i = 0; i < p.length; i += 4) { const l = Math.min(255, (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) * 1.25); p[i] = p[i + 1] = p[i + 2] = l; } const tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height; tmp.getContext('2d').putImageData(id, 0, 0); g.drawImage(tmp, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = hex; g.fillRect(0, 0, c.width, c.height); g.restore(); }
    g.fillStyle = '#f6b81a'; pts.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, Math.max(5, c.width / 140), 0, 7); g.fill(); }); };
  f.addEventListener('change', () => { const file = f.files[0]; if (!file) return; const i = new Image(); i.onload = () => { const k = Math.min(1, 1200 / Math.max(i.width, i.height)); c.width = i.width * k; c.height = i.height * k; img = i; pts = []; c.hidden = false; $('#rm-sw').hidden = false; $('#rm-tools').hidden = false; paint(); }; i.src = URL.createObjectURL(file); });
  c.addEventListener('pointerdown', (e) => { const r = c.getBoundingClientRect(); pts.push([(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]); paint(); });
  $('#rm-sw').addEventListener('click', (e) => { const b = e.target.closest('[data-hex]'); if (!b) return; hex = b.dataset.hex; window.__roomPick = b.dataset.code; document.querySelectorAll('#rm-sw button').forEach((x) => x.setAttribute('aria-pressed', x === b)); if (pts.length < 3) alert('Önce yüzeyin en az 3 köşesine dokun.'); paint(); });
  $('#rm-reset').addEventListener('click', () => { pts = []; paint(); });
}
}
}
