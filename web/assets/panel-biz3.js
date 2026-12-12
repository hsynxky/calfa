// Saha araçları: Calfa Emlak (çekim, plan, gösterim, mülk sahibi raporu), Calfa Oto (çekim ve teslim dosyası), Keşif Defteri.
// Fotoğraflar Calfa'ya yüklenmez: cihaza indirilir, karşılaştırma için küçük kopyası bu tarayıcıda (IndexedDB) durur.
{
const P = window.CALFA_PANEL, B = window.CALFA_BIZ, H = window.CALFA_BIZP;
if (P && B && H) {
const { sb, S, $, esc, view, toast, ago, tl, numIn, fmtIn, headNo, kpi, canWrite, canAnswer, needStore, VIEWS } = P;
const { tok, clone, dt, dd, val, recs, put, del, empty, opts, st } = H;
const wrapView = () => { const V = document.createElement('div'); V.append(...view.childNodes); view.append(V); return V; };

// ---------- yerel küçük resim deposu ----------
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('calfa-shots', 1); r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const thumbPut = async (k, v) => { try { const db = await idb(); await new Promise((ok) => { const tx = db.transaction('t', 'readwrite'); tx.objectStore('t').put(v, k); tx.oncomplete = ok; tx.onerror = ok; }); } catch (_) {} };
const thumbGet = async (k) => { try { const db = await idb(); return await new Promise((ok) => { const q = db.transaction('t').objectStore('t').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); } catch (_) { return null; } };
const dl = (url, name) => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); };
const safe = (s) => String(s || '').toLocaleLowerCase('tr-TR').replace(/[^a-z0-9ğüşöçı]+/gi, '-').slice(0, 40);

// ---------- rehberli çekim ----------
// shots: [{id, room, shot}], key: kayıt kimliği + oturum. onShot(id, meta) her kayıtta çağrılır.
function cameraTour(host, shots, key, onShot) {
  let i = shots.findIndex((s) => !s.done); if (i < 0) i = 0;
  host.innerHTML = `<div class="bz-cam"><p class="pn-p" id="ct-l"></p><div class="bz-camw"><video id="ct-v" playsinline muted></video><canvas id="ct-g" class="ov" aria-hidden="true"></canvas></div>
  <div class="pn-row" style="flex-wrap:wrap"><button class="btn pri" type="button" id="ct-shot">Çek</button><button class="btn" type="button" id="ct-skip">Sonraki</button><label class="btn">Galeriden seç<input type="file" accept="image/*" id="ct-file" hidden></label><button class="btn" type="button" id="ct-end">Bitir</button></div>
  <div id="ct-prev"></div><p class="pn-sm">Çizgiler dikey kenarları ve ufku düz tutman için. Calfa duvarı taşımaz, odayı genişletmez, kusuru silmez.</p></div>`;
  let stream = null; const v = $('#ct-v'), g = $('#ct-g');
  const label = () => { const s = shots[i]; $('#ct-l').innerHTML = `<b>${i + 1}/${shots.length}</b> · ${esc(s.room)}: ${esc(s.shot)}${s.done ? ' <span class="pn-tag ok">çekildi</span>' : ''}`; };
  const grid = () => { const w = g.width = g.clientWidth, h = g.height = g.clientHeight; const c = g.getContext('2d'); c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; for (const x of [w / 3, 2 * w / 3]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (const y of [h / 3, 2 * h / 3]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.strokeStyle = 'rgba(246,184,26,.9)'; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); };
  const stop = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; };
  (async () => { try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } }, audio: false }); v.srcObject = stream; await v.play(); grid(); } catch (_) { $('.bz-camw').innerHTML = '<p class="pn-p">Kamera açılamadı. "Galeriden seç" ile fotoğraf ekleyebilirsin.</p>'; } })();
  label();
  const review = (src) => {
    const W = Math.min(1600, src.width), Hh = Math.round(src.height * W / src.width);
    const c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d'); x.drawImage(src, 0, 0, W, Hh);
    const sm = document.createElement('canvas'); sm.width = 64; sm.height = Math.max(1, Math.round(64 * Hh / W)); sm.getContext('2d').drawImage(c, 0, 0, sm.width, sm.height);
    const px = sm.getContext('2d').getImageData(0, 0, sm.width, sm.height).data; let L = 0, hi = 0, lo = 0; for (let k = 0; k < px.length; k += 4) { const l = px[k] * .3 + px[k + 1] * .59 + px[k + 2] * .11; L += l; if (l > 245) hi++; if (l < 20) lo++; } const n = px.length / 4; L /= n;
    const warn = hi / n > 0.2 ? 'Pencere ya da ışık çok parlak: aynı açıdan daha karanlık ikinci bir poz çek.' : L < 55 || lo / n > 0.35 ? 'Kare karanlık: ışıkları aç ya da ikinci poz çek.' : '';
    const masks = [];
    $('#ct-prev').innerHTML = `<div class="bz-camw"><canvas id="ct-pc" style="width:100%;touch-action:none"></canvas></div>${warn ? `<div class="pn-note">${esc(warn)}</div>` : ''}<p class="pn-sm">Plaka, yüz, aile fotoğrafı ya da evrak varsa üzerine sürükleyerek kutu çiz: paylaşım kopyasında bulanıklaşır. Özgün kare ayrı kaydedilir.</p><div class="pn-row"><button class="btn pri" type="button" id="ct-ok">Kaydet</button><button class="btn" type="button" id="ct-no">Yeniden çek</button></div>`;
    const pc = $('#ct-pc'); pc.width = W; pc.height = Hh; const p2 = pc.getContext('2d');
    const draw = () => { p2.drawImage(c, 0, 0); for (const m of masks) { const s2 = document.createElement('canvas'); s2.width = Math.max(1, m.w / 18); s2.height = Math.max(1, m.h / 18); s2.getContext('2d').drawImage(c, m.x, m.y, m.w, m.h, 0, 0, s2.width, s2.height); p2.imageSmoothingEnabled = false; p2.drawImage(s2, 0, 0, s2.width, s2.height, m.x, m.y, m.w, m.h); p2.imageSmoothingEnabled = true; } };
    draw(); let s0 = null;
    const pt = (e) => { const r = pc.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * Hh / r.height]; };
    pc.addEventListener('pointerdown', (e) => { s0 = pt(e); pc.setPointerCapture(e.pointerId); });
    pc.addEventListener('pointerup', (e) => { if (!s0) return; const [a, b] = pt(e); const m = { x: Math.min(a, s0[0]), y: Math.min(b, s0[1]), w: Math.abs(a - s0[0]), h: Math.abs(b - s0[1]) }; s0 = null; if (m.w > 8 && m.h > 8) { masks.push(m); draw(); } });
    $('#ct-no').addEventListener('click', () => { $('#ct-prev').innerHTML = ''; });
    $('#ct-ok').addEventListener('click', async () => {
      const s = shots[i]; const base = `calfa-${safe(key)}-${safe(s.room)}-${safe(s.shot)}`;
      dl(c.toDataURL('image/jpeg', 0.9), base + '-ozgun.jpg'); if (masks.length) dl(pc.toDataURL('image/jpeg', 0.88), base + '-paylasim.jpg');
      const t = document.createElement('canvas'); t.width = 240; t.height = Math.round(240 * Hh / W); t.getContext('2d').drawImage(masks.length ? pc : c, 0, 0, t.width, t.height);
      await thumbPut(key + ':' + s.id, t.toDataURL('image/jpeg', 0.7));
      s.done = true; onShot(s.id, { at: new Date().toISOString(), luma: Math.round(L), second: !!warn, masked: masks.length });
      $('#ct-prev').innerHTML = ''; const nx = shots.findIndex((z, k) => k > i && !z.done); i = nx >= 0 ? nx : Math.min(i + 1, shots.length - 1); label();
    });
  };
  $('#ct-shot').addEventListener('click', () => { if (!stream) return toast('Kamera yok; galeriden seç.', true); const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); review(c); });
  $('#ct-file').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { review(im); URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(f); e.target.value = ''; });
  $('#ct-skip').addEventListener('click', () => { i = (i + 1) % shots.length; label(); });
  $('#ct-end').addEventListener('click', () => { stop(); host.innerHTML = ''; onShot(null); });
  return stop;
}
// Sesli not: konuşma sunucuda yazıya çevrilir (Workers AI Whisper, /api/stt); tarayıcının kendi tanıması kullanılmaz.
const speech = (btn, area) => { const lbl = btn.textContent; let m = null;
  btn.addEventListener('click', () => { const D = window.CALFA_DICTATE; if (!D || !D.CAN) { toast('Bu tarayıcıda sesle yazma açılamadı. Yazarak devam et.', true); return; }
    if (m) { m.stop(); return; }
    m = D.Mic({ silenceMs: 1600, maxMs: 30000, noSpeechMs: 8000, onEnd: (audio) => { m = null; btn.textContent = lbl; btn.classList.remove('pri'); if (!audio) return; btn.disabled = true; btn.textContent = 'Yazıya çevriliyor…';
      D.stt(audio).then((t) => { t = D.clean(t); if (t) { area.value = (area.value ? area.value.trimEnd() + ' ' : '') + t; area.dispatchEvent(new Event('input', { bubbles: true })); } else toast('Ses anlaşılamadı, tekrar dene.', true); }).catch(() => toast('Ses yazıya çevrilemedi. Yazarak devam et.', true)).finally(() => { btn.disabled = false; btn.textContent = lbl; }); } });
    m.start().then(() => { btn.textContent = 'Dinliyorum, bitirmek için dokun'; btn.classList.add('pri'); }).catch((e) => { m = null; toast(D.err(e), true); }); }); };

// ---------- Calfa Emlak ----------
const EST = { aktif: 'Portföyde', satildi: 'Satıldı / kiralandı', kapali: 'Kapalı' };
async function vEmlak() {
  if (needStore()) return;
  if (st.pid) return portfolio(st.pid);
  view.innerHTML = headNo('Calfa Emlak', 'Evi terk etmeden eksik çekimi yakala, alıcının soracağı bilgiyi kaynağıyla tut, gösterim notlarını itiraza ve yeni çekim görevine bağla, mülk sahibine haftalık özet ver. İlk sürüm ofis içi dosyadır; ilan yayınlamaz.', canAnswer() ? '<button class="btn pri" type="button" id="em-new">Yeni portföy</button>' : '') + '<div id="em"><p class="pn-p">Yükleniyor…</p></div>';
  $('#em-new')?.addEventListener('click', async () => { const r = await put({ kind: 'portfolio', title: 'Yeni portföy', status: 'aktif', data: { rooms: ['Salon', 'Mutfak', 'Yatak odası', 'Banyo', 'Balkon'], facts: [{ k: 'Aidat', v: '', src: '' }, { k: 'Otopark', v: '', src: '' }, { k: 'Isınma', v: '', src: '' }, { k: 'Bina yaşı', v: '', src: '' }, { k: 'Tapu durumu', v: '', src: '' }], defects: [], shots: {} } }); if (r) { st.pid = r.id; vEmlak(); } });
  const [ps, sh] = await Promise.all([recs('portfolio'), recs('showing')]); const box = $('#em'); if (!box) return;
  if (!ps.length) { box.innerHTML = empty('Henüz portföy yok.', 'Yeni portföy aç, odaları gir ve rehberli çekime başla.'); return; }
  box.innerHTML = `<section class="pn-card"><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Portföy</th><th>Çekim</th><th>Doğrulanmamış bilgi</th><th>Gösterim</th><th>Durum</th></tr></thead><tbody>${ps.map((p) => { const d = p.data || {}; const list = B.shotList('emlak', d.rooms, d.defects); const done = list.filter((s) => d.shots?.[s.id]).length; const unv = (d.facts || []).filter((f) => !f.v || !f.src).length; const n = sh.filter((s) => s.parent_id === p.id).length; return `<tr><td><a href="#emlak" data-p="${p.id}">${esc(p.title)}</a></td><td>${done}/${list.length}</td><td>${unv ? `<span class="pn-tag warn">${unv}</span>` : '<span class="pn-tag ok">Tamam</span>'}</td><td>${n}</td><td>${esc(EST[p.status] || p.status)}</td></tr>`; }).join('')}</tbody></table></div></section>`;
  box.addEventListener('click', (e) => { const a = e.target.closest('[data-p]'); if (!a) return; e.preventDefault(); st.pid = a.dataset.p; vEmlak(); });
}
async function portfolio(id) {
  const { data: p } = await sb.from('biz_records').select('*').eq('id', id).single(); if (!p) { st.pid = null; return vEmlak(); }
  const sh = (await recs('showing', (x) => x.eq('parent_id', id))).sort((a, b) => new Date(a.starts_at || a.created_at) - new Date(b.starts_at || b.created_at));
  const d = clone(p.data); d.shots = d.shots || {}; d.pins = d.pins || [];
  const list = B.shotList('emlak', d.rooms, d.defects).map((s) => ({ ...s, done: !!d.shots[s.id] }));
  const warns = B.shotWarnings('emlak', list, d.shots, d.rooms);
  // Gösterim itirazları ve çekim görevine bağlama
  const objCount = {}; for (const s of sh) for (const o of s.data?.objections || []) objCount[o] = (objCount[o] || 0) + 1;
  const balcony = sh.filter((s) => /balkon/i.test(s.data?.note || '')); const balShot = list.find((s) => s.id.endsWith(':baglanti'));
  const after = balShot && d.shots[balShot.id] ? balcony.filter((s) => new Date(s.starts_at || s.created_at) > new Date(d.shots[balShot.id].at)).length : null;
  const tasks = [...(balcony.length >= 2 && balShot && !d.shots[balShot.id] ? [`${balcony.length} gösterimde balkon soruldu: "${balShot.room}: ${balShot.shot}" fotoğrafını ekle.`] : []), ...(d.facts || []).filter((f) => !f.v || !f.src).map((f) => `${f.k} bilgisini kaynağıyla gir.`), ...warns];
  const answerQ = (qq) => { const t = qq.toLocaleLowerCase('tr-TR'); const f = (d.facts || []).find((x) => t.includes(x.k.toLocaleLowerCase('tr-TR').split(' ')[0])); if (!f) return { ok: false, t: 'Bu konuda kayıtlı bilgi yok. Önce bilgiyi kaynağıyla gir; Calfa kaynağı olmayan cevap yazmaz.' }; if (!f.v || !f.src) return { ok: false, t: `${f.k} bilgisi ${!f.v ? 'boş' : 'kaynaksız'}. Kaynağını gir, sonra cevapla.` }; return { ok: true, t: `${f.k}: ${f.v} (kaynak: ${f.src}).` }; };
  const week = sh.filter((s) => Date.now() - new Date(s.starts_at || s.created_at) < 7 * 864e5);
  const report = `${p.title} için haftalık özet\n\nBu hafta ${week.length} gösterim yapıldı (toplam ${sh.length}).${Object.keys(objCount).length ? `\nEn sık konuşulan konular: ${Object.entries(objCount).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`).join(', ')}.` : ''}${(d.facts || []).filter((f) => !f.v || !f.src).length ? `\nTamamlanacak bilgi ve belgeler: ${(d.facts || []).filter((f) => !f.v || !f.src).map((f) => f.k).join(', ')}.` : ''}\nGelecek hafta: ${tasks.slice(0, 3).join(' ') || 'gösterimlere devam.'}\n\nAlıcıların adları paylaşılmaz.`;
  view.innerHTML = headNo(esc(p.title), `${list.filter((s) => s.done).length}/${list.length} kare çekildi · ${sh.length} gösterim`, '<button class="btn" type="button" id="em-back">Tüm portföyler</button>') +
  `<div class="pn-note">Sosyal medyada ilan paylaşacaksan EİDS doğrulamalı ilan bağlantısı zorunludur; görsel ve açıklama aynı taşınmaza ait olmalıdır. Calfa ilan yayınlamaz, bu dosya ofis içindir.</div>
  <section class="pn-card"><h2>Portföy</h2><div class="pn-form bz-grid"><label>Başlık (iç kullanım)<input id="em-t" value="${esc(p.title)}" maxlength="120"></label><label>Durum<select id="em-s">${opts(EST, p.status)}</select></label><label class="wide">Odalar (virgülle; aynı odayı iki kez yazma)<input id="em-r" value="${esc((d.rooms || []).join(', '))}"></label><label class="wide">Mülk sahibinin belirttiği kusurlar (virgülle)<input id="em-d" value="${esc((d.defects || []).join(', '))}" placeholder="Ör. banyo tavanında rutubet izi"></label></div>
  <h3>Bilgiler ve kaynakları</h3><div class="pn-tbl-w"><table class="pn-tbl bz-lines"><thead><tr><th>Bilgi</th><th>Değer</th><th>Kaynak</th><th></th></tr></thead><tbody>${(d.facts || []).map((f, k) => `<tr><td><input data-fk="${k}" value="${esc(f.k)}"></td><td><input data-fv="${k}" value="${esc(f.v)}"></td><td><input data-fs="${k}" value="${esc(f.src)}" placeholder="Ör. yönetim, tapu, mülk sahibi"></td><td>${f.v && f.src ? '<span class="pn-tag ok">Kaynaklı</span>' : '<span class="pn-tag warn">Eksik</span>'}</td></tr>`).join('')}</tbody></table></div>
  ${canAnswer() ? '<div class="pn-row"><button class="btn sm" type="button" id="em-af">Bilgi ekle</button><button class="btn pri" type="button" id="em-save">Kaydet</button></div>' : ''}</section>
  <section class="pn-card"><h2>Çekim</h2>${warns.length ? `<div class="pn-note"><b>Daireden çıkmadan:</b> ${warns.slice(0, 4).map(esc).join(' ')}</div>` : '<p class="pn-p"><span class="pn-tag ok">Çekim listesi tamam</span></p>'}
  <ul class="bz-shots">${list.map((s) => `<li class="${s.done ? 'ok' : ''}" data-sid="${esc(s.id)}"><span>${s.done ? '✓' : '○'}</span><b>${esc(s.room)}</b> ${esc(s.shot)}${d.shots[s.id]?.second ? ' <small class="pn-sm">ikinci poz önerildi</small>' : ''}<img alt="" hidden></li>`).join('')}</ul>
  ${canAnswer() ? '<div class="pn-row"><button class="btn pri" type="button" id="em-cam">Rehberli çekime başla</button></div>' : ''}<div id="em-camh"></div></section>
  <section class="pn-card"><h2>Plan üzerinde gez</h2><p class="pn-sm">Mevcut planı yükle, odaları plana sabitle. Calfa görselden metrekare ya da resmi plan üretmez.</p>${d.plan ? `<div class="bz-plan" id="em-plan"><img src="${d.plan}" alt="Kat planı">${d.pins.map((x, k) => `<span class="bz-pin" style="left:${x.x * 100}%;top:${x.y * 100}%" title="${esc(x.room)}">${k + 1}</span>`).join('')}</div><p class="pn-sm">${d.pins.map((x, k) => `${k + 1}: ${esc(x.room)}`).join(' · ') || 'Plana dokun, oda seç.'}</p><label class="pn-form">Sabitlenecek oda<select id="em-pr">${(d.rooms || []).map((r) => `<option>${esc(r)}</option>`).join('')}</select></label>` : ''}${canAnswer() ? '<input type="file" id="em-pf" accept="image/*">' : ''}</section>
  <section class="pn-card"><h2>Gösterimler</h2><div class="pn-form bz-grid"><label>Tarih<input type="datetime-local" id="sh-at"></label><label>Alıcı (isimsiz)<input id="sh-who" placeholder="Ör. Alıcı ${sh.length + 1}" maxlength="40"></label><label class="wide">Gösterim notu<textarea id="sh-n" rows="2" maxlength="1500" placeholder="Ör. Balkon hangi odadan açılıyor diye sordu, aidatı yüksek buldu."></textarea></label></div>
  ${canAnswer() ? '<div class="pn-row"><button class="btn sm" type="button" id="sh-mic">Sesle yaz</button><button class="btn pri sm" type="button" id="sh-add">Gösterimi kaydet</button></div>' : ''}
  ${sh.length ? `<ul class="pn-pay">${sh.slice().reverse().map((s) => `<li><span>${dd(s.starts_at || s.created_at)} · ${esc(s.title)}: ${esc(s.data?.note || '')}</span><b>${(s.data?.objections || []).map((o) => `<span class="pn-tag">${esc(o)}</span>`).join(' ')}</b></li>`).join('')}</ul>` : ''}
  ${balcony.length ? `<p class="pn-p">Balkon sorusu ${balcony.length} gösterimde geçti${after != null ? `; fotoğraf eklendikten sonra ${after} gösterimde tekrar soruldu` : ''}.${sh.length < 5 ? ' Örneklem az, yalnızca adet gösteriliyor.' : ''}</p>` : ''}</section>
  <section class="pn-card"><h2>Alıcı sorusu</h2><div class="pn-row"><input id="aq" placeholder="Ör. Otopark kapalı mı?" style="min-width:280px"><button class="btn" type="button" id="aq-go">Cevap taslağı</button></div><p class="pn-res" id="aq-r" hidden></p></section>
  <section class="pn-card"><h2>Mülk sahibine haftalık özet</h2><p class="pn-res" id="em-rep">${esc(report)}</p><div class="pn-row"><button class="btn sm pri" type="button" data-copy="em-rep">Kopyala</button></div></section>
  ${canWrite() ? '<div class="pn-row"><button class="btn danger" type="button" id="em-del">Portföyü sil</button></div>' : ''}`;
  const V = wrapView();
  for (const li of V.querySelectorAll('[data-sid]')) thumbGet(id + ':' + li.dataset.sid).then((u) => { if (u) { const im = li.querySelector('img'); im.src = u; im.hidden = false; } });
  const read = () => { d.rooms = [...new Set($('#em-r').value.split(',').map((x) => x.trim()).filter(Boolean))]; d.defects = $('#em-d').value.split(',').map((x) => x.trim()).filter(Boolean); d.facts = (d.facts || []).map((f, k) => ({ k: V.querySelector(`[data-fk="${k}"]`).value.trim(), v: V.querySelector(`[data-fv="${k}"]`).value.trim(), src: V.querySelector(`[data-fs="${k}"]`).value.trim() })).filter((f) => f.k); };
  const save = async (msg) => { read(); if (await put({ ...p, title: $('#em-t').value.trim() || 'Portföy', status: $('#em-s').value, data: d })) { if (msg) toast(msg); portfolio(id); } };
  const sm = $('#sh-mic'); if (sm) speech(sm, $('#sh-n'));
  $('#em-pf')?.addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = async () => { const k = Math.min(1, 1000 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); let q = 0.8, u = c.toDataURL('image/jpeg', q); while (u.length > 90000 && q > 0.3) { q -= 0.1; u = c.toDataURL('image/jpeg', q); } d.plan = u; d.pins = []; await save('Plan yüklendi. Odaları sabitlemek için plana dokun.'); }; im.src = URL.createObjectURL(f); });
  $('#em-plan')?.addEventListener('click', async (e) => { if (!canAnswer()) return; const r = e.currentTarget.getBoundingClientRect(); d.pins = d.pins.filter((x) => x.room !== $('#em-pr').value); d.pins.push({ room: $('#em-pr').value, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }); await save(); });
  V.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.id === 'em-back') { st.pid = null; vEmlak(); }
    if (t.id === 'em-save') save('Kaydedildi');
    if (t.id === 'em-af') { read(); d.facts.push({ k: 'Yeni bilgi', v: '', src: '' }); await put({ ...p, data: d }); portfolio(id); }
    if (t.id === 'em-del') { if (await del(id)) { st.pid = null; vEmlak(); } }
    if (t.id === 'em-cam') { read(); cameraTour($('#em-camh'), list, id, async (sid, meta) => { if (!sid) return portfolio(id); d.shots[sid] = meta; await sb.from('biz_records').update({ data: d }).eq('id', id); }); }
    if (t.id === 'sh-add') { const n = $('#sh-n').value.trim(); if (!n) return toast('Gösterim notunu yaz.', true); const at = $('#sh-at').value ? new Date($('#sh-at').value).toISOString() : new Date().toISOString(); if (await put({ kind: 'showing', parent_id: id, title: $('#sh-who').value.trim() || 'Alıcı ' + (sh.length + 1), status: 'acik', starts_at: at, data: { note: n, objections: B.objections(n) } })) { toast('Gösterim kaydedildi'); portfolio(id); } }
    if (t.id === 'aq-go') { const r = answerQ($('#aq').value); const o = $('#aq-r'); o.hidden = false; o.textContent = r.t; o.classList.toggle('bad', !r.ok); }
  });
}

// ---------- Calfa Oto ----------
async function vOto() {
  if (needStore()) return;
  if (st.vid) return vehicle(st.vid);
  view.innerHTML = headNo('Calfa Oto', 'Araç çekimi için rehber: dört köşe, iki yan, kabin, gösterge, bagaj ve beyan edilen kusurlar. Plaka ve yüzleri paylaşım kopyasında kapatırsın. Teslimde aynı açıları yeniden çekip ilk dosyayla karşılaştırırsın. Hasarı gizlemez, ekspertiz sonucu üretmez, ilan yayınlamaz.', canAnswer() ? '<button class="btn pri" type="button" id="ot-new">Yeni araç</button>' : '') + '<div id="ot"><p class="pn-p">Yükleniyor…</p></div>';
  $('#ot-new')?.addEventListener('click', async () => { const r = await put({ kind: 'vehicle', title: 'Yeni araç', status: 'aktif', data: { defects: [], sessions: [{ kind: 'ilan', at: new Date().toISOString(), km: null, equip: '', shots: {} }] } }); if (r) { st.vid = r.id; vOto(); } });
  const vs = await recs('vehicle'); const box = $('#ot'); if (!box) return;
  box.innerHTML = vs.length ? `<section class="pn-card"><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Araç</th><th>Çekim</th><th>Teslim çekimi</th><th>Uyarı</th></tr></thead><tbody>${vs.map((v) => { const d = v.data || {}; const s0 = d.sessions?.[0] || {}; const list = B.shotList('oto', [], d.defects); const dl2 = d.sessions?.find((x) => x.kind === 'teslim'); return `<tr><td><a href="#oto" data-vh="${v.id}">${esc(v.title)}</a></td><td>${list.filter((s) => s0.shots?.[s.id]).length}/${list.length}</td><td>${dl2 ? dd(dl2.at) : '-'}</td><td>${otoWarn(d).map((w) => `<span class="pn-tag warn">${esc(w)}</span>`).join(' ') || '-'}</td></tr>`; }).join('')}</tbody></table></div></section>` : empty('Henüz araç yok.', 'Yeni araç ekle, rehberli çekime başla.');
  box.addEventListener('click', (e) => { const a = e.target.closest("[data-vh]"); if (!a) return; e.preventDefault(); st.vid = a.dataset.vh; vOto(); });
}
const otoWarn = (d) => { const s = d.sessions || []; const w = []; for (let k = 1; k < s.length; k++) { if (s[k].km != null && s[k - 1].km != null && (s[k].km < s[k - 1].km || s[k].km - s[k - 1].km > 2000)) w.push(`Kilometre ${fmtIn(s[k - 1].km)} → ${fmtIn(s[k].km)}: doğrula`); if (s[k].equip && s[k - 1].equip && s[k].equip.trim() !== s[k - 1].equip.trim()) w.push('Donanım bilgisi farklı: doğrula'); } return w; };
async function vehicle(id) {
  const { data: r } = await sb.from('biz_records').select('*').eq('id', id).single(); if (!r) { st.vid = null; return vOto(); }
  const d = clone(r.data); d.sessions = d.sessions?.length ? d.sessions : [{ kind: 'ilan', at: new Date().toISOString(), shots: {} }];
  const si = Math.min(+(st.vs ?? d.sessions.length - 1), d.sessions.length - 1); const ses = d.sessions[si];
  const list = B.shotList('oto', [], d.defects).map((s) => ({ ...s, done: !!ses.shots?.[s.id] })); const warns = [...otoWarn(d), ...B.shotWarnings('oto', list, ses.shots || {}, [])];
  view.innerHTML = headNo(esc(r.title), `${d.sessions.length} çekim oturumu`, '<button class="btn" type="button" id="ot-back">Tüm araçlar</button>') +
  `<section class="pn-card"><h2>Araç</h2><div class="pn-form bz-grid"><label>Marka, model, yıl<input id="ot-t" value="${esc(r.title)}" maxlength="120"></label><label class="wide">Beyan edilen kusurlar (virgülle)<input id="ot-d" value="${esc((d.defects || []).join(', '))}" placeholder="Ör. sağ arka çamurlukta çizik"></label></div></section>
  <section class="pn-card"><h2>Çekim oturumu</h2><div class="pn-tabs" role="tablist">${d.sessions.map((s, k) => `<button type="button" role="tab" aria-selected="${k === si}" data-ses="${k}">${s.kind === 'teslim' ? 'Teslim' : 'İlan'} · ${dd(s.at)}</button>`).join('')}</div>
  <div class="pn-form bz-grid"><label>Kilometre<input id="ot-km" value="${val(ses.km)}" inputmode="numeric"></label><label class="wide">Donanım özeti<input id="ot-eq" value="${esc(ses.equip || '')}" maxlength="300" placeholder="Ör. sunroof, geri görüş kamerası, otomatik vites"></label></div>
  ${warns.length ? `<div class="pn-note">${warns.map(esc).join(' · ')}</div>` : ''}
  <ul class="bz-shots">${list.map((s) => `<li class="${s.done ? 'ok' : ''}" data-sid="${esc(s.id)}"><span>${s.done ? '✓' : '○'}</span><b>${esc(s.shot)}</b>${ses.shots?.[s.id]?.masked ? ' <small class="pn-sm">maskeli kopya var</small>' : ''}<img alt="" hidden>${si > 0 ? '<img alt="" hidden data-prev>' : ''}</li>`).join('')}</ul>
  ${canAnswer() ? `<div class="pn-row" style="flex-wrap:wrap"><button class="btn" type="button" id="ot-save">Kaydet</button><button class="btn pri" type="button" id="ot-cam">Rehberli çekim</button>${d.sessions.every((s) => s.kind !== 'teslim') ? '<button class="btn" type="button" id="ot-deliv">Teslim çekimi başlat</button>' : ''}</div>` : ''}<div id="ot-camh"></div>
  <p class="pn-sm">Teslim çekiminde aynı açılar çekilir; bu tarayıcıda ilk çekimin küçük kopyası varsa yan yana görünür. Asıl dosyalar cihazına iner.</p></section>
  ${canWrite() ? '<div class="pn-row"><button class="btn danger" type="button" id="ot-del">Aracı sil</button></div>' : ''}`;
  const V = wrapView();
  for (const li of V.querySelectorAll('[data-sid]')) { thumbGet(id + ':' + si + ':' + li.dataset.sid).then((u) => { if (u) { const im = li.querySelector('img:not([data-prev])'); im.src = u; im.hidden = false; } }); if (si > 0) thumbGet(id + ':0:' + li.dataset.sid).then((u) => { if (u) { const im = li.querySelector('img[data-prev]'); im.src = u; im.hidden = false; im.title = 'İlk çekim'; } }); }
  const read = () => { d.defects = $('#ot-d').value.split(',').map((x) => x.trim()).filter(Boolean); ses.km = numIn($('#ot-km').value); ses.equip = $('#ot-eq').value.trim(); };
  V.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.id === 'ot-back') { st.vid = null; st.vs = null; vOto(); }
    if (t.dataset.ses != null) { st.vs = +t.dataset.ses; vehicle(id); }
    if (t.id === 'ot-save') { read(); if (await put({ ...r, title: $('#ot-t').value.trim() || 'Araç', data: d })) { toast('Kaydedildi'); vehicle(id); } }
    if (t.id === 'ot-deliv') { read(); d.sessions.push({ kind: 'teslim', at: new Date().toISOString(), km: null, equip: '', shots: {} }); st.vs = d.sessions.length - 1; if (await put({ ...r, data: d })) vehicle(id); }
    if (t.id === 'ot-cam') { read(); cameraTour($('#ot-camh'), list, id + ':' + si, async (sid, meta) => { if (!sid) return vehicle(id); ses.shots = { ...(ses.shots || {}), [sid]: meta }; await sb.from('biz_records').update({ data: d }).eq('id', id); }); }
    if (t.id === 'ot-del') { if (await del(id)) { st.vid = null; vOto(); } }
  });
}

// ---------- Keşif Defteri ----------
async function vKesif() {
  if (needStore()) return;
  if (st.kid) return visit(st.kid);
  view.innerHTML = headNo('Keşif defteri', 'Her mekânın fotoğrafına sesli not ve yapılacak işi bağla. Müşteriye sunulacak kapsam ile ekibin iç notları ayrı durur; ölçüleri sen doğrularsın. Keşif bitince kapsamı tek tıkla teklife aktar.', canAnswer() ? '<button class="btn pri" type="button" id="ks-new">Yeni keşif</button>' : '') + '<div id="ks"><p class="pn-p">Yükleniyor…</p></div>';
  $('#ks-new')?.addEventListener('click', async () => { const r = await put({ kind: 'visit', title: 'Yeni keşif', status: 'acik', starts_at: new Date().toISOString(), data: { spaces: [{ name: 'Salon', items: [] }], recalls: 0 } }); if (r) { st.kid = r.id; vKesif(); } });
  const vs = await recs('visit'); const box = $('#ks'); if (!box) return;
  const rc = vs.reduce((a, v) => a + (v.data?.recalls || 0), 0);
  box.innerHTML = vs.length ? `<div class="pn-kpis">${kpi('Keşif', vs.length)}${kpi('Eksik bilgi için yeniden arama', rc, vs.length ? 'keşif başına ' + fmtIn(Math.round(rc / vs.length * 10) / 10) : '')}${kpi('Teklife aktarılan', vs.filter((v) => v.data?.quote_id).length)}</div><section class="pn-card"><ul class="pn-pay">${vs.map((v) => `<li><span><a href="#kesif" data-k="${v.id}">${esc(v.title)}</a> · ${dd(v.starts_at || v.created_at)}</span><b>${(v.data?.spaces || []).reduce((a, s) => a + s.items.length, 0)} kalem</b></li>`).join('')}</ul></section>` : empty('Henüz keşif yok.', 'Yeni keşif aç, mekân mekân not al.');
  box.addEventListener('click', (e) => { const a = e.target.closest('[data-k]'); if (!a) return; e.preventDefault(); st.kid = a.dataset.k; vKesif(); });
}
async function visit(id) {
  const { data: r } = await sb.from('biz_records').select('*').eq('id', id).single(); if (!r) { st.kid = null; return vKesif(); }
  const d = clone(r.data); d.spaces = d.spaces || [];
  const scope = d.spaces.map((s) => { const it = s.items.filter((x) => x.kind !== 'ic'); return it.length ? `${s.name}:\n${it.map((x) => `- ${x.text}${x.qty ? ` (${fmtIn(x.qty)} ${x.unit || ''}${x.verified ? '' : ', ölçü doğrulanacak'})` : ''}`).join('\n')}` : ''; }).filter(Boolean).join('\n\n');
  view.innerHTML = headNo(esc(r.title), `${dd(r.starts_at)} · ${d.spaces.length} mekân`, '<button class="btn" type="button" id="ks-back">Tüm keşifler</button>') +
  `<section class="pn-card"><div class="pn-form bz-grid"><label>Müşteri / iş<input id="ks-t" value="${esc(r.title)}" maxlength="120"></label><label>İlçe<input id="ks-i" value="${esc(d.district || '')}" maxlength="60"></label></div></section>` +
  d.spaces.map((s, si) => `<section class="pn-card" data-sp="${si}"><div class="pn-row" style="justify-content:space-between"><input data-sn value="${esc(s.name)}" style="font-weight:700;max-width:240px" aria-label="Mekân adı"><span class="bz-thumbs"><img alt="" hidden data-th></span></div>
    <ul class="bz-items">${s.items.map((x, k) => `<li><span class="pn-tag${x.kind === 'ic' ? '' : ' ok'}">${x.kind === 'ic' ? 'İç not' : 'Kapsam'}</span> ${esc(x.text)}${x.qty ? ` · ${fmtIn(x.qty)} ${esc(x.unit || '')}` : ''}${x.qty ? (x.verified ? ' <span class="pn-tag ok">ölçü doğrulandı</span>' : ` <button class="btn sm" type="button" data-ver="${k}">Ölçüyü doğruladım</button>`) : ''} <button class="btn sm" type="button" data-rmi="${k}">Sil</button></li>`).join('')}</ul>
    ${canAnswer() ? `<div class="pn-form bz-grid"><label class="wide">Not ya da yapılacak iş<textarea data-nt rows="2" maxlength="600" placeholder="Ör. Pencere 180 cm, stor; korniş sökülecek"></textarea></label><label>Miktar<input data-q inputmode="decimal"></label><label>Birim<input data-u placeholder="cm, m², adet"></label><label>Tür<select data-kd><option value="kapsam">Müşteriye sunulacak kapsam</option><option value="ic">Ekibin iç notu</option></select></label></div>
    <div class="pn-row" style="flex-wrap:wrap"><button class="btn sm" type="button" data-mic>Sesle yaz</button><button class="btn sm pri" type="button" data-add>Ekle</button><label class="btn sm">Fotoğraf<input type="file" accept="image/*" capture="environment" data-ph hidden></label></div>` : ''}</section>`).join('') +
  `${canAnswer() ? '<div class="pn-row"><button class="btn" type="button" id="ks-sp">Mekân ekle</button><button class="btn" type="button" id="ks-save">Kaydet</button></div>' : ''}
  <section class="pn-card"><h2>Müşteriye sunulacak kapsam</h2><p class="pn-res" id="ks-scope">${esc(scope || 'Henüz kapsam kalemi yok.')}</p><div class="pn-row" style="flex-wrap:wrap"><button class="btn sm" type="button" data-copy="ks-scope">Kopyala</button>${canAnswer() ? `${d.quote_id ? '<a class="btn sm" href="#teklif" id="ks-goq">Teklife git</a>' : '<button class="btn sm pri" type="button" id="ks-toq">Teklife aktar</button>'}<button class="btn sm" type="button" id="ks-rc">Eksik bilgi için müşteriyi yeniden aradım (${d.recalls || 0})</button>` : ''}</div><p class="pn-sm">İç notlar müşteriye gitmez. Doğrulanmamış ölçüler teklifte "doğrulanacak" diye işaretli kalır.</p></section>
  ${canWrite() ? '<div class="pn-row"><button class="btn danger" type="button" id="ks-del">Keşfi sil</button></div>' : ''}`;
  const V = wrapView();
  V.querySelectorAll('[data-sp]').forEach((c) => { thumbGet(id + ':' + c.dataset.sp).then((u) => { if (u) { const im = c.querySelector('[data-th]'); im.src = u; im.hidden = false; } }); const m = c.querySelector('[data-mic]'); if (m) speech(m, c.querySelector('[data-nt]')); });
  const read = () => { V.querySelectorAll('[data-sp]').forEach((c) => { d.spaces[+c.dataset.sp].name = c.querySelector('[data-sn]').value.trim() || 'Mekân'; }); d.district = $('#ks-i').value.trim(); return $('#ks-t').value.trim() || 'Keşif'; };
  const save = async (msg) => { const t = read(); if (await put({ ...r, title: t, data: d })) { if (msg) toast(msg); visit(id); } };
  V.addEventListener('change', async (e) => { const i = e.target.closest('[data-ph]'); if (!i) return; const si = i.closest('[data-sp]').dataset.sp; const f = i.files[0]; if (!f) return; const im = new Image(); im.onload = async () => { const c = document.createElement('canvas'); c.width = 240; c.height = Math.round(240 * im.height / im.width); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); await thumbPut(id + ':' + si, c.toDataURL('image/jpeg', 0.7)); const big = document.createElement('canvas'); const k = Math.min(1, 1600 / Math.max(im.width, im.height)); big.width = im.width * k; big.height = im.height * k; big.getContext('2d').drawImage(im, 0, 0, big.width, big.height); dl(big.toDataURL('image/jpeg', 0.88), `calfa-kesif-${safe(r.title)}-${safe(d.spaces[si].name)}.jpg`); toast('Fotoğraf cihazına kaydedildi, mekâna bağlandı.'); visit(id); }; im.src = URL.createObjectURL(f); });
  V.addEventListener('click', async (e) => {
    const t = e.target; const c = t.closest('[data-sp]'); const s = c ? d.spaces[+c.dataset.sp] : null;
    if (t.id === 'ks-back') { st.kid = null; vKesif(); }
    if (t.matches('[data-add]')) { const text = c.querySelector('[data-nt]').value.trim(); if (!text) return toast('Notu yaz.', true); s.items.push({ text, qty: numIn(c.querySelector('[data-q]').value), unit: c.querySelector('[data-u]').value.trim(), kind: c.querySelector('[data-kd]').value, verified: false }); save(); }
    if (t.dataset.ver != null) { s.items[+t.dataset.ver].verified = true; save(); }
    if (t.dataset.rmi != null) { s.items.splice(+t.dataset.rmi, 1); save(); }
    if (t.id === 'ks-sp') { read(); d.spaces.push({ name: 'Mekân ' + (d.spaces.length + 1), items: [] }); save(); }
    if (t.id === 'ks-save') save('Kaydedildi');
    if (t.id === 'ks-rc') { d.recalls = (d.recalls || 0) + 1; save('Kaydedildi. Bu sayı düştükçe keşif notların tamamlanıyor demektir.'); }
    if (t.id === 'ks-del') { if (await del(id)) { st.kid = null; vKesif(); } }
    if (t.id === 'ks-goq') { e.preventDefault(); st.qid = d.quote_id; location.hash = '#teklif'; }
    if (t.id === 'ks-toq') {
      const title = read(); const lines = d.spaces.flatMap((sp) => sp.items.filter((x) => x.kind !== 'ic').map((x) => ({ item: `${sp.name}: ${x.text}${x.qty && !x.verified ? ' (ölçü doğrulanacak)' : ''}`, code: '', qty: x.qty || 1, unit: x.unit || 'iş', price: null, cost: null })));
      if (!lines.length) return toast('Önce kapsam kalemi ekle.', true);
      const q = await put({ kind: 'quote', title, status: 'acik', data: { sector: 'tadilat', target_margin: 0.3, customer: { name: title, district: d.district || '', note: scope }, visit_id: id, versions: [{ v: 1, options: [{ name: 'Seçenek 1', days: 7, lines }], note: '' }] } });
      if (!q) return; d.quote_id = q.id; await put({ ...r, title, data: d }); st.qid = q.id; location.hash = '#teklif';
    }
  });
}

Object.assign(VIEWS, { emlak: vEmlak, oto: vOto, kesif: vKesif });
}
}
