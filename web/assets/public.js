// Müşteriye açık Calfa sayfası: teklif, site, seçki, bayi, bakım kartı, teslimat provası, boş saat.
{
const cfg = window.CALFA_CFG, B = window.CALFA_BIZ;
const Q = new URLSearchParams(location.search); const T = Q.get('t') || '';
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tl = (n) => n == null || !isFinite(n) ? '-' : Number(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
const nf = (n) => Number(n || 0).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
const dd = (iso) => iso ? new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const dt = (iso) => iso ? new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
const root = $('#pb');
const call = async (body) => {
  const r = await fetch(cfg.url + '/functions/v1/biz-public', { method: 'POST', headers: { 'content-type': 'application/json', apikey: cfg.key, authorization: 'Bearer ' + cfg.key }, body: JSON.stringify({ token: T, ...body }) });
  const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || 'Bağlantı kurulamadı. Biraz sonra yeniden dene.'); return j;
};
const msg = (el, t, bad) => { el.textContent = t; el.className = 'pb-msg' + (bad ? ' bad' : ' ok'); el.hidden = false; };
const busy = async (btn, fn) => { const l = btn.textContent; btn.disabled = true; btn.textContent = 'Gönderiliyor…'; try { await fn(); } finally { btn.disabled = false; btn.textContent = l; } };
const head = (rec, sub = '') => `<header class="pb-head"><p class="pb-biz">${esc(rec.business)}</p><h1>${esc(rec.title)}</h1>${sub ? `<p class="pb-sub">${sub}</p>` : ''}</header>`;
const shrink = (file, max = 900) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)); const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); let q = 0.8, u = c.toDataURL('image/jpeg', q); while (u.length > 88000 && q > 0.3) { q -= 0.1; u = c.toDataURL('image/jpeg', q); } URL.revokeObjectURL(i.src); ok(u); }; i.onerror = no; i.src = URL.createObjectURL(file); });

// ---------- teklif ----------
function quote(rec) {
  if (rec.empty) { root.innerHTML = head(rec) + '<p class="pb-card">Teklif henüz hazır değil.</p>'; return; }
  if (Q.get('is') === '1') {
    const v = +Q.get('v'); const ok = v === rec.v && rec.approved?.v === rec.v;
    root.innerHTML = head(rec, 'Üretim sürümü kontrolü') + `<section class="pb-card ${ok ? 'pb-ok' : 'pb-bad'}"><h2>${ok ? `Bu çıktı güncel: v${v}` : `Dikkat: bu çıktı v${v}, güncel sürüm v${rec.v}`}</h2><p>${ok ? `Müşteri bu sürümü ${dt(rec.approved.at)} tarihinde onayladı.` : rec.approved?.v === rec.v ? 'Yeni sürüm onaylı. Eski çıktıyla üretim yapma; güncel iş emrini iste.' : 'Güncel sürüm henüz onaylanmadı. Üretime başlamadan işletmeye sor.'}</p></section>`; return;
  }
  const chosenHere = rec.chosen && rec.chosen.v === rec.v ? rec.chosen.option : null;
  const prodHere = rec.production && rec.production.v === rec.v && chosenHere != null;
  const diff = (o, i) => { const p = rec.prev?.options?.[i]; if (!p) return ''; const d = B.optionDiff(p, o); if (!d.added.length && !d.removed.length && !d.changed.length && d.totalFrom === d.totalTo) return ''; return `<p class="pb-diff">Önceki sürüm (v${rec.prev.v}): ${tl(d.totalFrom)} → bu sürüm ${tl(d.totalTo)}${d.daysFrom !== d.daysTo && d.daysTo != null ? ` · teslim ${d.daysFrom ?? '-'} → ${d.daysTo} gün` : ''}. ${[...d.added.map((l) => 'eklendi: ' + l.item), ...d.removed.map((l) => 'çıkarıldı: ' + l.item), ...[...new Set(d.changed.map((c) => c.item))].map((x) => 'değişti: ' + x)].map(esc).join(', ')}</p>`; };
  root.innerHTML = head(rec, `Sürüm ${rec.v} · ${dd(rec.sent_at)}${rec.valid_until ? ` · ${dd(rec.valid_until)} tarihine kadar geçerli` : ''}`) +
  (rec.questions?.length ? `<section class="pb-card"><h2>Netleştirmemiz gerekenler</h2><ol>${rec.questions.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><p class="pb-small">Cevabını aşağıdaki "Değişiklik ya da not" alanına yazabilirsin.</p></section>` : '') +
  (rec.note ? `<p class="pb-card">${esc(rec.note)}</p>` : '') +
  `<form id="q-f"><div class="pb-opts">${rec.options.map((o, i) => `<label class="pb-opt${chosenHere === i ? ' on' : ''}"><input type="radio" name="opt" value="${i}" ${chosenHere === i ? 'checked' : ''}><span class="pb-on">${esc(o.name)}</span><table><tbody>${o.lines.filter((l) => l.price).map((l) => `<tr><td>${esc(l.item)}${l.code ? ` <small>${esc(l.code)}</small>` : ''}</td><td class="r">${nf(l.qty)} ${esc(l.unit)}</td><td class="r">${tl(l.qty * l.price)}</td></tr>`).join('')}${o.lines.filter((l) => !l.price).map((l) => `<tr><td>${esc(l.item)}</td><td class="r">${nf(l.qty)} ${esc(l.unit)}</td><td class="r">dahil</td></tr>`).join('')}</tbody></table><span class="pb-tot">${tl(o.total)}</span>${o.days != null ? `<span class="pb-small">Teslim: yaklaşık ${o.days} gün</span>` : ''}${diff(o, i)}</label>`).join('')}</div>
  ${rec.excluded ? `<p class="pb-small"><b>Teklife dahil olmayanlar:</b> ${esc(rec.excluded)}</p>` : ''}
  <section class="pb-card"><h2>${chosenHere != null ? 'Seçimini değiştirebilirsin' : 'Seçimini bildir'}</h2><label>Adın<input name="name" maxlength="80" autocomplete="name" required></label><label>Not (isteğe bağlı)<input name="note" maxlength="600"></label><button class="pb-btn" type="submit">Bu seçeneği istiyorum</button><p class="pb-msg" id="q-m" hidden></p></section></form>
  <section class="pb-card"><h2>Değişiklik ya da not</h2><textarea id="q-c" rows="3" maxlength="1000" placeholder="Ör. Stor yerine zebra olursa fiyat ne olur? Montaj pazar olabilir mi?"></textarea><button class="pb-btn ghost" type="button" id="q-cb">Gönder</button><p class="pb-small">İşletme değişikliği yeni bir sürüm olarak gönderir; fiyat ve tarih farkını orada görürsün.</p><p class="pb-msg" id="q-cm" hidden></p></section>` +
  (prodHere ? `<section class="pb-card pb-prod"><h2>Üretim özeti (v${rec.v})</h2><p>Seçtiğin: <b>${esc(rec.options[chosenHere].name)}</b></p><ul>${rec.options[chosenHere].lines.map((l) => `<li>${esc(l.item)}${l.code ? ` (${esc(l.code)})` : ''}: ${nf(l.qty)} ${esc(l.unit)}</li>`).join('')}</ul>${rec.production.direction ? `<p><b>Yön ve montaj:</b> ${esc(rec.production.direction)}</p>` : ''}${rec.production.notes ? `<p>${esc(rec.production.notes)}</p>` : ''}
  ${rec.approved?.v === rec.v ? `<p class="pb-msg ok">Bu sürümü ${dt(rec.approved.at)} tarihinde onayladın. Atölye yalnızca bu sürümle çalışır.</p>` : `<p>Malzeme kodu, ölçü birimi, yön ve adetleri kontrol et. Onayladıktan sonra değişiklik yeni sürüm olur.</p><label>Adın<input id="a-n" maxlength="80" autocomplete="name"></label><button class="pb-btn" type="button" id="a-b">Üretim özetini onaylıyorum</button><p class="pb-msg" id="a-m" hidden></p>`}</section>` : '');
  $('#q-f').addEventListener('change', (e) => { if (e.target.name === 'opt') root.querySelectorAll('.pb-opt').forEach((l) => l.classList.toggle('on', l.querySelector('input').checked)); });
  $('#q-f').addEventListener('submit', (e) => { e.preventDefault(); const f = e.target; const o = f.opt.value; const m = $('#q-m'); if (o === '') return msg(m, 'Bir seçenek işaretle.', true); busy(f.querySelector('button'), async () => { try { await call({ action: 'choose', option: +o, name: f.name.value, note: f.note.value }); msg(m, 'Seçimin işletmeye iletildi. Teşekkürler.'); } catch (x) { msg(m, x.message, true); } }); });
  $('#q-cb').addEventListener('click', (e) => busy(e.target, async () => { try { await call({ action: 'change', text: $('#q-c').value }); msg($('#q-cm'), 'Notun iletildi.'); $('#q-c').value = ''; } catch (x) { msg($('#q-cm'), x.message, true); } }));
  $('#a-b')?.addEventListener('click', (e) => busy(e.target, async () => { try { await call({ action: 'approve', name: $('#a-n').value }); load(); } catch (x) { msg($('#a-m'), x.message, true); } }));
}

// ---------- teslimat provası ----------
function delivery(rec) {
  const a = rec.answers || {};
  root.innerHTML = head(rec, 'Teslimattan önce birkaç ölçü') + `<section class="pb-card">${rec.pkg?.l ? `<p>Ürünün ambalajı yaklaşık <b>${nf(rec.pkg.l)} × ${nf(rec.pkg.w)} × ${nf(rec.pkg.h)} cm</b>.</p>` : ''}<p>Kapı, asansör ve merdiveni ölçersen teslimat günü sürpriz masraf ve ikinci sefer olmaz. Emin olmadığın yeri boş bırak, işletme fotoğraflı keşif ister.</p></section>
  <form class="pb-card" id="d-f"><label>Giriş kapısının eni (cm)<input name="door_w" inputmode="decimal" value="${esc(a.door_w || '')}"></label><label>Kapının yüksekliği (cm)<input name="door_h" inputmode="decimal" value="${esc(a.door_h || '')}"></label><label>Kaçıncı kat?<input name="floor" inputmode="numeric" value="${esc(a.floor ?? '')}"></label>
  <fieldset><legend>Asansör</legend><label class="pb-in"><input type="radio" name="elevator" value="var" ${a.elevator === 'var' ? 'checked' : ''}> Var</label><label class="pb-in"><input type="radio" name="elevator" value="yok" ${a.elevator === 'yok' ? 'checked' : ''}> Yok</label></fieldset>
  <div class="pb-three"><label>Asansör iç eni<input name="elev_w" inputmode="decimal" value="${esc(a.elev_w || '')}"></label><label>Derinliği<input name="elev_d" inputmode="decimal" value="${esc(a.elev_d || '')}"></label><label>Yüksekliği<input name="elev_h" inputmode="decimal" value="${esc(a.elev_h || '')}"></label></div>
  <label>Merdiven genişliği (cm)<input name="stair_w" inputmode="decimal" value="${esc(a.stair_w || '')}"></label>
  <fieldset><legend>Merdiven dönüşü</legend><label class="pb-in"><input type="radio" name="turn" value="genis" ${a.turn === 'genis' ? 'checked' : ''}> Geniş</label><label class="pb-in"><input type="radio" name="turn" value="dar" ${a.turn === 'dar' ? 'checked' : ''}> Dar ya da döner merdiven</label></fieldset>
  <fieldset><legend>Ürünün konacağı yer boş ve hazır mı?</legend><label class="pb-in"><input type="radio" name="area" value="evet" ${a.area === 'evet' ? 'checked' : ''}> Evet</label><label class="pb-in"><input type="radio" name="area" value="hayir" ${a.area === 'hayir' ? 'checked' : ''}> Henüz değil</label></fieldset>
  <label>Not<input name="note" maxlength="300" value="${esc(a.note || '')}"></label><button class="pb-btn" type="submit">Gönder</button><p class="pb-msg" id="d-m" hidden></p></form>`;
  $('#d-f').addEventListener('submit', (e) => { e.preventDefault(); const f = e.target; const ans = Object.fromEntries(new FormData(f)); busy(f.querySelector('button'), async () => { try { await call({ action: 'answer', answers: ans }); msg($('#d-m'), 'Teşekkürler, işletmeye iletildi.'); } catch (x) { msg($('#d-m'), x.message, true); } }); });
}

const R = { quote, delivery_check: delivery };
window.CALFA_PUB = { R, call, root, head, esc, tl, nf, dd, dt, msg, busy, shrink, $, Q, T };
async function load() {
  if (!T) { root.innerHTML = '<p class="pb-card">Bağlantı eksik.</p>'; return; }
  try { const { rec } = await call({ action: 'get' }); document.title = rec.title + ' · ' + rec.business; (R[rec.kind] || ((x) => { root.innerHTML = head(x) + '<p class="pb-card">Bu bağlantı türü bu sayfada açılmıyor.</p>'; }))(rec); }
  catch (x) { root.innerHTML = `<section class="pb-card pb-bad"><h1>Sayfa açılamadı</h1><p>${esc(x.message)}</p></section>`; }
}
window.CALFA_PUB.load = load;
addEventListener('DOMContentLoaded', () => setTimeout(load, 0));
}
