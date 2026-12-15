// Küresel araştırma PDF'i, ilk grup: Sipariş Okuyucu, Mesajdan İşe, Söz Takibi, Tedarikçi Kıyas, Üçlü Kontrol, Katalog Denetimi, Şartname Asistanı.
// Model yalnızca metni alanlara ayırır; adet, fiyat, tarih ve eşleşme biz-core2.js kurallarıyla sınanır. Hiçbir şey kendiliğinden gönderilmez.
{
const P = window.CALFA_PANEL, B2 = window.CALFA_BIZ2, H = window.CALFA_BIZP;
if (P && B2 && H) {
const { sb, S, $, esc, view, toast, tl, tl0, fnErr, numIn, headNo, kpi, csvDl, canWrite, canAnswer, needStore, VIEWS } = P;
const { tok, clone, dt, dd, recs, put, del, empty, opts, st } = H;
const wrapView = () => { const V = document.createElement('div'); V.append(...view.childNodes); view.append(V); return V; };
const n = B2.num;
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const rows = (txt, cols) => String(txt || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => l.split(/\t|;/).map((c) => c.trim())).filter((c) => !/^(kod|tedarikçi|malzeme|kampanya|ad|hizmet|lot)$/i.test(c[0])).map((c) => Object.fromEntries(cols.map((k, i) => [k, c[i] ?? ''])));
const toTxt = (arr, cols) => (arr || []).map((r) => cols.map((k) => r[k] ?? '').join(';')).join('\n');
const tag = (t, cls = '') => `<span class="pn-tag ${cls}">${esc(t)}</span>`;
const card = (h, body, extra = '') => `<section class="pn-card"${extra}>${h ? `<h2>${h}</h2>` : ''}${body}</section>`;
const tbl = (head, body) => `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr>${head.map((h) => `<th${h[0] === '>' ? ' class="r"' : ''}>${h.replace(/^>/, '')}</th>`).join('')}</tr></thead><tbody>${body.join('')}</tbody></table></div>`;
const ta = (id, v, ph, r = 5) => `<textarea id="${id}" rows="${r}" class="pn-ta" style="width:100%" placeholder="${esc(ph)}">${esc(v || '')}</textarea>`;
const fileBtn = (id) => `<label class="btn sm" style="cursor:pointer">Dosya seç (CSV, TXT)<input type="file" id="${id}" accept=".csv,.txt,text/csv,text/plain" hidden></label>`;
// Dosya tarayıcıda okunur, sunucuya yüklenmez. Excel ve PDF için hücreleri ya da metni kopyalayıp yapıştırmak yeterli.
const bindFile = (V, id, target) => V.querySelector('#' + id)?.addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > 2e6) return toast('Dosya 2 MB\'tan büyük.', true); const t = await f.text(); $('#' + target).value = t.replace(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/g, (m) => (t.includes(';') || t.includes('\t') ? m : ';')); toast('Dosya okundu; satırları kontrol et.'); });
async function ai(mode, text, context = '') {
  const { data, error } = await sb.functions.invoke('ai-tool', { body: { store_id: S.store.id, action: 'biz', mode, text, context } });
  if (error || data?.error) { toast((await fnErr(error, data)) + ' Kurallarla okundu.', true); return null; }
  return data.result;
}
const aiBox = (id) => `<label class="pn-sm" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="${id}" checked> Yapay zekâyla oku (günlük sınırdan düşer; kapalıysa kurallarla okunur)</label>`;
const PST = { acik: 'Açık', bitti: 'Bitti', iptal: 'İptal' };

// ---------- 01 Sipariş Okuyucu ----------
const orderStates = new Map();
const excel = window.CALFA_ORDER_EXCEL;
async function vSiparis() {
  if (needStore()) return;
  const store = S.store;
  view.innerHTML = headNo('Sipariş Okuyucu', 'Bayi siparişini Excel olarak yükle veya belge metnini yapıştır. Calfa her satırı güncel fiyat, koli katı ve stokla karşılaştırır; fiyat farkını, eksik kodu ve koli uyuşmazlığını işaretler. Sen kontrol edip onaylayınca sipariş Calfa Bayi\'ye düşer.') + '<div id="so"><p class="pn-p">Yükleniyor…</p></div>';
  const box = $('#so');
  const [ds, docs] = await Promise.all([recs('dealer'), recs('order_doc')]);
  if (!box.isConnected || S.store !== store) return;
  if (!orderStates.has(store.id)) orderStates.set(store.id, { dealer: null, res: null, text: '' });
  const s = orderStates.get(store.id);
  if (!ds.some((dealer) => dealer.id === s.dealer)) {
    s.dealer = ds[0]?.id || null;
    s.res = null;
  }
  const D = ds.find((d) => d.id === s.dealer);
  const catalog = (D?.data?.prices || D?.data?.base || []).map((p) => ({ ...p, prices_updated_at: D?.data?.prices_updated_at }));
  const res = s.res;
  box.innerHTML = (!ds.length ? card('', empty('Önce Calfa Bayi\'de bir bayi ve fiyat listesi oluştur.', 'Sipariş, bayinin kendi fiyat listesiyle karşılaştırılır.') + '<div class="pn-row"><a class="btn pri sm" href="#bayi">Calfa Bayi\'ye git</a></div>') :
    card('Gelen sipariş', `<div class="pn-form bz-grid"><label>Kimden geldi<select id="so-d">${ds.map((d) => `<option value="${d.id}"${d.id === s.dealer ? ' selected' : ''}>${esc(d.data?.name || d.title)}</option>`).join('')}</select></label><label class="wide">Belge metni ya da tablo<small>Excel dosyanı yükle veya hücreleri ya da PDF metnini yapıştır. Excel başlıklarında Adet, Ürün Kodu veya Ürün Adı yer almalı. Birim Fiyat ve Birim isteğe bağlı.</small>${ta('so-t', s.text, 'K-10;Koli bandı;25;40\nMK-07 beyaz 10 adet', 7)}</label></div>
    <div class="pn-row" style="flex-wrap:wrap">${excel?.fileControl('so-excel') || ''}${fileBtn('so-f')}${aiBox('so-ai')}<button class="btn pri" type="button" id="so-go">Siparişi oku</button></div><p class="pn-sm">Fiyat listesinde ${catalog.length} ürün var${D?.data?.prices_updated_at ? `, son güncelleme ${dd(D.data.prices_updated_at)}` : ''}.</p>`)) +
    (res ? card(`Kontrol: ${res.count} satır, ${res.check} satır sende`, `${res.dup ? `<p class="pn-p"><span class="pn-tag bad">Bu belge ${dt(res.dup)} tarihinde işlendi.</span> İkinci sipariş açılmaz.</p>` : ''}<div class="pn-kpis">${kpi('Sorunsuz', res.ok)}${kpi('Fiyat farkı', res.byStatus.fiyat, '', res.byStatus.fiyat ? 'warn' : '')}${kpi('Koli uyuşmazlığı', res.byStatus.koli, '', res.byStatus.koli ? 'warn' : '')}${kpi('Stok', res.byStatus.stok, '', res.byStatus.stok ? 'warn' : '')}${kpi('Kod eksik/belirsiz', res.byStatus.yok + res.byStatus.belirsiz, '', res.byStatus.yok + res.byStatus.belirsiz ? 'warn' : '')}</div>
    ${tbl(['Belgedeki satır', 'Calfa\'daki ürün', '>Adet', '>Fiyat', 'Ne yapmalı', 'Onay'], res.lines.map((l, i) => `<tr data-i="${i}"><td>${esc(l.code)} ${esc(l.name)}${l.doc_price != null ? `<br><span class="pn-sm">belgede ${tl(l.doc_price)}</span>` : ''}</td><td>${l.cands ? `<select data-pick aria-label="Ürün seç"><option value="">Seç…</option>${l.cands.map((c) => `<option value="${esc(c.code)}">${esc(c.code)} · ${esc(c.name)}</option>`).join('')}</select>` : l.item ? `${esc(l.item.code)} · ${esc(l.item.name)}${l.how && l.how !== 'kod' ? ` <span class="pn-sm">(${esc(l.how)})</span>` : ''}` : `<select data-pick aria-label="Ürün seç"><option value="">Katalogdan seç…</option>${catalog.map((c) => `<option value="${esc(c.code)}">${esc(c.code)} · ${esc(c.name)}</option>`).join('')}</select>`}</td>
      <td class="r"><input data-q value="${l.qty || ''}" inputmode="numeric" style="width:70px" aria-label="Adet">${(l.options || []).map((o) => `<br><button class="btn sm" type="button" data-opt="${o.qty}">${o.qty}</button>`).join('')}</td><td class="r">${l.unit_price != null ? tl(l.unit_price) : '-'}</td><td>${l.status === 'ok' ? tag('Uygun', 'ok') : tag({ fiyat: 'Fiyat farkı', koli: 'Koli', stok: 'Stok', belirsiz: 'Belirsiz', yok: 'Katalogda yok', kontrol: 'Kontrol et' }[l.status], 'warn')}<br><span class="pn-sm">${l.issues.map(esc).join(' ')}</span></td><td><input type="checkbox" data-ok${l.status === 'ok' ? ' checked' : ''} aria-label="Satırı onayla"></td></tr>`))}
    <p class="pn-sm">Onayladığın satırlar güncel fiyatla siparişe girer. Alıcı teyidi gereken satırlar (koli, stok, belirsiz) için önce alıcıya yaz; Calfa kendiliğinden yuvarlamaz ya da kısmi sevk açmaz.</p>
    ${canAnswer() ? `<div class="pn-row" style="flex-wrap:wrap"><button class="btn pri" type="button" id="so-mk"${res.dup ? ' disabled' : ''}>Onaylı satırlarla sipariş aç</button><button class="btn" type="button" id="so-msg">Alıcıya sorulacakları kopyala</button></div>` : ''}`) : '') +
    (docs.length ? card('İşlenen belgeler', tbl(['Tarih', 'Kimden', '>Satır', '>Senin kontrol ettiğin', 'Sonuç'], docs.slice(0, 30).map((d) => `<tr><td>${dt(d.created_at)}</td><td>${esc(d.title)}</td><td class="r">${d.data?.count ?? '-'}</td><td class="r">${d.data?.checked ?? '-'}</td><td>${d.status === 'siparis' ? tag('Sipariş açıldı', 'ok') : tag('Okundu')}</td></tr>`)) + '<p class="pn-sm">Ölçü: sipariş başına düzeltilen satır ve yanlış eşleşme. Bu tablo pilot sonuçlarını kaydeder.</p>') : '');
  const V = wrapView(); bindFile(V, 'so-f', 'so-t');
  excel?.bind(V, 'so-excel', (text) => { V.querySelector('#so-t').value = text; }, toast);
  V.querySelector('#so-d')?.addEventListener('change', (e) => { s.dealer = e.target.value; s.res = null; vSiparis(); });
  V.addEventListener('click', async (e) => { const t = e.target;
    if (t.id === 'so-go') { s.text = $('#so-t').value; if (s.text.trim().length < 3) return toast('Önce sipariş dosyası yükle veya metnini yapıştır.', true); t.disabled = true; t.textContent = 'Okunuyor…';
      let lines = s.text.startsWith('Ürün Kodu\tÜrün Adı\tAdet\tBirim Fiyat\tBirim') ? B2.parseOrderText(s.text) : null; if (!lines && $('#so-ai').checked) { const r = await ai('order', s.text, 'Katalog kodları: ' + catalog.slice(0, 200).map((c) => c.code + ' ' + c.name).join(' | ')); if (r?.lines?.length) lines = r.lines.map((l) => ({ code: l.code || '', name: l.name || '', qty: l.qty, price: l.price, unit_case: /koli|kutu/i.test(l.unit || '') })); }
      if (!V.isConnected || S.store !== store) return;
      if (!lines) lines = B2.parseOrderText(s.text);
      if (!lines.length) { t.disabled = false; t.textContent = 'Siparişi oku'; return toast('Dosyada okunabilir sipariş satırı bulunamadı.', true); }
      const r = B2.readOrder(lines, catalog, { aliases: D?.data?.aliases || {} }); const h = B2.docHash(s.text); const prev = docs.find((d) => d.parent_id === D.id && d.status === 'siparis' && d.data?.hash === h);
      s.res = { ...r, hash: h, dup: prev ? prev.created_at : null };
      if (!prev && !docs.some((d) => d.parent_id === D.id && d.data?.hash === h)) await put({ kind: 'order_doc', parent_id: D.id, title: D.data?.name || D.title, status: 'okundu', data: { hash: h, count: r.count, checked: r.check, by: r.byStatus } });
      if (V.isConnected && S.store === store) vSiparis(); return; }
    const tr = t.closest('tr[data-i]');
    if (tr && t.matches('[data-opt]')) { tr.querySelector('[data-q]').value = t.dataset.opt; tr.querySelector('[data-ok]').checked = true; return; }
    if (t.id === 'so-msg') { const L = s.res.lines.filter((l) => l.status !== 'ok'); const txt = `Merhaba, siparişinizde ${L.length} satırı teyit etmemiz gerekiyor:\n` + L.map((l) => `- ${l.code || l.name}: ${l.issues[0]}`).join('\n'); navigator.clipboard?.writeText(txt); toast('Mesaj kopyalandı; WhatsApp ya da e-postaya yapıştır.'); return; }
    if (t.id === 'so-mk') { const out = []; const learn = {}; let bad = 0;
      V.querySelectorAll('tr[data-i]').forEach((row) => { if (!row.querySelector('[data-ok]').checked) return; const l = s.res.lines[+row.dataset.i]; const pick = row.querySelector('[data-pick]')?.value; const code = pick || l.item?.code; const qty = n(row.querySelector('[data-q]').value); const it = catalog.find((c) => c.code === code);
        if (!it || !Number.isSafeInteger(qty) || qty <= 0) { bad++; return; } if (qty % (n(it.case_qty) || 1)) { bad++; return; } if (pick && l.code) learn[B2.norm(l.code)] = pick; out.push({ code, qty }); });
      if (bad) return toast(`${bad} onaylı satırda ürün, adet ya da koli katı uygun değil.`, true); if (!out.length) return toast('Onaylı satır yok.', true);
      const total = out.reduce((a, l) => a + l.qty * n(catalog.find((c) => c.code === l.code).price), 0);
      if (t.disabled || s.res.dup || S.store !== store) return;
      t.disabled = true;
      const o = await put({ kind: 'order', parent_id: D.id, title: (D.data?.name || D.title) + ' siparişi', status: 'taslak', amount: total, data: { lines: out, note: 'Sipariş Okuyucu ile işlendi', at: new Date().toISOString(), from_doc: s.res.hash } });
      if (!o) { t.disabled = false; return; } if (!V.isConnected || S.store !== store) return; if (Object.keys(learn).length && confirm('Seçtiğin ürünler bu alıcının kodları için kaydedilsin mi? Sonraki siparişte aynı kod doğrudan eşleşir.')) await put({ ...D, data: { ...D.data, aliases: { ...(D.data.aliases || {}), ...learn } } });
      const dd0 = docs.find((d) => d.parent_id === D.id && d.data?.hash === s.res.hash);
      if (dd0 && S.store === store) await put({ ...dd0, status: 'siparis' });
      s.res = null; s.text = ''; toast(`Sipariş onaya düştü: ${tl0(total)}`); location.hash = 'bayi'; }
  });
}

// ---------- 02 Mesajdan İşe ----------
st.mi = st.mi || { text: '', name: '', res: null };
const INT = { teklif: 'Teklif', servis: 'Servis', randevu: 'Randevu', siparis: 'Sipariş', soru: 'Soru' };
async function vMesaj() {
  if (needStore()) return;
  view.innerHTML = headNo('Mesajdan İşe', 'Müşteriden gelen WhatsApp, Instagram ya da e-posta mesajını yapıştır. Calfa niyeti, ürünü, adedi, tarihi ve eksik bilgiyi çıkarır. Aynı müşterinin açık işi varsa yeni kayıt açmadan önce sorar. Resmî kanal bağlantısı sonraki aşama.') + '<div id="mi"><p class="pn-p">Yükleniyor…</p></div>';
  const [ls, qs, ts] = await Promise.all([recs('lead'), recs('quote'), recs('ticket')]); const box = $('#mi'); if (!box) return;
  const s = st.mi; const r = s.res;
  const jobs = [...ls.map((x) => ({ ...x, phone: x.data?.contact || x.data?.phone, customer: x.data?.name, label: 'Talep' })), ...qs.map((x) => ({ ...x, phone: x.data?.customer?.phone, customer: x.data?.customer?.name || x.title, label: 'Teklif' })), ...ts.map((x) => ({ ...x, phone: x.data?.phone, customer: x.data?.customer, label: 'Servis' }))];
  const m = r ? B2.matchJob(r, jobs, s.name) : [];
  box.innerHTML = card('Gelen mesaj', `<div class="pn-form bz-grid"><label>Müşteri adı (biliyorsan)<input id="mi-n" value="${esc(s.name)}" maxlength="80"></label><label class="wide">Mesaj${ta('mi-t', s.text, 'Merhaba, salon için 3 metre tül perde fiyatı ne kadar? Cuma montaj olur mu? 0532 000 00 00', 5)}</label></div><div class="pn-row" style="flex-wrap:wrap">${aiBox('mi-ai')}<button class="btn pri" type="button" id="mi-go">İşe çevir</button></div>`) +
    (r ? card('Calfa\'nın okuduğu', `<div class="pn-form bz-grid"><label>Niyet<select id="mi-i">${opts(INT, r.intent)}</select></label><label>Konu<input id="mi-s" value="${esc(r.summary || '')}" maxlength="120"></label><label>Adet / ölçü<input id="mi-q" value="${esc(r.qtyText || '')}"></label><label>Tarih<input type="date" id="mi-d" value="${esc(r.date || '')}"></label><label>Saat<input id="mi-h" value="${esc(r.time || '')}" placeholder="14:00"></label><label>Telefon<input id="mi-p" value="${esc(r.phone || '')}"></label></div>
      ${r.missing.length ? `<p class="pn-p"><b>Eksik bilgi:</b> ${r.missing.map(esc).join(', ')}. <button class="btn sm" type="button" id="mi-ask">Sorulacakları kopyala</button></p>` : '<p class="pn-p">Gerekli bilgiler mesajda var.</p>'}
      ${m.length ? `<div class="pn-card" style="background:var(--bg-2)"><b>Bu müşterinin açık işi olabilir</b>${m.map((x) => `<p class="pn-p">${esc(x.job.label)}: ${esc(x.job.customer || x.job.title)} · ${esc(x.why)} <button class="btn sm" type="button" data-attach="${x.job.id}">Bu işe not olarak ekle</button></p>`).join('')}<p class="pn-sm">Emin değilsen yeni kayıt aç; Calfa eşleşmeyi kendiliğinden yapmaz.</p></div>` : ''}
      ${canAnswer() ? '<div class="pn-row" style="flex-wrap:wrap"><button class="btn pri" type="button" id="mi-new">Yeni kayıt aç</button></div>' : ''}<p class="pn-sm">Teklif ve randevu talepleri "Gelen talepler"e, servis talepleri Servis Masası\'na düşer. Müşteriye cevap gitmez.</p>`) : '') +
    card('Son çevrilen mesajlar', (ls.filter((l) => l.data?.source === 'mesaj').slice(0, 10).map((l) => `<p class="pn-p">${dt(l.created_at)} · ${esc(l.title)} ${tag(INT[l.data?.intent] || 'Talep')}</p>`).join('') + ts.filter((t) => t.data?.source === 'mesaj').slice(0, 5).map((t) => `<p class="pn-p">${dt(t.created_at)} · ${esc(t.title)} ${tag('Servis')}</p>`).join('')) || empty('Henüz yok.'));
  const V = wrapView();
  V.addEventListener('click', async (e) => { const t = e.target;
    if (t.id === 'mi-go') { s.text = $('#mi-t').value.trim(); s.name = $('#mi-n').value.trim(); if (s.text.length < 3) return toast('Mesajı yapıştır.', true); t.disabled = true;
      let x = B2.extractMessage(s.text); x.qtyText = x.dims || (x.qty ? x.qty + ' ' + x.unit : '');
      if ($('#mi-ai').checked) { const a = await ai('message', s.text); if (a) x = { ...x, intent: a.intent || x.intent, summary: a.summary || x.summary, qtyText: a.qty || x.qtyText, date: a.date || x.date, time: a.time || x.time, place: a.place, missing: a.missing?.length ? a.missing : x.missing }; }
      s.res = x; vMesaj(); return; }
    if (t.id === 'mi-ask') { navigator.clipboard?.writeText('Merhaba, size doğru bilgi verebilmemiz için:\n' + s.res.missing.map((x) => '- ' + x + '?').join('\n')); toast('Kopyalandı'); return; }
    const read = () => ({ intent: $('#mi-i').value, summary: $('#mi-s').value.trim(), qty: $('#mi-q').value.trim(), date: $('#mi-d').value || null, time: $('#mi-h').value.trim(), phone: $('#mi-p').value.trim(), missing: s.res.missing, message: s.text, source: 'mesaj', name: s.name, contact: $('#mi-p').value.trim() });
    if (t.dataset.attach) { const j = jobs.find((x) => x.id === t.dataset.attach); const d = clone(j.data); d.notes = [...(d.notes || []), { at: new Date().toISOString(), t: s.text.slice(0, 600) }].slice(-30); if (await put({ ...ls.concat(qs, ts).find((x) => x.id === j.id), data: d })) { toast('Mesaj mevcut işe not olarak eklendi'); s.res = null; s.text = ''; vMesaj(); } return; }
    if (t.id === 'mi-new') { const x = read(); const title = `${s.name || x.phone || 'Müşteri'} · ${x.summary.slice(0, 60)}`;
      const ok = x.intent === 'servis' ? await put({ kind: 'ticket', title, status: 'yeni', due_at: x.date ? new Date(x.date + 'T' + (x.time || '12:00')).toISOString() : null, data: { customer: s.name, phone: x.phone, issue: s.text.slice(0, 800), source: 'mesaj', log: [{ at: new Date().toISOString(), t: 'Mesajdan açıldı' }] } })
        : await put({ kind: 'lead', title, status: 'yeni', data: x });
      if (ok) { toast('Kayıt açıldı'); s.res = null; s.text = ''; s.name = ''; vMesaj(); } }
  });
}

// ---------- 03 Söz Takibi ----------
const KIND = { taahhut: 'Taahhüt', istek: 'Müşteri isteği', belirsiz: 'Belirsiz söz', bilgi: 'Bilgi' };
st.sz = st.sz || { text: '', cand: null };
async function vSoz() {
  if (needStore()) return;
  view.innerHTML = headNo('Söz Takibi', '"Cuma montaj mümkün mü?" bir istek, "Cuma 14.00\'te ekibi göndereceğiz" bir taahhüt. Yazışmayı yapıştır; Calfa verdiğin sözleri ayırır, tarihi iş emri ve takvimle karşılaştırır, çelişkiyi sorumluya gösterir. Kabul sonrasını da kapsar.') + '<div id="sz"><p class="pn-p">Yükleniyor…</p></div>';
  const [ps, bs, qs] = await Promise.all([recs('promise'), recs('booking'), recs('quote')]); const box = $('#sz'); if (!box) return;
  const s = st.sz; const t0 = today();
  const plans = [...bs.filter((b) => b.starts_at && b.status !== 'iptal').map((b) => ({ ref: b.title, date: b.starts_at.slice(0, 10) })), ...qs.filter((q) => q.data?.production?.date).map((q) => ({ ref: q.title, date: q.data.production.date }))];
  const live = ps.map((p) => { const d = p.data || {}; const pl = [...plans.filter((x) => d.ref && x.ref.toLocaleLowerCase('tr-TR').includes(d.ref.toLocaleLowerCase('tr-TR'))), ...(d.plan_date ? [{ ref: d.ref, date: d.plan_date }] : [])].map((x) => ({ ...x, ref: d.ref })); return { p, c: B2.promiseCheck({ date: d.date, ref: d.ref, done: p.status === 'bitti' }, pl, t0) }; });
  const ORD = { gecti: 0, celiski: 1, plansiz: 2, tarihsiz: 3, planli: 4, tamam: 5 };
  live.sort((a, b) => ORD[a.c.st] - ORD[b.c.st]);
  const cnt = (k) => live.filter((x) => x.c.st === k && x.p.status === 'acik').length;
  box.innerHTML = `<div class="pn-kpis">${kpi('Açık söz', ps.filter((p) => p.status === 'acik').length)}${kpi('Tarihi geçen', cnt('gecti'), '', cnt('gecti') ? 'warn' : '')}${kpi('Çelişen', cnt('celiski'), 'İş emri sözden sonra', cnt('celiski') ? 'warn' : '')}${kpi('Planı yok', cnt('plansiz'))}</div>` +
    card('Yazışmadan söz çıkar', `${ta('sz-t', s.text, 'Müşteri: Cuma montaj mümkün mü?\nBiz: Cuma 14.00\'te ekibi göndereceğiz.', 5)}<div class="pn-row"><button class="btn pri" type="button" id="sz-go">Sözleri ayır</button><button class="btn" type="button" id="sz-add">Elle söz ekle</button></div>
    ${s.cand ? tbl(['Cümle', 'Tür', 'Tarih', 'İş / müşteri', 'Sorumlu', 'Ekle'], s.cand.map((c, i) => `<tr data-c="${i}"><td>${esc(c.text)}</td><td>${tag(KIND[c.kind], c.kind === 'taahhut' ? 'warn' : '')}</td><td><input type="date" data-k="date" value="${esc(c.date || '')}"></td><td><input data-k="ref" placeholder="Teklif no ya da müşteri" style="width:150px"></td><td><input data-k="owner" style="width:110px"></td><td><input type="checkbox" data-k="on"${c.kind === 'taahhut' || c.kind === 'belirsiz' ? ' checked' : ''}></td></tr>`)) + '<div class="pn-row"><button class="btn pri sm" type="button" id="sz-save">Seçili sözleri kaydet</button></div><p class="pn-sm">Müşteri isteği söz değildir; yalnızca senin verdiğin taahhütleri işaretle.</p>' : ''}`) +
    card('Sözler', live.length ? tbl(['Söz', 'Tarih', 'İş', 'Sorumlu', 'Durum', ''], live.map(({ p, c }) => `<tr data-p="${p.id}"><td>${esc(p.title)}</td><td>${p.data?.date ? dd(p.data.date) : '-'}${p.data?.time ? ' ' + esc(p.data.time) : ''}</td><td>${esc(p.data?.ref || '-')}<br><input type="date" data-plan value="${esc(p.data?.plan_date || '')}" aria-label="İş emri tarihi" title="İş emri tarihi"></td><td>${esc(p.owner_name || '-')}</td><td>${tag({ gecti: 'Tarih geçti', celiski: 'Çelişki', plansiz: 'Plan yok', tarihsiz: 'Tarihsiz', planli: 'Planlı', tamam: 'Tutuldu' }[c.st], ['gecti', 'celiski'].includes(c.st) ? 'bad' : c.st === 'tamam' || c.st === 'planli' ? 'ok' : 'warn')}<br><span class="pn-sm">${esc(c.t)}</span></td><td>${canAnswer() && p.status === 'acik' ? '<button class="btn sm" type="button" data-done>Tutuldu</button> <button class="btn sm" type="button" data-cx>İptal</button>' : esc(PST[p.status] || p.status)}</td></tr>`)) + '<p class="pn-sm">İş emri tarihini satırdaki tarih kutusuna yaz; Calfa takvim kayıtlarını da iş adına göre eşleştirir.</p>' : empty('Henüz söz yok.'));
  const V = wrapView();
  V.addEventListener('change', async (e) => { const pl = e.target.closest('[data-plan]'); if (!pl) return; const p = ps.find((x) => x.id === pl.closest('[data-p]').dataset.p); if (await put({ ...p, data: { ...p.data, plan_date: pl.value || null } })) vSoz(); });
  V.addEventListener('click', async (e) => { const t = e.target;
    if (t.id === 'sz-go') { s.text = $('#sz-t').value; s.cand = s.text.split(/\n+|(?<=[.!?])\s+/).map((x) => x.replace(/^\s*(biz|ben|müşteri|customer|siz)\s*:\s*/i, '').trim()).filter((x) => x.length > 4).map((x) => ({ text: x, ...B2.classifyPromise(x) })); vSoz(); return; }
    if (t.id === 'sz-add') { s.cand = [{ text: prompt('Verdiğin söz:') || '', kind: 'taahhut', date: null }].filter((x) => x.text); vSoz(); return; }
    if (t.id === 'sz-save') { let k = 0; for (const row of V.querySelectorAll('tr[data-c]')) { const g = (x) => row.querySelector(`[data-k=${x}]`); if (!g('on').checked) continue; const c = s.cand[+row.dataset.c]; if (await put({ kind: 'promise', title: c.text.slice(0, 200), status: 'acik', owner_name: g('owner').value.trim() || null, due_at: g('date').value ? new Date(g('date').value).toISOString() : null, data: { date: g('date').value || null, time: c.time, ref: g('ref').value.trim(), kind: c.kind } })) k++; } s.cand = null; s.text = ''; toast(k + ' söz kaydedildi'); vSoz(); return; }
    const row = t.closest('[data-p]'); if (!row) return; const p = ps.find((x) => x.id === row.dataset.p);
    if (t.matches('[data-done]') || t.matches('[data-cx]')) { if (await put({ ...p, status: t.matches('[data-done]') ? 'bitti' : 'iptal' })) vSoz(); }
  });
}

// ---------- 04 Tedarikçi Kıyas ----------
const OFC = ['supplier', 'unit_price', 'currency', 'shipping', 'ship_included', 'vat_included', 'min_qty', 'lead_days', 'quality', 'term'];
const yes = (v) => /^(e|evet|dahil|var|x|1|true)$/i.test(String(v).trim()) ? true : /^(h|hayır|yok|hariç|0|false)$/i.test(String(v).trim()) ? false : null;
async function loadSupplierCard(store,el){
  const rows=[];
  try{
    while(el.isConnected&&S.store===store){
      const {data,error}=await sb.from('biz_records').select('id,title,data,kind').eq('store_id',store.id).in('kind',['supply_order','production_plan']).order('id').range(rows.length,rows.length+499);
      if(error)throw error;
      rows.push(...data);
      if(data.length<500)break;
    }
    if(el.isConnected&&S.store===store)el.innerHTML=B2.supplierCards(rows.filter(r=>r.kind==='supply_order'),rows.find(r=>r.kind==='production_plan')?.data?.warehouse?.qc||[],esc);
  }catch{el.textContent='Tedarikçi karnesi yüklenemedi. Sayfayı yenileyip tekrar dene.'}
}
async function vKiyas() {
  if (needStore()) return;
  view.innerHTML = headNo('Tedarikçi Kıyas', 'Aynı alım için farklı tedarikçilerin tekliflerini nakliye, en az alım, para birimi ve teslim süresiyle birlikte karşılaştır. Birim fiyatı düşük görünen teklif kapıya her zaman daha ucuz değildir. KDV ya da kur eksikse sıralama bekler.', canAnswer() ? '<button class="btn pri" type="button" id="kc-new">Yeni kıyas</button>' : '') + '<div id="kc"><p class="pn-p">Yükleniyor…</p></div><div id="kc-score">Karne hazırlanıyor…</div>';
  const rs = await recs('rfq'); const box = $('#kc'); if (!box) return;
  box.innerHTML = rs.length ? rs.map((r) => { const d = r.data || {}; const res = B2.landed(d.offers || [], n(d.qty), d.fx || {});
    return card(esc(r.title), `<div class="pn-form bz-grid"><label>Ne alınacak<input data-k="t" value="${esc(r.title)}" maxlength="120"></label><label>Adet<input data-k="qty" value="${esc(d.qty ?? '')}" inputmode="numeric"></label><label>EUR kuru<input data-k="eur" value="${esc(d.fx?.EUR ?? '')}"></label><label>USD kuru<input data-k="usd" value="${esc(d.fx?.USD ?? '')}"></label>
      <label class="wide">Teklifler<small>Her satır: tedarikçi; birim fiyat; para birimi (TRY, EUR, USD); nakliye; nakliye dahil mi (e/h); KDV dahil mi (e/h); en az alım; teslim günü; kalite puanın (0–100); vade (gün, peşin 0). Son iki alan isteğe bağlı.</small>${ta('kc-o-' + r.id, toTxt((d.offers || []).map((o) => ({ ...o, ship_included: o.ship_included == null ? '' : o.ship_included ? 'e' : 'h', vat_included: o.vat_included == null ? '' : o.vat_included ? 'e' : 'h' })), OFC), 'Tedarikçi A;95;TRY;1000;h;h;50;7;95;30\nTedarikçi B;99;TRY;0;e;h;;10;85;0', 4).replace('id=', 'data-k="o" id=')}</label></div>
      <div class="pn-row" style="flex-wrap:wrap"><button class="btn sm" type="button" data-fx>TCMB kurunu getir</button>${canAnswer() ? '<button class="btn sm pri" type="button" data-sv>Hesapla ve kaydet</button>' : ''}${canWrite() ? '<button class="btn sm danger" type="button" data-rm>Sil</button>' : ''}</div>
      ${res.rows.length ? tbl(['Sıra', 'Tedarikçi', '>Ürün', '>Nakliye', '>Kapıya maliyet', '>Birim', '>Fark', 'Teslim', 'Kalite', 'Vade', 'Not'], res.rows.map((o) => `<tr><td>${o.rank || '-'}</td><td>${esc(o.supplier)}</td><td class="r">${tl(o.goods)}</td><td class="r">${o.ship ? tl(o.ship) : 'Dahil'}</td><td class="r"><b>${o.hold ? '-' : tl(o.total)}</b></td><td class="r">${o.hold ? '-' : tl(o.unit_landed)}</td><td class="r">${o.diff ? '+' + tl(o.diff) : o.rank === 1 ? 'En iyi' : '-'}</td><td>${o.days==null?'—':o.days+' gün'}</td><td>${o.qualityScore==null?'—':o.qualityScore+'/100'}</td><td>${o.termDays==null?'—':o.termDays===0?'Peşin':o.termDays+' gün'}</td><td>${o.hold ? tag('Bekliyor', 'warn') + ' ' : ''}<span class="pn-sm">${o.why.map(esc).join(' · ')}</span></td></tr>`)) : ''}
      ${res.insights?.length ? `<p class="pn-p"><b>Bilinen değerler · En düşük tutara göre fark</b><br>${res.insights.map(esc).join("<br>")}</p>` : ''}<p class="pn-sm">Vergi ve teslim koşulları satıra yazıldığı gibi varsayıldı. KDV dahil fiyatlar KDV hariç tutara çevrilir (%20).</p>
      ${res.best && canAnswer() ? `<div class="pn-row">${d.bought ? tag(`${dd(d.bought.at)} tarihinde ${d.bought.supplier} seçildi, kayıtlı tasarruf ${tl(d.bought.saving)}`, 'ok') : `<button class="btn sm" type="button" data-buy>${esc(res.best.supplier)} ile satın alındı</button>`}</div>` : ''}`, ` data-r="${r.id}"`); }).join('') : empty('Henüz kıyas yok.', '"Yeni kıyas" ile başla; tedarikçi tekliflerini satır satır yapıştır.');
  const V = wrapView(); loadSupplierCard(S.store,$('#kc-score'));
  $('#kc-new')?.addEventListener('click', async () => { if (await put({ kind: 'rfq', title: 'Yeni alım', status: 'acik', data: { qty: 100, offers: [], fx: {} } })) vKiyas(); });
  V.addEventListener('click', async (e) => { const c = e.target.closest('[data-r]'); if (!c) return; const r = rs.find((x) => x.id === c.dataset.r); const t = e.target; const g = (k) => c.querySelector(`[data-k=${k}]`);
    const read = () => ({ ...r, title: g('t').value.trim() || 'Alım', data: { ...r.data, qty: n(g('qty').value), fx: { EUR: n(g('eur').value) || null, USD: n(g('usd').value) || null }, offers: rows(g('o').value, OFC).filter((o) => o.supplier).map((o) => ({ ...o, unit_price: n(o.unit_price), shipping: n(o.shipping), ship_included: yes(o.ship_included), vat_included: yes(o.vat_included), min_qty: n(o.min_qty) || null, lead_days: o.lead_days?.trim() || null, currency: (o.currency || 'TRY').toUpperCase() })) } });
    if (t.matches('[data-fx]')) { try { const x = await (await fetch('/api/fx')).json(); g('eur').value = x.rates?.EUR ?? ''; g('usd').value = x.rates?.USD ?? ''; toast('TCMB kuru getirildi' + (x.date ? ' (' + x.date + ')' : '')); } catch (_) { toast('Kur alınamadı; elle yaz.', true); } }
    if (t.matches('[data-sv]')) { if (await put(read())) { toast('Kaydedildi'); vKiyas(); } }
    if (t.matches('[data-buy]')) { const x = read(); const res = B2.landed(x.data.offers, x.data.qty, x.data.fx); const second = res.rows.filter((o) => !o.hold)[1]; x.data.bought = { at: new Date().toISOString(), supplier: res.best.supplier, total: res.best.total, saving: second ? B2.r2(second.total - res.best.total) : 0 }; x.status = 'alindi'; if (await put(x)) { toast('Satın alma kaydedildi'); vKiyas(); } }
    if (t.matches('[data-rm]')) { if (await del(r.id)) vKiyas(); } });
}

// ---------- 05 Üçlü Kontrol ----------
async function vUclu() {
  if (needStore()) return;
  view.innerHTML = headNo('Üçlü Kontrol', 'Satın alma siparişini, teslim kaydını ve tedarikçi faturasını satır satır eşleştir. 100 sipariş, 96 teslim, 100 fatura varsa dört birim açık görünür. Eksik teslim kendiliğinden haksız fatura sayılmaz; ikinci sevkiyat ya da kısmi kabul olabilir. Ödeme ve muhasebe kaydı açılmaz.', canAnswer() ? '<button class="btn pri" type="button" id="u3-new">Yeni kontrol</button>' : '') + '<div id="u3"><p class="pn-p">Yükleniyor…</p></div>';
  const rs = await recs('match3'); const box = $('#u3'); if (!box) return;
  box.innerHTML = rs.length ? rs.map((r) => { const d = r.data || {}; const res = B2.threeWay(d.po, d.rec, d.inv);
    return card(esc(r.title), `<div class="pn-form bz-grid"><label class="wide">Kontrol adı<input data-k="t" value="${esc(r.title)}" maxlength="120"></label><label>Sipariş<small>kod; ad; adet; birim fiyat</small>${ta('', toTxt(d.po, ['code', 'name', 'qty', 'price']), 'K-10;Koli bandı;100;10', 4).replace('<textarea', '<textarea data-k="po"')}</label><label>Teslim alınan<small>kod; adet</small>${ta('', toTxt(d.rec, ['code', 'qty']), 'K-10;96', 4).replace('<textarea', '<textarea data-k="rec"')}</label><label>Fatura<small>kod; adet; birim fiyat</small>${ta('', toTxt(d.inv, ['code', 'qty', 'price']), 'K-10;100;10', 4).replace('<textarea', '<textarea data-k="inv"')}</label></div>
      <div class="pn-row" style="flex-wrap:wrap">${canAnswer() ? '<button class="btn sm pri" type="button" data-sv>Eşleştir ve kaydet</button>' : ''}${res.open ? '<button class="btn sm" type="button" data-csv>Açık satırları indir</button>' : ''}${canWrite() ? '<button class="btn sm danger" type="button" data-rm>Sil</button>' : ''}</div>
      ${res.lines.length ? `<div class="pn-kpis">${kpi('Satır', res.lines.length)}${kpi('Açık satır', res.open, '', res.open ? 'warn' : '')}${kpi('Teslim alınmadan faturalanan', res.open_units + ' birim')}${kpi('Sorulacak tutar', tl0(res.open_amount))}</div>` + tbl(['Kod', 'Ürün', '>Sipariş', '>Teslim', '>Fatura', 'Durum'], res.lines.map((l) => `<tr><td>${esc(l.code)}</td><td>${esc(l.name)}</td><td class="r">${l.po}</td><td class="r">${l.rec}</td><td class="r">${l.inv}</td><td>${l.st === 'ok' ? tag('Uyumlu', 'ok') : tag('Açık', 'warn')} <span class="pn-sm">${l.notes.map(esc).join(' ')}</span></td></tr>`)) : ''}
      <p class="pn-sm">Onaylı farkları adet ve tutar olarak izle. Tedarikçiye yazmadan önce teslim tutanağını kontrol et.</p>`, ` data-r="${r.id}"`); }).join('') : empty('Henüz kontrol yok.', 'Sipariş, irsaliye ve faturadaki satırları yapıştırarak başla.');
  const V = wrapView();
  $('#u3-new')?.addEventListener('click', async () => { if (await put({ kind: 'match3', title: 'Alım ' + dd(new Date().toISOString()), status: 'acik', data: { po: [], rec: [], inv: [] } })) vUclu(); });
  V.addEventListener('click', async (e) => { const c = e.target.closest('[data-r]'); if (!c) return; const r = rs.find((x) => x.id === c.dataset.r); const t = e.target; const g = (k) => c.querySelector(`[data-k=${k}]`).value;
    if (t.matches('[data-sv]')) { const data = { po: rows(g('po'), ['code', 'name', 'qty', 'price']), rec: rows(g('rec'), ['code', 'qty']), inv: rows(g('inv'), ['code', 'qty', 'price']) }; const res = B2.threeWay(data.po, data.rec, data.inv); if (await put({ ...r, title: g('t').trim() || r.title, status: res.open ? 'acik' : 'uyumlu', amount: res.open_amount, data })) { toast(res.open ? `${res.open} açık satır` : 'Üç belge uyumlu'); vUclu(); } }
    if (t.matches('[data-csv]')) { const res = B2.threeWay(r.data.po, r.data.rec, r.data.inv); csvDl('uclu-kontrol.csv', [['Kod', 'Ürün', 'Sipariş', 'Teslim', 'Fatura', 'Not'], ...res.lines.filter((l) => l.st !== 'ok').map((l) => [l.code, l.name, l.po, l.rec, l.inv, l.notes.join(' ')])]); }
    if (t.matches('[data-rm]')) { if (await del(r.id)) vUclu(); } });
}

// ---------- 06 Katalog Denetimi ----------
const CTC = ['code', 'name', 'size', 'color', 'material', 'price', 'barcode', 'price_until'];
async function vKatalog() {
  if (needStore()) return;
  view.innerHTML = headNo('Katalog Denetimi', 'Kendi siten, pazaryeri dışa aktarımın ve bayi listen gibi en fazla dört dosyada aynı ürünü kodla karşılaştır. Farklı ölçü, çelişkili varyant, eksik malzeme ve tarihi geçmiş fiyatı raporlar; düzeltme dosyası verir. Barkodsuz benzer modeller kendiliğinden birleştirilmez, hiçbir şey yayına gönderilmez.') + '<div id="ct"><p class="pn-p">Yükleniyor…</p></div>';
  const [r0] = await recs('catalog_check', (x) => x, 1); const box = $('#ct'); if (!box) return;
  const r = r0 || { kind: 'catalog_check', title: 'Katalog denetimi', status: 'acik', data: { sources: [{ name: 'Site', rows: [] }, { name: 'Pazaryeri', rows: [] }] } };
  const src = r.data.sources || []; const res = src.some((s) => s.rows?.length) ? B2.catalogDiff(src, today()) : null;
  box.innerHTML = card('Dosyalar', `<p class="pn-sm">Her satır: kod; ad; ölçü/beden; renk; malzeme; fiyat; barkod; fiyat geçerlilik sonu (YYYY-AA-GG). Boş alan bırakılabilir. Excel'den sütunları bu sırayla kopyala.</p><div class="bz-grid">${[0, 1, 2, 3].map((i) => `<div><label class="pn-sm">Dosya adı<input data-n="${i}" value="${esc(src[i]?.name || '')}" placeholder="${['Site', 'Pazaryeri', 'Bayi listesi', 'Ürün dosyası'][i]}"></label>${ta('ct-' + i, toTxt(src[i]?.rows, CTC), 'G1;Gömlek;M;Beyaz;Pamuk;499;;2026-12-31', 5)}</div>`).join('')}</div>
    <div class="pn-row" style="flex-wrap:wrap">${canAnswer() ? '<button class="btn pri" type="button" id="ct-go">Karşılaştır ve kaydet</button>' : ''}${res?.issues.length ? '<button class="btn" type="button" id="ct-csv">Düzeltme dosyasını indir</button>' : ''}</div>`) +
    (res ? card(`${res.products} ürün, ${res.issues.length} bulgu`, `<div class="pn-kpis">${kpi('Çelişen alan', res.byKind.celiski, '', res.byKind.celiski ? 'warn' : '')}${kpi('Süresi geçmiş fiyat', res.byKind.tarih, '', res.byKind.tarih ? 'warn' : '')}${kpi('Boş malzeme/ölçü', res.byKind.bos)}${kpi('Bir dosyada eksik', res.byKind.eksik)}</div>` +
      (res.issues.length ? tbl(['Kod', 'Bulgu', 'Ayrıntı'], res.issues.slice(0, 300).map((i) => `<tr><td>${esc(i.code)}</td><td>${tag({ celiski: 'Çelişki', tarih: 'Tarih', bos: 'Boş alan', eksik: 'Eksik' }[i.kind], i.kind === 'celiski' || i.kind === 'tarih' ? 'warn' : '')}</td><td>${esc(i.t)}</td></tr>`)) : '<p class="pn-p">Dosyalar uyumlu.</p>') + '<p class="pn-sm">Ölçü: ilk 100 üründe gerçekten düzeltilen fark sayısı. Hangi değerin doğru olduğuna sen karar verirsin.</p>') : '');
  const V = wrapView();
  V.addEventListener('click', async (e) => { const t = e.target;
    if (t.id === 'ct-go') { const sources = [0, 1, 2, 3].map((i) => ({ name: V.querySelector(`[data-n="${i}"]`).value.trim() || ['Site', 'Pazaryeri', 'Bayi listesi', 'Ürün dosyası'][i], rows: rows($('#ct-' + i).value, CTC) })).filter((s) => s.rows.length); if (sources.length < 2) return toast('En az iki dosya yapıştır.', true); if (await put({ ...r, data: { sources } })) vKatalog(); }
    if (t.id === 'ct-csv') csvDl('katalog-duzeltme.csv', [['Kod', 'Bulgu', 'Alan', 'Ayrıntı', 'Doğru değer'], ...res.issues.map((i) => [i.code, i.kind, i.field, i.t, ''])]); });
}

// ---------- 07 Şartname Asistanı ----------
const RCAT = { teslim: 'Teslim', belge: 'Belge', teknik: 'Teknik', ambalaj: 'Ambalaj', ticari: 'Ticari', kalite: 'Kalite', genel: 'Genel' };
const RST = { acik: 'Açık', hazir: 'Kanıt hazır', eksik: 'Eksik belge', onay: 'Onaylandı', disi: 'Kapsam dışı' };
async function vSartname() {
  if (needStore()) return;
  view.innerHTML = headNo('Şartname Asistanı', 'Kurumsal teklif talebini ya da şartnameyi yapıştır. Calfa zorunlu maddeleri sayfa, kategori, istenen kanıt, sorumlu ve tarihle listeler; önceki cevaplarından kaynak önerir. Sertifika ya da taahhüt uydurmaz; teknik uygunluğu sorumlu kişi onaylar. Onaylanan kalemler Calfa Teklif\'e geçer.', canAnswer() ? '<button class="btn pri" type="button" id="rf-new">Yeni şartname</button>' : '') + '<div id="rf2"><p class="pn-p">Yükleniyor…</p></div>';
  const rs = await recs('rfp'); const box = $('#rf2'); if (!box) return;
  const past = rs.flatMap((r) => (r.data?.items || []).filter((i) => i.evidence && ['hazir', 'onay'].includes(i.status)).map((i) => ({ ...i, from: r.title })));
  const sugg = (it) => { const w = it.text.toLocaleLowerCase('tr-TR').split(/\W+/).filter((x) => x.length > 4); const p = past.find((x) => x.text !== it.text && w.filter((y) => x.text.toLocaleLowerCase('tr-TR').includes(y)).length >= 2); return p ? `<br><span class="pn-sm">Önceki cevap (${esc(p.from)}): ${esc(p.evidence)}</span>` : ''; };
  box.innerHTML = rs.length ? rs.map((r) => { const d = r.data || {}; const it = d.items || []; const miss = it.filter((i) => i.must && !['hazir', 'onay', 'disi'].includes(i.status)).length;
    return card(esc(r.title), `<div class="pn-form bz-grid"><label>Kurum / iş<input data-k="t" value="${esc(r.title)}" maxlength="120"></label><label>Son teslim<input type="date" data-k="due" value="${esc(d.due || '')}"></label></div>
      ${it.length ? `<div class="pn-kpis">${kpi('Madde', it.length)}${kpi('Zorunlu ve eksik', miss, '', miss ? 'warn' : '')}${kpi('Onaylı', it.filter((i) => i.status === 'onay').length)}</div>` + tbl(['Sayfa', 'Madde', 'Tür', 'Kanıt / cevap', 'Sorumlu', 'Tarih', 'Durum'], it.map((i, k) => `<tr data-i="${k}"><td>${i.page ?? '-'}</td><td>${i.must ? '<b>Zorunlu</b> ' : ''}${esc(i.text)}${sugg(i)}</td><td>${esc(RCAT[i.cat] || i.cat)}</td><td><input data-f="evidence" value="${esc(i.evidence || '')}" placeholder="Belge adı ya da cevap"></td><td><input data-f="owner" value="${esc(i.owner || '')}" style="width:100px"></td><td><input type="date" data-f="due" value="${esc(i.due || '')}"></td><td><select data-f="status">${opts(RST, i.status || 'acik')}</select></td></tr>`)) : `<label class="pn-sm">Şartname metni (PDF\'ten kopyala; "Sayfa 3" gibi başlıklar sayfa numarası olarak okunur)${ta('', '', 'Sayfa 1\nÜrünler 30 gün içinde teslim edilmelidir.\nSayfa 3\nISO 9001 sertifikası zorunludur.', 8).replace('<textarea', '<textarea data-k="txt"')}</label><div class="pn-row">${aiBox('rf-ai-' + r.id).replace('id=', 'data-k="ai" id=')}<button class="btn pri sm" type="button" data-read>Maddeleri çıkar</button></div>`}
      ${canAnswer() ? `<div class="pn-row" style="flex-wrap:wrap">${it.length ? '<button class="btn sm pri" type="button" data-sv>Kaydet</button><button class="btn sm" type="button" data-q>Onaylıları Calfa Teklif\'e aktar</button><button class="btn sm" type="button" data-csv>Listeyi indir</button>' : ''}${canWrite() ? '<button class="btn sm danger" type="button" data-rm>Sil</button>' : ''}</div>` : ''}<p class="pn-sm">Başvuruyu ve teknik uygunluğu yetkili kişi onaylar. Gerçek referansı olmayan yetkinlik eklenmez.</p>`, ` data-r="${r.id}"`); }).join('') : empty('Henüz şartname yok.', '"Yeni şartname" ile metni yapıştır.');
  const V = wrapView();
  $('#rf-new')?.addEventListener('click', async () => { if (await put({ kind: 'rfp', title: 'Yeni teklif talebi', status: 'acik', data: { items: [] } })) vSartname(); });
  V.addEventListener('click', async (e) => { const c = e.target.closest('[data-r]'); if (!c) return; const r = rs.find((x) => x.id === c.dataset.r); const t = e.target;
    const read = () => { const items = clone(r.data.items || []); c.querySelectorAll('tr[data-i]').forEach((row) => { const i = items[+row.dataset.i]; row.querySelectorAll('[data-f]').forEach((f) => { i[f.dataset.f] = f.value; }); }); return { ...r, title: c.querySelector('[data-k=t]').value.trim() || r.title, data: { ...r.data, due: c.querySelector('[data-k=due]').value || null, items } }; };
    if (t.matches('[data-read]')) { const txt = c.querySelector('[data-k=txt]').value; if (txt.trim().length < 20) return toast('Şartname metnini yapıştır.', true); t.disabled = true; let items = null;
      if (c.querySelector('[data-k=ai]').checked) { const a = await ai('rfp', txt); if (a?.items?.length) items = a.items.map((i) => ({ text: String(i.text).slice(0, 400), page: i.page, cat: i.cat, must: !!i.must, evidence: '', want: i.evidence || '', owner: '', due: '', status: 'acik' })); }
      if (!items) items = B2.splitRfp(txt); if (!items.length) { t.disabled = false; return toast('Zorunlu madde bulunamadı; metni kontrol et.', true); }
      if (await put({ ...r, data: { ...r.data, items, source_len: txt.length } })) vSartname(); }
    if (t.matches('[data-sv]')) { if (await put(read())) { toast('Kaydedildi'); vSartname(); } }
    if (t.matches('[data-csv]')) { const x = read(); csvDl('sartname.csv', [['Sayfa', 'Zorunlu', 'Madde', 'Tür', 'Kanıt', 'Sorumlu', 'Tarih', 'Durum'], ...x.data.items.map((i) => [i.page ?? '', i.must ? 'evet' : '', i.text, RCAT[i.cat] || i.cat, i.evidence, i.owner, i.due, RST[i.status] || i.status])]); }
    if (t.matches('[data-q]')) { const x = read(); const ok = x.data.items.filter((i) => i.status === 'onay'); if (!ok.length) return toast('Önce kalemleri "Onaylandı" yap.', true); await put(x);
      const q = await put({ kind: 'quote', title: x.title, status: 'acik', data: { sector: 'genel', target_margin: 0.3, customer: { name: x.title, note: 'Şartnameden: ' + ok.length + ' onaylı madde' }, rfp_id: r.id, versions: [{ v: 1, options: [{ name: 'Teklif', days: 7, lines: ok.map((i) => ({ item: i.text.slice(0, 160), code: '', qty: 1, unit: 'kalem', price: 0, cost: 0 })) }], note: ok.filter((i) => i.evidence).map((i) => `${i.text.slice(0, 80)}: ${i.evidence}`).join('\n').slice(0, 1500) }] } });
      if (q) { toast('Teklif taslağı açıldı; fiyatları gir.'); location.hash = 'teklif'; } }
    if (t.matches('[data-rm]')) { if (await del(r.id)) vSartname(); } });
}

Object.assign(VIEWS, { siparis: vSiparis, mesaj: vMesaj, soz: vSoz, kiyas: vKiyas, uclu: vUclu, katalog: vKatalog, sartname: vSartname });
const v0 = location.hash.slice(1); if (P.S.user && ['siparis', 'mesaj', 'soz', 'kiyas', 'uclu', 'katalog', 'sartname'].includes(v0)) setTimeout(() => P.route(), 0);
window.CALFA_BIZP2 = { rows, toTxt, tag, card, tbl, ta, ai, aiBox, today, fileBtn, bindFile };
}
}
