// Calfa işletme araçları: teklifle, ölçüyle, randevuyla ya da bayiye satanlar; emlak ve oto.
// Hepsi tek tabloda (biz_records) durur. Müşteriye giden her şey satıcının onayıyla ve token'lı bağlantıyla gider.
{
const P = window.CALFA_PANEL, B = window.CALFA_BIZ;
if (P && B) {
const { sb, S, $, esc, view, toast, ago, fnErr, tl, tl0, pct, numIn, fmtIn, headNo, kpi, csvDl, canWrite, canAnswer, needStore, VIEWS } = P;

// ---------- ortak ----------
// Her çizimde yeni kapsayıcı: olay dinleyicileri eski ekranlarda birikmez.
const wrapView = () => { const V = document.createElement('div'); V.append(...view.childNodes); view.append(V); return V; };
const tok = () => { const a = new Uint8Array(16); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const pubUrl = (t, extra = '') => new URL('b.html?t=' + encodeURIComponent(t) + extra, location.href).href;
const clone = (o) => JSON.parse(JSON.stringify(o ?? {}));
const dt = (iso) => iso ? new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';
const dd = (iso) => iso ? new Date(iso).toLocaleDateString('tr-TR') : '-';
const val = (v) => v == null ? '' : fmtIn(v);
async function recs(kind, f = (x) => x, limit = 500) {
  const { data, error } = await f(sb.from('biz_records').select('*').eq('store_id', S.store.id).eq('kind', kind)).order('updated_at', { ascending: false }).limit(limit);
  if (error) { toast(error.message, true); return []; }
  return data || [];
}
async function put(r) {
  const row = { title: r.title ?? '', status: r.status ?? 'acik', data: r.data ?? {}, token: r.token ?? null, token_expires: r.token_expires ?? null, owner_name: r.owner_name ?? null, due_at: r.due_at ?? null, starts_at: r.starts_at ?? null, ends_at: r.ends_at ?? null, amount: r.amount ?? null, parent_id: r.parent_id ?? null };
  const res = r.id ? await sb.from('biz_records').update(row).eq('id', r.id).select().single() : await sb.from('biz_records').insert({ ...row, store_id: S.store.id, kind: r.kind }).select().single();
  if (res.error) { toast(res.error.message, true); return null; }
  return res.data;
}
async function del(id) { if (!confirm('Bu kayıt silinsin mi? Geri alınamaz.')) return false; const { error } = await sb.from('biz_records').delete().eq('id', id); if (error) { toast(error.message, true); return false; } return true; }
async function events(ids) { if (!ids.length) return []; const { data } = await sb.from('biz_events').select('record_id, kind, data, created_at').in('record_id', ids).order('created_at', { ascending: false }).limit(2000); return data || []; }
const qrSvg = (url, size = 4) => { try { const q = window.qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: size, margin: 2, scalable: true }); } catch (_) { return ''; } };
const linkBox = (url, waText) => `<div class="bz-link"><div class="bz-qr" aria-hidden="true">${qrSvg(url, 3)}</div><div><p class="pn-sm">Müşteriye gidecek bağlantı</p><p class="pn-res" id="bz-url">${esc(url)}</p><div class="pn-row"><button class="btn sm pri" type="button" data-copy="bz-url">Bağlantıyı kopyala</button>${waText ? `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(waText + '\n' + url)}">WhatsApp'ta paylaş</a>` : ''}<a class="btn sm" target="_blank" rel="noopener" href="${esc(url)}">Müşteri gibi aç</a></div><p class="pn-sm">Bağlantıyı sen paylaşırsın; Calfa müşteriye kendisi mesaj göndermez.</p></div></div>`;
const empty = (t, s = '') => `<div class="pn-empty"><b>${t}</b>${s ? `<span>${s}</span>` : ''}</div>`;
const SECTORS = { perde: 'Perde', mobilya: 'Özel mobilya', tadilat: 'Tadilat ve hizmet', genel: 'Genel' };
const opts = (o, cur) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${esc(v)}</option>`).join('');
const QSTAT = { acik: 'Taslak', gonderildi: 'Gönderildi', secildi: 'Müşteri seçti', degisiklik: 'Değişiklik istedi', onaylandi: 'Üretim onaylı', uretimde: 'Üretimde', bitti: 'Teslim edildi', kayip: 'Kaybedildi', kapali: 'Kapalı' };
const statTag = (s) => `<span class="pn-tag${['onaylandi', 'bitti', 'secildi'].includes(s) ? ' ok' : s === 'kayip' || s === 'degisiklik' ? ' warn' : ''}">${esc(QSTAT[s] || s)}</span>`;

async function priceList() {
  const [r] = await recs('price_list', (x) => x, 1);
  return r || { kind: 'price_list', title: 'Fiyat listesi', status: 'acik', data: { items: [], rules: [] } };
}
const parseRows = (txt, cols) => String(txt || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => l.split(/;|\t/).map((c) => c.trim())).filter((c) => !/^kod$/i.test(c[0])).map((c) => Object.fromEntries(cols.map((k, i) => [k, ['price', 'cost', 'case_qty', 'stock'].includes(k) ? numIn(c[i] ?? '') : (c[i] ?? '')])));

// ---------- Calfa Teklif + Üretim Onayı + İş Kârı ----------
const st = { qid: null };
async function vTeklif() {
  if (needStore()) return;
  if (st.qid) return quoteEditor(st.qid);
  view.innerHTML = headNo('Teklifler', 'Müşterinin notundan seçenekli teklif hazırla. Calfa eksik bilgiyi soru olarak çıkarır, her değişikliğin maliyetini gösterir, atölyeye yalnızca müşterinin onayladığı son sürümü gönderir.', canAnswer() ? '<button class="btn pri" type="button" id="bz-new">Yeni teklif</button>' : '') + '<div id="bz-l"><p class="pn-p">Yükleniyor…</p></div>';
  $('#bz-new')?.addEventListener('click', async () => {
    const pl = await priceList();
    const r = await put({ kind: 'quote', title: 'Yeni müşteri', status: 'acik', data: { sector: S.store.business === 'hizmet' ? 'perde' : 'genel', target_margin: 0.3, customer: {}, versions: [{ v: 1, options: [{ name: 'Seçenek 1', days: 7, lines: [] }], note: '' }], rules_seen: (pl.data.rules || []).length } });
    if (r) { st.qid = r.id; vTeklif(); }
  });
  const qs = await recs('quote'); const box = $('#bz-l'); if (!box) return;
  if (!qs.length) { box.innerHTML = empty('Henüz teklif yok.', 'Yeni teklif oluştur ya da sitenden gelen bir talebi teklife çevir.'); return; }
  const open = qs.filter((x) => !['kayip', 'kapali', 'bitti'].includes(x.status));
  box.innerHTML = `<div class="pn-kpis">${kpi('Açık teklif', open.length)}${kpi('Müşteri seçti', qs.filter((x) => ['secildi', 'onaylandi', 'uretimde'].includes(x.status)).length)}${kpi('Değişiklik isteyen', qs.filter((x) => x.status === 'degisiklik').length, '', qs.some((x) => x.status === 'degisiklik') ? 'warn' : '')}${kpi('Açık teklif tutarı', tl0(open.reduce((a, x) => a + (+x.amount || 0), 0)))}</div>
  <section class="pn-card"><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Müşteri</th><th>Durum</th><th class="r">Tutar</th><th>Sonraki adım</th><th>Güncelleme</th></tr></thead><tbody>${qs.map((x) => `<tr><td><a href="#teklif" data-q="${x.id}">${esc(x.title || 'Adsız')}</a><small class="pn-sm" style="display:block">${esc(SECTORS[x.data?.sector] || '')}</small></td><td>${statTag(x.status)}</td><td class="r">${x.amount != null ? tl0(+x.amount) : '-'}</td><td>${esc(x.data?.next_step || '-')}${x.due_at ? `<small class="pn-sm" style="display:block">${dd(x.due_at)}${new Date(x.due_at) < new Date() ? ' · <b>gecikti</b>' : ''}</small>` : ''}</td><td class="nowrap">${ago(x.updated_at)}</td></tr>`).join('')}</tbody></table></div></section>`;
  box.addEventListener('click', (e) => { const a = e.target.closest('[data-q]'); if (!a) return; e.preventDefault(); st.qid = a.dataset.q; vTeklif(); });
}

async function quoteEditor(id) {
  const { data: r, error } = await sb.from('biz_records').select('*').eq('id', id).single();
  if (error || !r) { st.qid = null; return vTeklif(); }
  const [pl, ev] = await Promise.all([priceList(), events([id])]);
  const d = clone(r.data); d.versions = d.versions?.length ? d.versions : [{ v: 1, options: [{ name: 'Seçenek 1', days: 7, lines: [] }] }];
  const sent = d.versions.filter((v) => v.sent_at); const lastSent = sent[sent.length - 1];
  let draft = d.versions[d.versions.length - 1];
  if (draft.sent_at) { draft = { ...clone(draft), v: draft.v + 1, sent_at: null, note: draft.note || '' }; d.versions.push(draft); }
  const m = d.target_margin ?? 0.3; const ro = !canAnswer();
  const qs = B.missingQuestions(d.sector, d.customer?.note, d.customer);
  const lineRow = (l, oi, li) => `<tr><td><input list="bz-pl" data-f="item" data-o="${oi}" data-l="${li}" value="${esc(l.item || '')}" aria-label="Kalem"></td><td><input data-f="code" data-o="${oi}" data-l="${li}" value="${esc(l.code || '')}" aria-label="Kod" style="width:90px"></td><td><input data-f="qty" data-o="${oi}" data-l="${li}" value="${val(l.qty)}" inputmode="decimal" aria-label="Miktar" style="width:64px"></td><td><input data-f="unit" data-o="${oi}" data-l="${li}" value="${esc(l.unit || '')}" aria-label="Birim" style="width:64px"></td><td><input data-f="price" data-o="${oi}" data-l="${li}" value="${val(l.price)}" inputmode="decimal" aria-label="Birim satış fiyatı" style="width:96px"></td><td><input data-f="cost" data-o="${oi}" data-l="${li}" value="${val(l.cost)}" inputmode="decimal" aria-label="Birim maliyet" style="width:96px"></td><td><button class="btn sm" type="button" data-rm="${oi}:${li}" aria-label="Satırı sil">Sil</button></td></tr>`;
  const optCard = (o, oi) => {
    const T = B.total(o.lines), C = B.cost(o.lines), mm = B.margin(T, C), tp = B.targetPrice(C, m);
    const prev = lastSent?.options?.[oi]; const w = prev ? B.changeWarning(B.optionDiff(prev, o), m) : null; const df = prev ? B.optionDiff(prev, o) : null;
    return `<div class="bz-opt"><div class="pn-row" style="flex-wrap:wrap"><input data-on="${oi}" value="${esc(o.name)}" aria-label="Seçenek adı" style="font-weight:700;max-width:220px"><label class="pn-sm">Termin (gün) <input data-od="${oi}" value="${val(o.days)}" inputmode="numeric" style="width:60px"></label>${d.versions.length && oi > 0 ? `<button class="btn sm" type="button" data-rmo="${oi}">Seçeneği sil</button>` : ''}</div>
    <div class="pn-tbl-w"><table class="pn-tbl bz-lines"><thead><tr><th>Kalem</th><th>Kod</th><th>Miktar</th><th>Birim</th><th>Satış (birim)</th><th>Maliyet (birim)</th><th></th></tr></thead><tbody>${(o.lines || []).map((l, li) => lineRow(l, oi, li)).join('')}</tbody></table></div>
    <div class="pn-row"><button class="btn sm" type="button" data-add="${oi}">Satır ekle</button></div>
    <div class="pn-kpis">${kpi('Müşteriye toplam', tl(T))}${kpi('Doğrudan gider', tl(C))}${kpi('İşten kalan katkı', tl(T - C))}${kpi('Katkı marjı', mm == null ? '-' : pct(mm), '', mm != null && mm < m ? 'warn' : '')}</div>
    ${tp != null && C > 0 && tp - T >= 1 ? `<p class="pn-p">%${Math.round(m * 100)} hedef marj için fiyat: <b>${tl(tp)}</b> (${tl(C)} / (1 - ${fmtIn(m)})). <button class="btn sm" type="button" data-tp="${oi}">Satış fiyatlarını buna göre ayarla</button></p>` : ''}
    ${w ? `<div class="pn-note ${w.under ? 'bad' : ''}"><b>v${lastSent.v} ile fark:</b> ${esc(w.text)}</div>` : ''}
    ${df && (df.added.length || df.removed.length || df.changed.length || df.daysFrom !== df.daysTo) ? `<p class="pn-sm">Değişen satırlar: ${[...df.added.map((l) => '+ ' + (l.item || l.code)), ...df.removed.map((l) => '− ' + (l.item || l.code)), ...df.changed.map((c) => `${c.item}: ${c.field} ${c.from ?? '-'} → ${c.to ?? '-'}`), ...(df.daysFrom !== df.daysTo ? [`termin ${df.daysFrom ?? '-'} → ${df.daysTo ?? '-'} gün`] : [])].map(esc).join(' · ')}</p>` : ''}</div>`;
  };
  const views = ev.filter((e) => e.kind === 'view'); const curSent = lastSent;
  const chosen = d.chosen && curSent && d.chosen.v === curSent.v ? curSent.options[d.chosen.option] : null;
  const prodReady = !!chosen; const approvedCur = d.approved && curSent && d.approved.v === curSent.v && d.production?.v === curSent.v;
  const planned = chosen ? chosen.lines.filter((l) => B.num(l.cost) > 0).map((l) => ({ item: l.item || l.code, planned: B.r2(B.num(l.qty) * B.num(l.cost)) })) : [];
  const extras = d.actual?.extra || [];
  const act = d.actual?.lines || planned.map((p) => ({ ...p, actual: p.planned, cause: '' }));
  const jr = chosen ? B.jobResult([...act, ...extras.map((x) => ({ planned: 0, actual: x.actual }))].map((x) => ({ planned: x.planned || 0 })), [...act, ...extras.map((x) => ({ ...x, planned: 0 }))]) : null;
  const CAUSES = { '': 'Neden seç', fiyatlama: 'Eksik fiyatlama', musteri: 'Müşteri değişikliği', uygulama: 'Uygulama hatası', tedarik: 'Tedarikçi fiyatı', belirsiz: 'Belirsiz' };

  view.innerHTML = headNo(esc(r.title || 'Teklif'), `${statTag(r.status)} · v${draft.v} taslak${curSent ? ` · müşteride v${curSent.v}` : ''}`, '<button class="btn" type="button" id="bz-back">Tüm teklifler</button>') +
  `<datalist id="bz-pl">${(pl.data.items || []).map((i) => `<option value="${esc(i.name)}">${esc(i.code)} · ${esc(i.unit)} · ${tl(i.price)}</option>`).join('')}</datalist>
  <section class="pn-card"><h2>1. Netleştir</h2><div class="pn-form bz-grid">
    <label>Müşteri adı<input id="c-name" value="${esc(d.customer?.name || '')}" maxlength="80"></label>
    <label>Telefon<input id="c-phone" value="${esc(d.customer?.phone || '')}" maxlength="30" inputmode="tel"></label>
    <label>İlçe<input id="c-district" value="${esc(d.customer?.district || '')}" maxlength="60"></label>
    <label>Sektör<select id="c-sector">${opts(SECTORS, d.sector)}</select></label>
    <label class="wide">Müşterinin talebi (mesajı olduğu gibi yapıştır)<textarea id="c-note" rows="3" maxlength="2000">${esc(d.customer?.note || '')}</textarea></label>
    <label>Hedef katkı marjı (%)<input id="c-m" value="${fmtIn(Math.round(m * 1000) / 10)}" inputmode="decimal" style="width:80px"></label>
  </div>
  <h3>Müşteriye sorulacak eksik bilgiler</h3>${qs.length ? `<ul class="bz-checks">${qs.map((x) => `<li><label><input type="checkbox" data-qq="${esc(x.q)}" ${(d.questions_public || []).includes(x.q) ? 'checked' : ''}> ${esc(x.q)}</label></li>`).join('')}</ul><p class="pn-res" id="bz-ask">${esc(qs.filter((x) => (d.questions_public || []).includes(x.q)).map((x, i) => `${i + 1}. ${x.q}`).join('\n') || 'Sormak istediklerini işaretle.')}</p><div class="pn-row"><button class="btn sm" type="button" data-copy="bz-ask">Soruları kopyala</button></div><p class="pn-sm">İşaretlediğin sorular teklif bağlantısında da görünür. Tahmini ölçüyü kesin ölçüyle karıştırma: kesin ölçü keşifte alınır.</p>` : '<p class="pn-p">Talepte eksik bilgi görünmüyor.</p>'}
  ${(pl.data.rules || []).length ? `<div class="pn-note"><b>Önceki işlerden kuralların:</b> ${(pl.data.rules || []).map(esc).join(' · ')}</div>` : ''}</section>

  <section class="pn-card"><h2>2. Fiyatlandır</h2><p class="pn-sm">Kalem adını yazarken fiyat listenden seçebilirsin; seçince kod, birim, fiyat ve maliyet dolar. Maliyet müşteriye hiç gösterilmez.</p>
    <div id="bz-opts">${draft.options.map(optCard).join('')}</div>
    <div class="pn-row">${draft.options.length < 3 ? '<button class="btn" type="button" id="bz-addo">Seçenek ekle</button>' : ''}</div>
    <label class="pn-form">Müşteriye not (isteğe bağlı)<textarea id="bz-vnote" rows="2" maxlength="1000">${esc(draft.note || '')}</textarea></label>
    <label class="pn-form">Teklife dahil olmayanlar<input id="bz-exc" value="${esc(d.excluded || '')}" maxlength="600" placeholder="Ör. Korniş, duvar tamiri, eski perdenin sökümü"></label>
    <label class="pn-form">Teklif geçerlilik tarihi<input type="date" id="bz-valid" value="${esc((d.valid_until || '').slice(0, 10))}"></label>
    ${ro ? '' : `<div class="pn-row"><button class="btn" type="button" id="bz-save">Taslağı kaydet</button><button class="btn pri" type="button" id="bz-send">v${draft.v} sürümünü müşteriye aç</button></div>`}
    ${r.token && curSent ? linkBox(pubUrl(r.token), `Merhaba ${d.customer?.name || ''}, teklifinizi hazırladık. Seçeneği buradan işaretleyebilirsiniz:`) : ''}
  </section>

  <section class="pn-card"><h2>3. Müşterinin seçimi</h2>
    <p class="pn-p">${views.length ? `Bağlantı ${views.length} kez açıldı, son ${dt(views[0].created_at)}.` : curSent ? 'Bağlantı henüz açılmadı.' : 'Teklif henüz müşteriye açılmadı.'}</p>
    ${d.chosen ? `<p class="pn-p"><b>${esc(d.chosen.name)}</b>, v${d.chosen.v} sürümünde <b>${esc(curSent && d.chosen.v === curSent.v ? curSent.options[d.chosen.option]?.name : 'seçenek ' + (d.chosen.option + 1))}</b> seçeneğini işaretledi (${dt(d.chosen.at)}).${d.chosen.v !== curSent?.v ? ' <b>Bu seçim eski bir sürüme ait.</b>' : ''}${d.chosen.note ? ` Notu: “${esc(d.chosen.note)}”` : ''}</p>` : ''}
    ${(d.change_requests || []).length ? `<h3>Değişiklik istekleri</h3><ul class="bz-checks">${d.change_requests.map((c, i) => `<li><label><input type="checkbox" data-cr="${i}" ${c.done ? 'checked' : ''} ${ro ? 'disabled' : ''}> v${c.v} · ${dt(c.at)}: ${esc(c.text)}</label></li>`).join('')}</ul><p class="pn-sm">İsteği yeni sürüme işle, sonra işaretle. Atölye işe başlamadan önce yeni fiyat ve tarih müşteriye yeni sürüm olarak gider.</p>` : ''}
  </section>

  <section class="pn-card"><h2>4. Üretim onayı</h2>${prodReady ? `<p class="pn-p">Müşteri ve atölye aynı sürümü görür. Bir satır değişirse eski onay yeni sürüm için geçersiz olur; eski çıktılar silinmez ama karekodla açılınca uyarı verir.</p>
    <div class="pn-form bz-grid"><label>Yön, açılış, montaj tarafı<input id="pr-dir" value="${esc(d.production?.direction || '')}" maxlength="200" placeholder="Ör. Sağdan toplama, tavana montaj"></label><label class="wide">Müşterinin göreceği üretim notu<textarea id="pr-pub" rows="2" maxlength="600">${esc(d.production?.public_notes || '')}</textarea></label><label class="wide">Atölyeye iç not (müşteri görmez)<textarea id="pr-int" rows="2" maxlength="600">${esc(d.production?.internal || '')}</textarea></label></div>
    <p class="pn-p">${approvedCur ? `<span class="pn-tag ok">Onaylı</span> ${esc(d.approved.name)}, v${d.approved.v} · ${dt(d.approved.at)}` : d.production?.v === curSent?.v ? '<span class="pn-tag">Müşteri onayı bekleniyor</span>' : '<span class="pn-tag">Onaya açılmadı</span>'}</p>
    ${ro ? '' : `<div class="pn-row"><button class="btn" type="button" id="pr-open">Üretim özetini müşteri onayına aç</button><button class="btn pri" type="button" id="pr-print" ${approvedCur ? '' : 'disabled'}>İş emrini yazdır</button></div>`}
    <p class="pn-sm">İş emri yalnızca müşterinin onayladığı son sürümden çıkar. Bu kayıt hukuki imza yerine geçmez.</p>` : '<p class="pn-p">Müşteri güncel sürümde bir seçenek işaretleyince açılır.</p>'}</section>

  <section class="pn-card"><h2>5. İş kârı</h2>${chosen ? `<p class="pn-p">İş bitince gerçekleşen giderleri yaz. Calfa farkı nedenine göre ayırır.</p>
    <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Gider</th><th class="r">Planlanan</th><th>Gerçekleşen</th><th>Fark nedeni</th></tr></thead><tbody>${act.map((x, i) => `<tr><td>${esc(x.item)}</td><td class="r">${tl(x.planned)}</td><td><input data-ja="${i}" value="${val(x.actual)}" inputmode="decimal" style="width:110px"></td><td><select data-jc="${i}">${opts(CAUSES, x.cause || '')}</select></td></tr>`).join('')}${extras.map((x, i) => `<tr><td><input data-xi="${i}" value="${esc(x.item)}" style="width:160px"></td><td class="r">${tl(0)}</td><td><input data-xa="${i}" value="${val(x.actual)}" inputmode="decimal" style="width:110px"></td><td><select data-xc="${i}">${opts(CAUSES, x.cause || '')}</select></td></tr>`).join('')}</tbody></table></div>
    <div class="pn-row"><button class="btn sm" type="button" id="jb-add">Plansız gider ekle (ikinci yolculuk, düzeltme…)</button>${ro ? '' : '<button class="btn sm pri" type="button" id="jb-save">Kaydet</button>'}</div>
    ${jr ? `<div class="pn-kpis">${kpi('Planlanan gider', tl(jr.planned))}${kpi('Gerçekleşen', tl(jr.actual))}${kpi('Fark', tl(jr.diff), '', jr.diff > 0 ? 'warn' : '')}${kpi('Gerçek katkı marjı', (() => { const T = B.total(chosen.lines); const mm = B.margin(T, jr.actual); return mm == null ? '-' : pct(mm); })())}</div>
    ${Object.keys(jr.byCause).length ? `<p class="pn-p">Farkın kaynağı: ${Object.entries(jr.byCause).map(([k, v]) => `${esc(CAUSES[k] || k)} ${tl(v)}`).join(' · ')}</p>` : ''}
    ${jr.byCause.fiyatlama > 0 ? `<div class="pn-note">Eksik fiyatlama ${tl(jr.byCause.fiyatlama)}. Bir sonraki teklif için kural ekleyelim mi? <input id="jb-rule" maxlength="160" placeholder="Ör. 3. kat üstü asansörsüz işe taşıma satırı ekle" style="min-width:280px"> <button class="btn sm" type="button" id="jb-rule-add">Kurala ekle</button></div>` : ''}` : ''}` : '<p class="pn-p">Müşteri bir seçenek seçince planlanan giderler buraya gelir.</p>'}</section>

  <section class="pn-card"><h2>Takip</h2><div class="pn-form bz-grid">
    <label>Sonraki adım<input id="fu-step" value="${esc(d.next_step || '')}" maxlength="160" placeholder="Ör. Cuma keşfe git"></label>
    <label>Sorumlu<input id="fu-own" value="${esc(r.owner_name || '')}" maxlength="80"></label>
    <label>Tarih<input type="date" id="fu-due" value="${esc((r.due_at || '').slice(0, 10))}"></label>
    <label>Durum<select id="fu-stat">${opts(QSTAT, r.status)}</select></label>
    <label>Kaybedildiyse neden<select id="fu-lost">${opts({ '': '-', ...B.LOST }, d.lost?.reason || '')}</select></label>
  </div>${ro ? '' : '<div class="pn-row"><button class="btn" type="button" id="fu-save">Takibi kaydet</button>' + (canWrite() ? '<button class="btn danger" type="button" id="bz-del">Teklifi sil</button>' : '') + '</div>'}
  <p class="pn-sm">Yanıt gelmemesini "pahalı bulundu" ile karıştırma: emin değilsen "Yanıt gelmedi" ya da "Bilinmiyor" seç.</p></section>`;

  // --- olaylar
  $('#bz-back').addEventListener('click', () => { st.qid = null; vTeklif(); });
  const read = () => {
    d.customer = { name: $('#c-name').value.trim(), phone: $('#c-phone').value.trim(), district: $('#c-district').value.trim(), note: $('#c-note').value };
    d.sector = $('#c-sector').value; const mm = numIn($('#c-m').value); d.target_margin = mm == null ? 0.3 : Math.min(0.95, Math.max(0, mm / 100));
    d.questions_public = [...view.querySelectorAll('[data-qq]')].filter((x) => x.checked).map((x) => x.dataset.qq);
    for (const i of view.querySelectorAll('[data-f]')) { const l = draft.options[+i.dataset.o].lines[+i.dataset.l]; const f = i.dataset.f; l[f] = ['qty', 'price', 'cost'].includes(f) ? numIn(i.value) : i.value.trim(); }
    for (const i of view.querySelectorAll('[data-on]')) draft.options[+i.dataset.on].name = i.value.trim() || 'Seçenek ' + (+i.dataset.on + 1);
    for (const i of view.querySelectorAll('[data-od]')) draft.options[+i.dataset.od].days = numIn(i.value);
    draft.note = $('#bz-vnote').value.trim(); d.excluded = $('#bz-exc').value.trim(); d.valid_until = $('#bz-valid').value || null;
    if ($('#pr-dir')) d.production = { ...(d.production || {}), direction: $('#pr-dir').value.trim(), public_notes: $('#pr-pub').value.trim(), internal: $('#pr-int').value.trim() };
    for (const i of view.querySelectorAll('[data-cr]')) d.change_requests[+i.dataset.cr].done = i.checked;
    if (chosen) {
      d.actual = { lines: act.map((x, i) => ({ ...x, actual: numIn(view.querySelector(`[data-ja="${i}"]`)?.value) ?? x.actual, cause: view.querySelector(`[data-jc="${i}"]`)?.value || '' })), extra: extras.map((x, i) => ({ item: view.querySelector(`[data-xi="${i}"]`)?.value || x.item, actual: numIn(view.querySelector(`[data-xa="${i}"]`)?.value) ?? 0, cause: view.querySelector(`[data-xc="${i}"]`)?.value || '' })) };
    }
    d.next_step = $('#fu-step').value.trim();
  };
  const strip = () => { for (const o of draft.options) o.lines = (o.lines || []).filter((l) => l.item || l.code || l.price || l.cost); };
  const save = async (extra = {}, msg = 'Kaydedildi') => {
    read(); strip(); const lost = $('#fu-lost').value;
    if (lost) d.lost = { reason: lost, at: d.lost?.at || new Date().toISOString() }; else delete d.lost;
    const o = draft.options[0];
    const nr = await put({ ...r, title: d.customer.name || r.title || 'Adsız', data: d, owner_name: $('#fu-own').value.trim() || null, due_at: $('#fu-due').value ? new Date($('#fu-due').value + 'T09:00:00').toISOString() : null, status: lost ? 'kayip' : $('#fu-stat').value, amount: r.amount ?? (o ? B.total(o.lines) : null), ...extra });
    if (nr) { toast(msg); quoteEditor(id); }
  };
  const rerender = async () => { r.data = d; d.versions[d.versions.length - 1] = draft; const t = r.data; await sb.from('biz_records').update({ data: t }).eq('id', id); quoteEditor(id); };
  const V = wrapView();
  V.addEventListener('change', (e) => {
    const i = e.target.closest('[data-f="item"]'); if (!i) return;
    const it = (pl.data.items || []).find((x) => x.name === i.value); if (!it) return;
    const l = draft.options[+i.dataset.o].lines[+i.dataset.l]; read(); Object.assign(l, { item: it.name, code: it.code, unit: it.unit, price: it.price, cost: it.cost }); rerender();
  });
  V.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.matches('[data-qq]')) { read(); $('#bz-ask').textContent = d.questions_public.map((x, i) => `${i + 1}. ${x}`).join('\n') || 'Sormak istediklerini işaretle.'; return; }
    if (t.dataset.add != null) { read(); draft.options[+t.dataset.add].lines.push({ item: '', code: '', qty: 1, unit: 'adet', price: null, cost: null }); return rerender(); }
    if (t.dataset.rm) { const [oi, li] = t.dataset.rm.split(':').map(Number); read(); draft.options[oi].lines.splice(li, 1); return rerender(); }
    if (t.dataset.rmo) { read(); draft.options.splice(+t.dataset.rmo, 1); return rerender(); }
    if (t.dataset.tp != null) { read(); const o = draft.options[+t.dataset.tp]; const T = B.total(o.lines), C = B.cost(o.lines), tp = B.targetPrice(C, d.target_margin); if (!T) return toast('Önce satış fiyatı olan bir satır ekle.', true); const k = tp / T; o.lines.forEach((l) => { if (B.num(l.price)) l.price = B.r2(B.num(l.price) * k); }); return rerender(); }
    if (t.id === 'bz-addo') { read(); const base = clone(draft.options[draft.options.length - 1]); base.name = 'Seçenek ' + (draft.options.length + 1); draft.options.push(base); return rerender(); }
    if (t.id === 'bz-save') return save();
    if (t.id === 'bz-send') {
      read(); strip(); if (!draft.options.some((o) => o.lines.length && B.total(o.lines) > 0)) return toast('Fiyatı olan en az bir seçenek gerekli.', true);
      const under = draft.options.filter((o) => { const mm = B.margin(B.total(o.lines), B.cost(o.lines)); return mm != null && mm < d.target_margin; });
      if (under.length && !confirm(`${under.map((o) => o.name).join(', ')} hedef marjın altında. Yine de müşteriye açılsın mı?`)) return;
      draft.sent_at = new Date().toISOString();
      return save({ token: r.token || tok(), status: ['secildi', 'onaylandi', 'degisiklik'].includes(r.status) ? 'gonderildi' : (r.status === 'acik' ? 'gonderildi' : r.status), amount: B.total(draft.options[0].lines) }, `v${draft.v} müşteriye açıldı. Bağlantıyı paylaş.`);
    }
    if (t.id === 'pr-open') { read(); d.production.v = curSent.v; return save({}, 'Üretim özeti müşteri onayına açıldı.'); }
    if (t.id === 'pr-print') return printJob(r, d, curSent, chosen);
    if (t.id === 'jb-add') { read(); d.actual.extra = [...(d.actual.extra || []), { item: 'İkinci yolculuk', actual: 0, cause: 'belirsiz' }]; return rerender(); }
    if (t.id === 'jb-save') return save({}, 'İş kârı kaydedildi.');
    if (t.id === 'jb-rule-add') { const v = $('#jb-rule').value.trim(); if (!v) return; pl.data.rules = [...(pl.data.rules || []), v].slice(-20); if (await put(pl)) toast('Kural eklendi; yeni tekliflerde hatırlatılır.'); return; }
    if (t.id === 'fu-save') return save({}, 'Takip kaydedildi.');
    if (t.id === 'bz-del') { if (await del(id)) { st.qid = null; vTeklif(); } }
  });
}

function printJob(r, d, v, o) {
  const url = pubUrl(r.token, '&v=' + v.v + '&is=1');
  const w = window.open('', '_blank'); if (!w) return toast('Açılır pencereye izin ver.', true);
  w.document.write(`<!doctype html><html lang="tr"><meta charset="utf-8"><title>İş emri · ${esc(r.title)} · v${v.v}</title><style>body{font:14px system-ui,sans-serif;margin:28px;color:#111}h1{font-size:20px;margin:0 0 4px}table{border-collapse:collapse;width:100%;margin:14px 0}td,th{border:1px solid #bbb;padding:6px 8px;text-align:left}.top{display:flex;justify-content:space-between;gap:20px}.qr svg{width:120px;height:120px}.small{color:#555;font-size:12px}</style>
  <div class="top"><div><h1>İş emri: ${esc(r.title)}</h1><p>${esc(S.store.name)} · Sürüm <b>v${v.v}</b> · ${esc(o.name)}</p><p>Müşteri onayı: ${esc(d.approved.name)}, ${dt(d.approved.at)}</p><p>İlçe: ${esc(d.customer?.district || '-')} · Termin: ${o.days ?? '-'} gün</p></div><div class="qr">${qrSvg(url, 3)}<p class="small">Okut: güncel sürüm mü?</p></div></div>
  <table><thead><tr><th>Kalem</th><th>Kod</th><th>Miktar</th><th>Birim</th></tr></thead><tbody>${o.lines.map((l) => `<tr><td>${esc(l.item)}</td><td>${esc(l.code || '')}</td><td>${esc(fmtIn(l.qty))}</td><td>${esc(l.unit || '')}</td></tr>`).join('')}</tbody></table>
  <p><b>Yön ve montaj:</b> ${esc(d.production?.direction || '-')}</p><p><b>Müşteri notu:</b> ${esc(d.production?.public_notes || '-')}</p><p><b>İç not:</b> ${esc(d.production?.internal || '-')}</p><p><b>Dahil olmayanlar:</b> ${esc(d.excluded || '-')}</p>
  <p class="small">Bu çıktı v${v.v} içindir. Sonra yeni bir sürüm onaylanırsa karekod uyarı verir; eski çıktıyla üretim yapma.</p><script>print()<\/script></html>`);
  w.document.close();
}

// ---------- Kaçan satışlar ----------
async function vKacan() {
  if (needStore()) return;
  view.innerHTML = headNo('Kaçan satışlar', 'Her açık teklifin bir sonraki adımı ve sorumlusu olsun. Kaybedilen işin nedenini kaydet; yanıt gelmemesini pahalı bulunmakla karıştırma.') + '<div id="kc"><p class="pn-p">Yükleniyor…</p></div>';
  const qs = await recs('quote'); const ev = await events(qs.map((x) => x.id)); const box = $('#kc'); if (!box) return;
  const lastView = new Map(); for (const e of ev) if (e.kind === 'view' && !lastView.has(e.record_id)) lastView.set(e.record_id, e.created_at);
  const now = Date.now(), D = 86400000;
  const open = qs.filter((x) => !['kayip', 'kapali', 'bitti', 'onaylandi', 'uretimde'].includes(x.status));
  const flags = (x) => { const f = []; const sent = (x.data?.versions || []).filter((v) => v.sent_at).slice(-1)[0];
    if (!x.data?.next_step) f.push('Sonraki adım yok'); if (x.due_at && new Date(x.due_at) < now) f.push('Gecikti');
    if (sent && !lastView.has(x.id) && now - new Date(sent.sent_at) > D) f.push('Müşteri açmadı');
    if (sent && lastView.has(x.id) && x.status === 'gonderildi' && now - new Date(lastView.get(x.id)) > 3 * D) f.push('Açtı, 3 gündür karar yok');
    if (x.status === 'degisiklik') f.push('Değişiklik bekliyor'); return f; };
  const rows = open.map((x) => ({ x, f: flags(x) })).sort((a, b) => b.f.length - a.f.length);
  const lost = qs.filter((x) => x.status === 'kayip'); const by = {}; for (const x of lost) { const k = x.data?.lost?.reason || 'bilinmiyor'; by[k] = (by[k] || 0) + 1; }
  const max = Math.max(1, ...Object.values(by));
  const sentAll = qs.filter((x) => (x.data?.versions || []).some((v) => v.sent_at)); const won = sentAll.filter((x) => ['secildi', 'onaylandi', 'uretimde', 'bitti'].includes(x.status));
  box.innerHTML = `<div class="pn-kpis">${kpi('Açık teklif', open.length)}${kpi('Takibi geciken', rows.filter((r) => r.f.length).length, '', rows.some((r) => r.f.length) ? 'warn' : '')}${kpi('Kazanılan / gönderilen', `${won.length} / ${sentAll.length}`)}${kpi('Kaybedilen', lost.length)}</div>
  <section class="pn-card"><h2>Takip listesi</h2>${rows.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Müşteri</th><th>Durum</th><th>Uyarı</th><th>Sonraki adım</th><th>Sorumlu</th></tr></thead><tbody>${rows.map(({ x, f }) => `<tr><td><a href="#teklif" data-q="${x.id}">${esc(x.title)}</a></td><td>${statTag(x.status)}</td><td>${f.length ? f.map((t) => `<span class="pn-tag warn">${esc(t)}</span>`).join(' ') : '<span class="pn-tag ok">Yolunda</span>'}</td><td>${esc(x.data?.next_step || '-')}</td><td>${esc(x.owner_name || '-')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="pn-p">Açık teklif yok.</p>'}</section>
  <section class="pn-card"><h2>Kayıp nedenleri</h2>${lost.length ? `<div class="pn-bars">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<p><span>${esc(B.LOST[k] || k)}</span><i style="--w:${Math.round(n / max * 100)}%"></i><b>${n}</b></p>`).join('')}</div>
  ${lost.filter((x) => x.data?.lost?.reason === 'stok').length ? `<h3>Stok yüzünden kaybedilenler</h3><ul class="pn-pay">${lost.filter((x) => x.data?.lost?.reason === 'stok').map((x) => `<li><span>${esc(x.title)} · ${dd(x.data.lost.at)}</span>${canAnswer() ? `<button class="btn sm" type="button" data-re="${x.id}">Stok geldi, yeniden aç</button>` : ''}</li>`).join('')}</ul>` : ''}
  <p class="pn-sm">Örneklem küçükse yalnızca adetlere bak; oran çıkarma.</p>` : '<p class="pn-p">Kaybedilen teklif yok ya da nedeni girilmemiş.</p>'}</section>`;
  box.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-q]'); if (a) { e.preventDefault(); st.qid = a.dataset.q; location.hash = '#teklif'; if (location.hash === '#teklif') vTeklif(); return; }
    const re = e.target.closest('[data-re]'); if (re) { const x = qs.find((y) => y.id === re.dataset.re); const d = clone(x.data); d.next_step = 'Stok geldi: müşteriyi ara'; delete d.lost; if (await put({ ...x, data: d, status: 'gonderildi', due_at: new Date().toISOString() })) { toast('Teklif yeniden açıldı, takip listesine eklendi.'); vKacan(); } }
  });
}

// ---------- Tedarikçi fiyatları + fiyat listesi ----------
async function vTedarik() {
  if (needStore()) return;
  const pl = await priceList();
  view.innerHTML = headNo('Tedarikçi fiyatları', 'Eski ve yeni fiyat listesini yapıştır. Calfa yalnızca kod ve birim aynıysa eşleştirir; birim değişenleri ayrı listeler ve hangi açık tekliflerin hedef marjın altına indiğini gösterir.') +
  `<section class="pn-card"><h2>Fiyat listen</h2><p class="pn-sm">Her satır: kod; ad; birim; satış fiyatı; maliyet. Excel'den kopyalayıp yapıştırabilirsin. Teklif ekranında kalemler bu listeden dolar.</p>
  <textarea id="pl-txt" rows="6" class="bz-mono">${esc((pl.data.items || []).map((i) => [i.code, i.name, i.unit, fmtIn(i.price), fmtIn(i.cost)].join(';')).join('\n'))}</textarea>
  ${canAnswer() ? '<div class="pn-row"><button class="btn pri" type="button" id="pl-save">Fiyat listesini kaydet</button><button class="btn" type="button" id="pl-csv">CSV indir</button></div>' : ''}
  ${(pl.data.rules || []).length ? `<h3>Teklif kuralların</h3><ul class="pn-pay">${pl.data.rules.map((x, i) => `<li><span>${esc(x)}</span>${canAnswer() ? `<button class="btn sm" type="button" data-rr="${i}">Kaldır</button>` : ''}</li>`).join('')}</ul>` : ''}</section>
  <section class="pn-card"><h2>Yeni tedarikçi listesi geldi</h2><div class="pn-grid bz-two"><label class="pn-form">Eski liste (kod; ad; birim; fiyat)<textarea id="sp-old" rows="7" class="bz-mono" placeholder="KT-101;Keten tül;metre;180"></textarea></label><label class="pn-form">Yeni liste<textarea id="sp-new" rows="7" class="bz-mono" placeholder="KT-101;Keten tül;metre;198"></textarea></label></div>
  <div class="pn-row"><button class="btn" type="button" id="sp-fill">Eski liste olarak fiyat listemi kullan</button><button class="btn pri" type="button" id="sp-go">Karşılaştır</button></div><div id="sp-res"></div></section>`;
  $('#pl-save')?.addEventListener('click', async () => { pl.data.items = parseRows($('#pl-txt').value, ['code', 'name', 'unit', 'price', 'cost']).filter((x) => x.code || x.name); if (await put(pl)) { toast(`${pl.data.items.length} kalem kaydedildi.`); vTedarik(); } });
  $('#pl-csv')?.addEventListener('click', () => csvDl('fiyat-listesi.csv', [['kod', 'ad', 'birim', 'satış', 'maliyet'], ...(pl.data.items || []).map((i) => [i.code, i.name, i.unit, fmtIn(i.price), fmtIn(i.cost)])]));
  view.querySelectorAll('[data-rr]').forEach((b) => b.addEventListener('click', async () => { pl.data.rules.splice(+b.dataset.rr, 1); if (await put(pl)) vTedarik(); }));
  $('#sp-fill').addEventListener('click', () => { $('#sp-old').value = (pl.data.items || []).map((i) => [i.code, i.name, i.unit, fmtIn(i.cost)].join(';')).join('\n'); });
  $('#sp-go').addEventListener('click', async () => {
    const o = parseRows($('#sp-old').value, ['code', 'name', 'unit', 'price']), n = parseRows($('#sp-new').value, ['code', 'name', 'unit', 'price']);
    if (!o.length || !n.length) return toast('İki listeyi de yapıştır.', true);
    const df = B.priceListDiff(o, n); const qs = (await recs('quote')).filter((x) => !['kayip', 'kapali', 'bitti'].includes(x.status));
    const aff = B.affectedQuotes(qs, df.changed, 0.3);
    $('#sp-res').innerHTML = `<div class="pn-kpis">${kpi('Fiyatı değişen', df.changed.length)}${kpi('Birimi değişen', df.unitChanged.length, 'elle kontrol et', df.unitChanged.length ? 'warn' : '')}${kpi('Yeni / çıkan', `${df.added.length} / ${df.removed.length}`)}${kpi('Etkilenen açık teklif', aff.length, `${aff.filter((x) => x.under).length} tanesi hedefin altında`, aff.some((x) => x.under) ? 'warn' : '')}</div>
    ${df.changed.length ? `<h3>Fiyatı değişenler</h3><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Kod</th><th>Ad</th><th>Birim</th><th class="r">Eski</th><th class="r">Yeni</th><th class="r">Değişim</th></tr></thead><tbody>${df.changed.map((c) => `<tr><td>${esc(c.code)}</td><td>${esc(c.name || '')}</td><td>${esc(c.unit || '')}</td><td class="r">${tl(c.oldPrice)}</td><td class="r">${tl(c.newPrice)}</td><td class="r">${c.pct == null ? '-' : pct(c.pct)}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${df.unitChanged.length ? `<h3>Birimi değişenler (otomatik eşleşmedi)</h3><ul class="pn-pay">${df.unitChanged.map((c) => `<li><span>${esc(c.code)} ${esc(c.name || '')}: ${esc(c.from)} → ${esc(c.to)}</span><b>${tl(c.oldPrice)} → ${tl(c.newPrice)}</b></li>`).join('')}</ul><p class="pn-sm">Metre ile top, adet ile koli gibi değişimlerde dönüşümü sen kontrol et.</p>` : ''}
    ${aff.length ? `<h3>Etkilenen açık teklifler</h3><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Teklif</th><th>Satırlar</th><th class="r">Ek maliyet</th><th class="r">Marj önce</th><th class="r">Marj sonra</th></tr></thead><tbody>${aff.map((a) => `<tr><td>${esc(a.title)} · ${esc(a.option)}</td><td>${esc(a.lines.join(', '))}</td><td class="r">${tl(a.extra)}</td><td class="r">${a.before == null ? '-' : pct(a.before)}</td><td class="r">${a.after == null ? '-' : pct(a.after)} ${a.under ? '<span class="pn-tag warn">Hedefin altında</span>' : ''}</td></tr>`).join('')}</tbody></table></div><p class="pn-sm">Gönderilmiş tekliflerin orijinal fiyatı korunur; müşteriye otomatik değişiklik gitmez. Gerekirse teklifte yeni sürüm aç. Bu tahmini farktır, kazanılmış ya da kaybedilmiş para değildir.</p>` : ''}
    ${canAnswer() && df.changed.length ? '<div class="pn-row"><button class="btn pri" type="button" id="sp-apply">Değişen maliyetleri fiyat listeme yaz</button></div>' : ''}`;
    $('#sp-apply')?.addEventListener('click', async () => { const C = new Map(df.changed.map((c) => [c.code, c.newPrice])); let n2 = 0; for (const i of pl.data.items || []) { const k = String(i.code).trim().toUpperCase(); if (C.has(k)) { i.cost = C.get(k); n2++; } } if (await put(pl)) toast(`${n2} kalemin maliyeti güncellendi.`); });
  });
}

// ---------- Teslimat provası ----------
async function vTeslimat() {
  if (needStore()) return;
  view.innerHTML = headNo('Teslimat provası', 'Büyük ürün odaya kadar ulaşabilecek mi? Ambalaj ölçüsünü gir, müşteriye kısa formu gönder. Calfa kapı, asansör ve merdiveni karşılaştırır; belirsizse fotoğraflı keşif önerir. Tek fotoğraftan "kesin sığar" denmez.', canAnswer() ? '<button class="btn pri" type="button" id="dc-new">Yeni prova</button>' : '') + '<div id="dc"><p class="pn-p">Yükleniyor…</p></div>';
  const [rs, qs] = await Promise.all([recs('delivery_check'), recs('quote')]); const box = $('#dc'); if (!box) return;
  $('#dc-new')?.addEventListener('click', async () => { const r = await put({ kind: 'delivery_check', title: 'Yeni teslimat', status: 'acik', token: tok(), data: { pkg: {} } }); if (r) vTeslimat(); });
  if (!rs.length) { box.innerHTML = empty('Henüz prova yok.', 'Yeni prova oluştur, ambalaj ölçüsünü gir ve bağlantıyı müşteriye gönder.'); return; }
  const LBL = { gecer: ['ok', 'Geçmesi beklenir'], belirsiz: ['warn', 'Belirsiz: keşif öner'], gecmez: ['warn', 'Geçmiyor'] };
  box.innerHTML = rs.map((r) => { const d = r.data || {}; const a = d.answers; const fit = a ? B.deliveryFit(d.pkg, a) : null; return `<section class="pn-card" data-dc="${r.id}"><div class="pn-row" style="justify-content:space-between"><h2>${esc(r.title)}</h2>${fit ? `<span class="pn-tag ${LBL[fit.status][0]}">${LBL[fit.status][1]}</span>` : '<span class="pn-tag">Müşteri cevabı bekleniyor</span>'}</div>
    <div class="pn-form bz-grid"><label>Başlık<input data-k="title" value="${esc(r.title)}" maxlength="120"></label><label>Ambalaj boyu (cm)<input data-p="l" value="${val(d.pkg?.l)}" inputmode="decimal"></label><label>Eni (cm)<input data-p="w" value="${val(d.pkg?.w)}" inputmode="decimal"></label><label>Yüksekliği (cm)<input data-p="h" value="${val(d.pkg?.h)}" inputmode="decimal"></label><label>Bağlı teklif<select data-k="quote"><option value="">-</option>${qs.map((x) => `<option value="${x.id}"${x.id === d.quote_id ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label></div>
    ${fit ? `<ul class="pn-list">${fit.reasons.map((x) => `<li>${['✓', '?', '✕'][x.lvl]} ${esc(x.t)}</li>`).join('')}</ul><p class="pn-sm">Müşteri cevabı: kapı ${esc(a.door_w || '-')} cm, ${esc(a.floor || 0)}. kat, asansör ${esc(a.elevator || '-')}${a.elevator === 'var' ? ` (${esc(a.elev_w || '?')}×${esc(a.elev_d || '?')}×${esc(a.elev_h || '?')})` : ''}, merdiven ${esc(a.stair_w || '-')} cm ${a.turn === 'dar' ? 'dar dönüşlü' : ''}. ${a.note ? 'Not: ' + esc(a.note) : ''}</p>` : ''}
    ${canAnswer() ? `<div class="pn-row" style="flex-wrap:wrap"><button class="btn sm" type="button" data-save>Kaydet</button>${fit && fit.status !== 'gecer' && d.quote_id ? '<label class="pn-sm">Ek taşıma ücreti <input data-extra style="width:90px" inputmode="decimal" placeholder="TL"></label><button class="btn sm" type="button" data-addq>Teklife satır ekle</button>' : ''}${canWrite() ? '<button class="btn sm danger" type="button" data-del>Sil</button>' : ''}</div>` : ''}
    ${linkBox(pubUrl(r.token), 'Teslimattan önce kapı, kat ve asansör ölçülerini bu kısa formdan alabilir miyiz?')}</section>`; }).join('');
  box.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-dc]'); if (!c) return; const r = rs.find((x) => x.id === c.dataset.dc); const d = clone(r.data);
    const read = () => { d.pkg = { l: numIn(c.querySelector('[data-p=l]').value), w: numIn(c.querySelector('[data-p=w]').value), h: numIn(c.querySelector('[data-p=h]').value) }; d.quote_id = c.querySelector('[data-k=quote]').value || null; return c.querySelector('[data-k=title]').value.trim() || 'Teslimat'; };
    if (e.target.matches('[data-save]')) { const t = read(); if (await put({ ...r, title: t, data: d })) { toast('Kaydedildi'); vTeslimat(); } }
    if (e.target.matches('[data-del]')) { if (await del(r.id)) vTeslimat(); }
    if (e.target.matches('[data-addq]')) {
      read(); const fee = numIn(c.querySelector('[data-extra]').value); if (!fee) return toast('Ek taşıma ücretini yaz.', true);
      const { data: qq } = await sb.from('biz_records').select('*').eq('id', d.quote_id).single(); if (!qq) return;
      const qd = clone(qq.data); let v = qd.versions[qd.versions.length - 1]; if (v.sent_at) { v = { ...clone(v), v: v.v + 1, sent_at: null }; qd.versions.push(v); }
      v.options.forEach((o) => o.lines.push({ item: 'Kat taşıma / ek taşıma', code: 'TASIMA', qty: 1, unit: 'iş', price: fee, cost: 0 }));
      if (await put({ ...qq, data: qd })) toast(`Teklifin v${v.v} taslağına eklendi. Müşteriye açmayı unutma.`);
    }
  });
}

Object.assign(VIEWS, { teklif: vTeklif, kacan: vKacan, tedarik: vTedarik, teslimat: vTeslimat });
const reroute = () => { const v = location.hash.slice(1); if (S.user && VIEWS[v] && document.querySelector(`.sb-nav a[data-v="${v}"]`)?.getAttribute('aria-current') !== 'page') P.route(); };
setTimeout(reroute, 0); addEventListener('load', reroute);
window.CALFA_BIZP = { tok, pubUrl, clone, dt, dd, val, recs, put, del, events, qrSvg, linkBox, empty, opts, parseRows, priceList, st };
}
}
