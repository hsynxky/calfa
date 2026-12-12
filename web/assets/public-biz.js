// Müşteri sayfaları: bayi siparişi, bakım kartı, boş saat.
{
const X = window.CALFA_PUB, B = window.CALFA_BIZ; if (X && B) {
const { R, call, root, head, esc, tl, nf, dd, dt, msg, busy, $, Q } = X;
const kvkk = '<label class="pb-in"><input type="checkbox" name="kvkk" required> <span>Bilgilerimin bu talep için işletmeyle paylaşılmasını kabul ediyorum (<a href="kvkk.html" target="_blank">KVKK</a>).</span></label>';

// ---------- Calfa Bayi ----------
R.dealer = (rec) => {
  const P = new Map(rec.prices.map((p) => [p.code, p])); const qty = new Map(); let q = '', re = false;
  const draw = () => {
    const rows = rec.prices.filter((p) => !q || (p.code + ' ' + p.name).toLocaleLowerCase('tr-TR').includes(q));
    const lines = [...qty].filter(([, n]) => n > 0).map(([c, n]) => ({ code: c, qty: n, p: P.get(c) })); const total = lines.reduce((a, l) => a + l.qty * (l.p?.price || 0), 0);
    const bad = lines.filter((l) => l.qty % (l.p?.case_qty || 1));
    root.innerHTML = head(rec, `Bayi fiyatların${rec.updated_at ? ` · ${dd(rec.updated_at)} tarihinde güncellendi` : ''}`) +
    (rec.last_order?.length ? `<section class="pb-card"><h2>Son siparişini tekrarla</h2><p class="pb-small">Güncel fiyat, koli katı ve stokla yeniden hesaplanır; listede olmayan ürün işaretlenir.</p><div class="pb-opt"><table><tbody>${B.reorder(rec.last_order, rec.prices).map((l) => `<tr><td>${esc(l.code)} ${esc(l.name || '')}</td><td class="r">${l.qty}</td><td>${l.flag === 'yok' ? '<b>Listede yok</b>' : l.flag === 'stok' ? '<b>Stok yetersiz</b>' : l.flag === 'fiyat' ? `Fiyat ${tl(l.oldPrice)} → ${tl(l.price)}` : ''}${l.rounded ? ' · koli katına yuvarlandı' : ''}</td></tr>`).join('')}</tbody></table></div><button class="pb-btn ghost" type="button" id="d-re">Sepete aktar</button></section>` : '') +
    `<section class="pb-card"><label>Ürün ara<input id="d-q" value="${esc(q)}" placeholder="Kod ya da ad"></label><div class="pb-opt"><table><thead><tr><th>Ürün</th><th class="r">Fiyat</th><th class="r">Koli</th><th class="r">Adet</th></tr></thead><tbody>${rows.map((p) => `<tr><td><b>${esc(p.code)}</b> ${esc(p.name)}${p.stock != null && p.stock <= 0 ? ' <span class="pb-small">stokta yok</span>' : ''}</td><td class="r">${tl(p.price)}</td><td class="r">${p.case_qty}</td><td class="r"><input data-q="${esc(p.code)}" value="${qty.get(p.code) || ''}" inputmode="numeric" step="${p.case_qty}" style="width:80px" aria-label="${esc(p.name)} adet"></td></tr>`).join('')}</tbody></table></div></section>
    <form class="pb-card" id="d-f"><h2>Sipariş</h2><p>${lines.length} satır · <b>${tl(total)}</b> (KDV ve sevkiyat işletmeyle netleşir)</p>${bad.length ? `<p class="pb-msg bad">Koli adedine uymayan: ${bad.map((l) => `${esc(l.code)} (${l.p.case_qty} adetlik koli)`).join(', ')}</p>` : ''}
    <label>Not<input name="note" maxlength="600"></label><button class="pb-btn" type="submit" ${!lines.length || bad.length ? 'disabled' : ''}>Siparişi gönder</button><p class="pb-msg" id="d-m" hidden></p></form>`;
  };
  root.addEventListener('change', (e) => { const i = e.target.closest('[data-q]'); if (!i) return; qty.set(i.dataset.q, Math.max(0, Math.floor(+i.value.replace(',', '.') || 0))); draw(); });
  root.addEventListener('input', (e) => { if (e.target.id !== 'd-q') return; q = e.target.value.toLocaleLowerCase('tr-TR'); const pos = e.target.selectionStart; draw(); const n = $('#d-q'); n.focus(); n.setSelectionRange(pos, pos); });
  root.addEventListener('click', (e) => { if (e.target.id !== 'd-re') return; for (const l of B.reorder(rec.last_order, rec.prices)) if (l.flag !== 'yok' && !l.stockShort) qty.set(l.code, l.qty); re = true; draw(); });
  root.addEventListener('submit', (e) => { if (e.target.id !== 'd-f') return; e.preventDefault(); const f = e.target; busy(f.querySelector('button'), async () => { try { const lines = [...qty].filter(([, n]) => n > 0).map(([code, qty]) => ({ code, qty })); const j = await call({ action: 'order', lines, note: f.note.value, reorder: re }); qty.clear(); f.innerHTML = `<h2>Sipariş alındı</h2><p>${tl(j.total)} tutarındaki siparişin işletmenin onayına düştü.</p>`; } catch (x) { msg($('#d-m'), x.message, true); } }); });
  draw();
};

// ---------- Bakım Kartı ----------
R.service_card = (rec) => {
  const c = rec.card; const left = c.next_due ? Math.floor((new Date(c.next_due) - Date.now()) / 864e5) : null;
  if (Q.get('yaz') === '1') { document.body.classList.add('pb-print'); root.innerHTML = `<section class="pb-card pb-label"><p class="pb-biz">${esc(rec.business)}</p><h1>${esc(c.model || 'Bakım kartı')}</h1><p>Kurulum: ${dd(c.installed_at)}${c.next_due ? ` · Sıradaki bakım: ${dd(c.next_due)}` : ''}</p><div id="qr"></div><p class="pb-small">Bakım ya da parça için karekodu okutun.</p><button class="pb-btn ghost" type="button" onclick="print()">Yazdır</button></section>`; if (window.qrcode) { const q = window.qrcode(0, 'M'); q.addData(location.href.replace(/&yaz=1/, '')); q.make(); $('#qr').innerHTML = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); } return; }
  root.innerHTML = head({ ...rec, title: c.model || 'Bakım kartı' }, `Kurulum ${dd(c.installed_at)}`) +
  `<section class="pb-card"><h2>Sıradaki bakım</h2><p>${c.next_due ? `<b>${dd(c.next_due)}</b> ${left < 0 ? `· ${-left} gün geçti` : `· ${left} gün kaldı`}` : 'Tarih belirtilmedi.'}${c.interval_months ? ` · her ${c.interval_months} ayda bir` : ''}</p>${c.items.length ? `<p class="pb-small">Bakımda bakılanlar: ${c.items.map(esc).join(', ')}</p>` : ''}</section>
  <form class="pb-card" id="c-f"><h2>Ne istiyorsun?</h2><fieldset><label class="pb-in"><input type="radio" name="want" value="bakim" checked> Bakım randevusu</label><label class="pb-in"><input type="radio" name="want" value="parca"> Parça ya da sarf malzemesi</label><label class="pb-in"><input type="radio" name="want" value="ariza"> Arıza</label></fieldset>
  <label>Telefon<input name="contact" required maxlength="120" inputmode="tel"></label><label>Not<input name="note" maxlength="600"></label>${kvkk}<button class="pb-btn" type="submit">Gönder</button><p class="pb-msg" id="c-m" hidden></p></form>`;
  root.addEventListener('submit', (e) => { if (e.target.id !== 'c-f') return; e.preventDefault(); const f = e.target; busy(f.querySelector('button'), async () => { try { await call({ action: 'request', contact: f.contact.value, note: f.note.value, want: f.want.value }); f.innerHTML = '<h2>Teşekkürler</h2><p>Talebin işletmeye iletildi; seni arayacaklar.</p>'; } catch (x) { msg($('#c-m'), x.message, true); } }); });
};

// ---------- Boş Saat ----------
R.booking = (rec) => {
  const when = `${dt(rec.starts_at)} – ${new Date(rec.ends_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`;
  if (rec.status !== 'teklif') { root.innerHTML = head(rec, when) + '<section class="pb-card"><h2>Bu saat alındı</h2><p>Başka biri senden önce aldı. Bir sonraki boş saatte yine haber verilecek.</p></section>'; return; }
  root.innerHTML = head(rec, when) + `<form class="pb-card" id="b-f"><p>${esc(rec.offer)}</p><p class="pb-small">İlk onaylayan alır.</p><label>Adın<input name="name" required maxlength="80"></label><label>Telefon<input name="contact" maxlength="120" inputmode="tel"></label>${kvkk}<button class="pb-btn" type="submit">Bu saati al</button><p class="pb-msg" id="b-m" hidden></p></form>`;
  root.addEventListener('submit', (e) => { if (e.target.id !== 'b-f') return; e.preventDefault(); const f = e.target; busy(f.querySelector('button'), async () => { try { await call({ action: 'claim', name: f.name.value, contact: f.contact.value }); f.innerHTML = `<h2>Saat senin</h2><p>${esc(when)} için kaydın işletmeye iletildi.</p>`; } catch (x) { msg($('#b-m'), x.message, true); } }); });
};
}
}
