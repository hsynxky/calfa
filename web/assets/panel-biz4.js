// Calfa Bayi, Calfa Davet / Calfa Kirala (takvim), Boş Saat, Bakım Kartı.
{
const P = window.CALFA_PANEL, B = window.CALFA_BIZ, H = window.CALFA_BIZP;
if (P && B && H) {
const { $, esc, view, toast, ago, tl, tl0, pct, numIn, fmtIn, headNo, kpi, canWrite, canAnswer, needStore, VIEWS } = P;
const wrapView = () => { const V = document.createElement('div'); V.append(...view.childNodes); view.append(V); return V; };
const { tok, pubUrl, clone, dt, dd, val, recs, put, del, linkBox, empty, opts, parseRows, st } = H;
const DAY = 864e5;
const isoLocal = (iso) => { if (!iso) return ''; const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const fromLocal = (v) => v ? new Date(v).toISOString() : null;
const wa = (text) => 'https://wa.me/?text=' + encodeURIComponent(text);

// ---------- Calfa Bayi ----------
const OSTAT = { taslak: 'Yeni sipariş', onaylandi: 'Onaylandı', sevk: 'Sevk edildi', kapali: 'Kapandı', red: 'Reddedildi' };
async function vBayi() {
  if (needStore()) return;
  view.innerHTML = headNo('Calfa Bayi', 'Her bayiye kendi fiyatını gösteren bir bağlantı ver. Bayi koli katına göre sipariş verir ya da önceki siparişini güncel fiyat ve stokla tekrarlar; sipariş sana onaya düşer. Ödeme ve sevkiyat Calfa dışında kalır.', canAnswer() ? '<button class="btn pri" type="button" id="by-new">Yeni bayi</button>' : '') + '<div id="by"><p class="pn-p">Yükleniyor…</p></div>';
  const [ds, os] = await Promise.all([recs('dealer'), recs('order')]); const box = $('#by'); if (!box) return;
  const base = ds.find((d) => d.data?.base?.length)?.data.base || [];
  $('#by-new')?.addEventListener('click', async () => { if (await put({ kind: 'dealer', title: 'Yeni bayi', status: 'acik', token: tok(), data: { name: 'Yeni bayi', discount: 0, base, prices: base.map((p) => ({ ...p })), prices_updated_at: new Date().toISOString(), last_order: [] } })) vBayi(); });
  const open = os.filter((o) => o.status === 'taslak');
  const month = os.filter((o) => Date.now() - new Date(o.created_at) < 30 * DAY && !['red', 'taslak'].includes(o.status));
  box.innerHTML = `<div class="pn-kpis">${kpi('Bayi', ds.length)}${kpi('Onay bekleyen sipariş', open.length, open.length ? tl0(open.reduce((a, o) => a + (+o.amount || 0), 0)) : '', open.length ? 'warn' : '')}${kpi('Son 30 gün onaylı', month.length, tl0(month.reduce((a, o) => a + (+o.amount || 0), 0)))}${kpi('Linkten gelen tekrar', os.filter((o) => o.data?.reorder).length)}</div>
  <section class="pn-card"><h2>Siparişler</h2>${os.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Bayi</th><th>Tarih</th><th>Satır</th><th class="r">Tutar</th><th>Durum</th><th></th></tr></thead><tbody>${os.slice(0, 60).map((o) => { const dl = ds.find((d) => d.id === o.parent_id); return `<tr data-or="${o.id}"><td>${esc(dl?.data?.name || dl?.title || '-')}</td><td>${dt(o.created_at)}</td><td>${(o.data?.lines || []).map((l) => `${esc(l.code)} × ${l.qty}`).join(', ')}${o.data?.note ? `<br><span class="pn-sm">${esc(o.data.note)}</span>` : ''}</td><td class="r">${tl(+o.amount || 0)}</td><td><span class="pn-tag${o.status === 'taslak' ? ' warn' : o.status === 'red' ? '' : ' ok'}">${esc(OSTAT[o.status] || o.status)}</span></td><td>${canAnswer() ? `<select data-ost aria-label="Sipariş durumu">${opts(OSTAT, o.status)}</select>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : empty('Henüz sipariş yok.', 'Bayi bağlantısını gönderdiğinde siparişler buraya düşer.')}</section>
  <section class="pn-card"><h2>Bayi fiyat listesi</h2><p class="pn-sm">Her satır: kod; ürün adı; liste fiyatı; koli adedi; stok. Kaydettiğinde her bayinin fiyatı kendi iskontosuyla yeniden hesaplanır ve bayi sayfasında "güncellendi" tarihi değişir.</p>
  <textarea id="by-list" rows="6" class="pn-ta" style="width:100%" placeholder="K-10;Örnek koli bandı;45;12;240">${esc(base.map((p) => [p.code, p.name, val(p.price), p.case_qty || 1, p.stock ?? ''].join(';')).join('\n'))}</textarea>
  ${canAnswer() ? '<div class="pn-row"><button class="btn pri sm" type="button" id="by-apply">Listeyi tüm bayilere uygula</button></div>' : ''}</section>` +
  (ds.length ? ds.map((d) => { const x = d.data || {}; const mine = os.filter((o) => o.parent_id === d.id); const last = mine[0];
    const idle = last ? Math.floor((Date.now() - new Date(last.created_at)) / DAY) : null;
    return `<section class="pn-card" data-dl="${d.id}"><div class="pn-row" style="justify-content:space-between"><h2>${esc(x.name || d.title)}</h2>${idle != null && idle > 30 ? `<span class="pn-tag warn">${idle} gündür sipariş yok</span>` : last ? `<span class="pn-tag ok">Son sipariş ${ago(last.created_at)}</span>` : '<span class="pn-tag">Henüz sipariş yok</span>'}</div>
    <div class="pn-form bz-grid"><label>Bayi adı<input data-k="name" value="${esc(x.name || d.title)}" maxlength="120"></label><label>İskonto (%)<input data-k="disc" value="${val(x.discount)}" inputmode="decimal"></label><label>Yetkili ve telefon (yalnız sen görürsün)<input data-k="contact" value="${esc(x.contact || '')}" maxlength="160"></label><label>Durum<select data-k="st">${opts({ acik: 'Bağlantı açık', kapali: 'Bağlantı kapalı' }, d.status)}</select></label></div>
    <p class="pn-sm">${(x.prices || []).length} ürün · fiyatlar ${dd(x.prices_updated_at)} · ${mine.length} sipariş</p>
    ${canAnswer() ? `<div class="pn-row"><button class="btn sm pri" type="button" data-sv>Kaydet</button>${canWrite() ? '<button class="btn sm danger" type="button" data-rm>Sil</button>' : ''}</div>` : ''}
    ${d.status !== 'kapali' ? linkBox(pubUrl(d.token), 'Güncel bayi fiyatlarınız ve sipariş sayfanız:') : '<p class="pn-sm">Bağlantı kapalı; bayi sayfayı açamaz.</p>'}</section>`; }).join('') : empty('Henüz bayi yok.', 'Önce fiyat listesini yapıştır, sonra "Yeni bayi" ile ekle.'));
  const V = wrapView();
  const priced = (list, disc) => list.map((p) => ({ ...p, price: B.r2((+p.price || 0) * (1 - (numIn(disc) || 0) / 100)) }));
  V.addEventListener('change', async (e) => { const s = e.target.closest('[data-ost]'); if (!s) return; const o = os.find((x) => x.id === s.closest('[data-or]').dataset.or); const nx = { ...o, status: s.value };
    if (await put(nx)) { if (s.value === 'onaylandi') { const d = ds.find((x) => x.id === o.parent_id); if (d) { const pm = new Map((d.data.prices || []).map((p) => [p.code, p])); await put({ ...d, data: { ...d.data, last_order: (o.data.lines || []).map((l) => ({ code: l.code, qty: l.qty, price: pm.get(l.code)?.price ?? null })) } }); } } toast('Sipariş durumu güncellendi'); vBayi(); } });
  V.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.id === 'by-apply') { const list = parseRows($('#by-list').value, ['code', 'name', 'price', 'case_qty', 'stock']).filter((p) => p.code && p.name); if (!list.length) return toast('Listede geçerli satır yok.', true); const now = new Date().toISOString(); let n = 0; for (const d of ds) { if (await put({ ...d, data: { ...d.data, base: list, prices: priced(list, d.data?.discount), prices_updated_at: now } })) n++; } toast(ds.length ? `${n} bayinin fiyatı güncellendi` : 'Liste hazır; şimdi bayi ekle'); if (!ds.length) { await put({ kind: 'dealer', title: 'Yeni bayi', status: 'acik', token: tok(), data: { name: 'Yeni bayi', discount: 0, base: list, prices: list, prices_updated_at: now, last_order: [] } }); } vBayi(); return; }
    const c = t.closest('[data-dl]'); if (!c) return; const d = ds.find((x) => x.id === c.dataset.dl);
    if (t.matches('[data-sv]')) { const name = c.querySelector('[data-k=name]').value.trim() || 'Bayi'; const disc = numIn(c.querySelector('[data-k=disc]').value) || 0; if (disc < 0 || disc >= 100) return toast('İskonto 0 ile 99 arasında olmalı.', true); const x = { ...d.data, name, discount: disc, contact: c.querySelector('[data-k=contact]').value.trim() }; if (disc !== d.data?.discount && x.base?.length) { x.prices = priced(x.base, disc); x.prices_updated_at = new Date().toISOString(); } if (await put({ ...d, title: name, status: c.querySelector('[data-k=st]').value, data: x })) { toast('Kaydedildi'); vBayi(); } }
    if (t.matches('[data-rm]')) { if (await del(d.id)) vBayi(); }
  });
}

// ---------- Takvim: Calfa Davet (salon, paket, opsiyon) + Calfa Kirala (set, parça, tampon) ----------
const RTYPE = { salon: 'Salon ya da mekân', set: 'Kiralık set ya da ekipman', hizmet: 'Hizmet (ekip, araç)' };
const BSTAT = { opsiyon: 'Opsiyon', kesin: 'Kesin', tamam: 'Tamamlandı', iptal: 'İptal', teklif: 'Boş saat teklifi', alindi: 'Boş saatten alındı' };
const live = (b) => ['opsiyon', 'kesin', 'alindi'].includes(b.status);
const asItem = (b) => ({ id: b.id, resource: b.parent_id, status: b.status === 'alindi' ? 'kesin' : b.status, starts_at: b.starts_at, ends_at: b.ends_at });
const compare = (pk, people) => pk.map((p) => { const total = p.per_person ? (+p.price || 0) * people : (+p.price || 0); return { ...p, total, pp: people ? total / people : null }; });
st.tk = st.tk || { res: null, edit: null };

async function vTakvim() {
  if (needStore()) return;
  view.innerHTML = headNo('Takvim ve opsiyonlar', 'Salon, set ya da ekip için tek takvim. Opsiyon süresi dolanı görürsün, hazırlık tamponu dahil çakışmayı kayıttan önce yakalarsın, iki paketi kişi başı fiyatla karşılaştırıp müşteriye gönderirsin. Kiralamada set parçalarını çıkışta ve dönüşte sayarsın.', canAnswer() ? '<button class="btn" type="button" id="tk-res">Kaynak ekle</button><button class="btn pri" type="button" id="tk-new">Yeni kayıt</button>' : '') + '<div id="tk"><p class="pn-p">Yükleniyor…</p></div>';
  const [rs, bs] = await Promise.all([recs('resource'), recs('booking')]); const box = $('#tk'); if (!box) return;
  const now = Date.now(); const R = new Map(rs.map((r) => [r.id, r]));
  const up = bs.filter((b) => live(b) && new Date(b.ends_at || b.starts_at) > now - DAY).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
  const expiring = bs.filter((b) => b.status === 'opsiyon' && b.data?.option_until && new Date(b.data.option_until) - now < 2 * DAY);
  const clash = up.filter((b) => B.conflicts(up.map(asItem), asItem(b), +R.get(b.parent_id)?.data?.buffer_min || 0).length);
  const out = bs.filter((b) => b.data?.checkout && !b.data?.checkin);
  box.innerHTML = `<div class="pn-kpis">${kpi('Yaklaşan', up.length)}${kpi('Opsiyonu 48 saatte biten', expiring.length, '', expiring.length ? 'warn' : '')}${kpi('Çakışan kayıt', clash.length, '', clash.length ? 'warn' : '')}${kpi('Dışarıda olan set', out.length)}</div>
  ${expiring.length ? `<section class="pn-card"><h2>Opsiyon süresi doluyor</h2>${expiring.map((b) => `<p class="pn-p"><a href="#ajanda" data-bk="${b.id}">${esc(b.title)}</a> · ${esc(R.get(b.parent_id)?.title || '')} · ${dt(b.starts_at)} · opsiyon ${dt(b.data.option_until)} <a class="btn sm" target="_blank" rel="noopener" href="${wa(`Merhaba, ${dt(b.starts_at)} tarihli opsiyonunuz ${dt(b.data.option_until)} itibarıyla düşecek. Kesinleştirmek ister misiniz?`)}">Hatırlat</a></p>`).join('')}</section>` : ''}
  <section class="pn-card" id="tk-form"></section>
  <section class="pn-card"><h2>Yaklaşan kayıtlar</h2>${up.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Tarih</th><th>Kaynak</th><th>Müşteri</th><th>Durum</th><th></th></tr></thead><tbody>${up.map((b) => `<tr><td>${dt(b.starts_at)} – ${new Date(b.ends_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</td><td>${esc(R.get(b.parent_id)?.title || '-')}</td><td>${esc(b.title)}${b.data?.people ? ` · ${b.data.people} kişi` : ''}</td><td><span class="pn-tag${b.status === 'opsiyon' ? ' warn' : ' ok'}">${esc(BSTAT[b.status])}</span>${clash.includes(b) ? ' <span class="pn-tag warn">Çakışma</span>' : ''}</td><td><button class="btn sm" type="button" data-bk="${b.id}">Aç</button></td></tr>`).join('')}</tbody></table></div>` : empty('Yaklaşan kayıt yok.')}</section>
  <section class="pn-card"><h2>Kaynaklar</h2>${rs.length ? rs.map((r) => `<p class="pn-p"><b>${esc(r.title)}</b> · ${esc(RTYPE[r.data?.type] || '')} · tampon ${r.data?.buffer_min || 0} dk${r.data?.capacity ? ` · ${r.data.capacity} kişi` : ''}${(r.data?.parts || []).length ? ` · ${r.data.parts.length} parça` : ''}${(r.data?.packages || []).length ? ` · ${r.data.packages.length} paket` : ''} <button class="btn sm" type="button" data-re="${r.id}">Düzenle</button></p>`).join('') : empty('Henüz kaynak yok.', 'Önce salon, set ya da ekibini ekle.')}</section>`;
  const V = wrapView(); const F = $('#tk-form');
  const resForm = (r) => { const d = r?.data || {}; F.innerHTML = `<h2>${r ? 'Kaynağı düzenle' : 'Yeni kaynak'}</h2><div class="pn-form bz-grid"><label>Ad<input id="rf-t" value="${esc(r?.title || '')}" maxlength="80" placeholder="Bahçe salonu"></label><label>Tür<select id="rf-ty">${opts(RTYPE, d.type || 'salon')}</select></label><label>Hazırlık tamponu (dakika)<input id="rf-b" value="${val(d.buffer_min ?? 60)}" inputmode="numeric"></label><label>Kapasite (kişi)<input id="rf-c" value="${val(d.capacity)}" inputmode="numeric"></label>
    <label class="wide">Set parçaları (virgülle; kiralamada çıkış ve dönüşte sayılır)<input id="rf-p" value="${esc((d.parts || []).join(', '))}" placeholder="Masa örtüsü ×20, Mumluk ×12, Arka fon"></label>
    <label class="wide">Paketler (her satır: ad; fiyat; kişi başı ise "kisi"; dahil olanlar)<textarea id="rf-pk" rows="3">${esc((d.packages || []).map((p) => [p.name, val(p.price), p.per_person ? 'kisi' : '', p.includes || ''].join('; ')).join('\n'))}</textarea></label></div>
    <div class="pn-row"><button class="btn pri sm" type="button" id="rf-sv">Kaydet</button>${r && canWrite() ? '<button class="btn sm danger" type="button" id="rf-rm">Sil</button>' : ''}<button class="btn sm" type="button" id="rf-x">Vazgeç</button></div>`;
    $('#rf-x').onclick = () => { F.innerHTML = ''; };
    $('#rf-rm') && ($('#rf-rm').onclick = async () => { if (await del(r.id)) vTakvim(); });
    $('#rf-sv').onclick = async () => { const t = $('#rf-t').value.trim(); if (!t) return toast('Kaynağa ad ver.', true);
      const packages = $('#rf-pk').value.split(/\n/).map((l) => l.split(';').map((s) => s.trim())).filter((c) => c[0]).map((c) => ({ name: c[0], price: numIn(c[1] || ''), per_person: /kisi|kişi/i.test(c[2] || ''), includes: c[3] || '' }));
      if (await put({ ...(r || { kind: 'resource' }), title: t, status: 'acik', data: { type: $('#rf-ty').value, buffer_min: Math.max(0, numIn($('#rf-b').value) || 0), capacity: numIn($('#rf-c').value), parts: $('#rf-p').value.split(',').map((s) => s.trim()).filter(Boolean), packages } })) { toast('Kaynak kaydedildi'); vTakvim(); } }; };
  const bkForm = (b) => { if (!rs.length) { resForm(null); return toast('Önce bir kaynak ekle.', true); } const d = b?.data || {}; const r0 = R.get(b?.parent_id) || rs[0];
    const pk = (r) => r?.data?.packages || [];
    F.innerHTML = `<h2>${b ? esc(b.title) : 'Yeni kayıt'}</h2><div class="pn-form bz-grid"><label>Müşteri (iç kullanım)<input id="bf-t" value="${esc(b?.title || '')}" maxlength="80"></label><label>Kaynak<select id="bf-r">${rs.map((r) => `<option value="${r.id}"${r.id === r0.id ? ' selected' : ''}>${esc(r.title)}</option>`).join('')}</select></label>
      <label>Başlangıç<input type="datetime-local" id="bf-s" value="${isoLocal(b?.starts_at)}"></label><label>Bitiş<input type="datetime-local" id="bf-e" value="${isoLocal(b?.ends_at)}"></label>
      <label>Durum<select id="bf-st">${opts(BSTAT, b?.status || 'opsiyon')}</select></label><label>Opsiyon bitişi<input type="datetime-local" id="bf-o" value="${isoLocal(d.option_until || (b ? '' : new Date(Date.now() + 3 * DAY).toISOString()))}"></label>
      <label>Kişi sayısı<input id="bf-n" value="${val(d.people)}" inputmode="numeric"></label><label>Telefon (iç kullanım)<input id="bf-ph" value="${esc(d.phone || '')}" maxlength="40"></label><label class="wide">Not<input id="bf-no" value="${esc(d.note || '')}" maxlength="400"></label></div>
      <p class="pn-res" id="bf-cl"></p>
      <div id="bf-pk"></div><div id="bf-parts"></div>
      <div class="pn-row" style="flex-wrap:wrap"><button class="btn pri sm" type="button" id="bf-sv">Kaydet</button>${b ? `<button class="btn sm" type="button" id="bf-cx">İptal et</button>${b.status === 'iptal' ? '<a class="btn sm" href="#bossaat" id="bf-bs">Boş saati teklif et</a>' : ''}${new Date(b.ends_at) < Date.now() ? `<label class="bz-inl"><input type="checkbox" id="bf-at" ${d.attended ? 'checked' : ''}> Müşteri geldi / iş yapıldı</label>` : ''}` : ''}${b && canWrite() ? '<button class="btn sm danger" type="button" id="bf-rm">Sil</button>' : ''}<button class="btn sm" type="button" id="bf-x">Kapat</button></div>`;
    const read = () => ({ res: $('#bf-r').value, s: fromLocal($('#bf-s').value), e: fromLocal($('#bf-e').value), st: $('#bf-st').value, n: numIn($('#bf-n').value) });
    const check = () => { const x = read(); const r = R.get(x.res); const el = $('#bf-cl'); if (!x.s || !x.e) { el.textContent = 'Tarih ve saat seç.'; return null; } if (new Date(x.e) <= new Date(x.s)) { el.textContent = 'Bitiş başlangıçtan sonra olmalı.'; return null; }
      const cl = B.conflicts(bs.filter(live).map(asItem), { id: b?.id, resource: x.res, starts_at: x.s, ends_at: x.e }, +r?.data?.buffer_min || 0);
      el.innerHTML = cl.length ? `<span class="pn-tag warn">Çakışma</span> ${cl.map((c) => { const o = bs.find((z) => z.id === c.id); return `${esc(o.title)} (${esc(BSTAT[o.status])}, ${dt(o.starts_at)})`; }).join('; ')} · ${r?.data?.buffer_min || 0} dk hazırlık tamponu dahil.` : `<span class="pn-tag ok">Uygun</span> ${r?.data?.buffer_min || 0} dk hazırlık tamponu dahil kontrol edildi.${r?.data?.capacity && x.n > r.data.capacity ? ` <span class="pn-tag warn">Kapasite ${r.data.capacity}</span>` : ''}`;
      return cl; };
    const pkDraw = () => { const r = R.get($('#bf-r').value); const list = pk(r); const n = numIn($('#bf-n').value) || 0; const el = $('#bf-pk');
      if (list.length < 1) { el.innerHTML = ''; return; } const c = compare(list, n);
      el.innerHTML = `<h3>Paket karşılaştırma${n ? ` · ${n} kişi` : ''}</h3><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th></th><th>Paket</th><th class="r">Toplam</th><th class="r">Kişi başı</th><th>Dahil</th></tr></thead><tbody>${c.map((p, i) => `<tr><td><input type="checkbox" data-pk="${i}" ${(d.compare || [0, 1]).includes(i) ? 'checked' : ''} aria-label="${esc(p.name)}"></td><td>${esc(p.name)}${d.package === p.name ? ' <span class="pn-tag ok">Seçildi</span>' : ''}</td><td class="r">${tl0(p.total)}</td><td class="r">${p.pp != null ? tl(p.pp) : '-'}</td><td>${esc(p.includes)}</td></tr>`).join('')}</tbody></table></div>
      <div class="pn-row"><a class="btn sm" id="bf-wa" target="_blank" rel="noopener">Karşılaştırmayı WhatsApp ile gönder</a><select id="bf-pks" aria-label="Seçilen paket"><option value="">Paket seçilmedi</option>${list.map((p) => `<option${d.package === p.name ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>`;
      const sel = () => [...el.querySelectorAll('[data-pk]:checked')].map((i) => c[+i.dataset.pk]);
      const link = () => { const s = $('#bf-s').value ? dt(fromLocal($('#bf-s').value)) : 'istediğiniz tarih'; $('#bf-wa').href = wa(`${r.title} · ${s}${n ? ` · ${n} kişi` : ''}\n` + sel().map((p) => `${p.name}: ${tl0(p.total)}${p.pp != null ? ` (kişi başı ${tl(p.pp)})` : ''}${p.includes ? `\n  Dahil: ${p.includes}` : ''}`).join('\n') + (d.option_until ? `\nOpsiyon: ${dt(d.option_until)}` : '')); };
      el.addEventListener('change', link); link(); };
    const partsDraw = () => { const r = R.get($('#bf-r').value); const parts = r?.data?.parts || []; const el = $('#bf-parts'); if (!b || !parts.length) { el.innerHTML = ''; return; }
      const co = d.checkout || null, ci = d.checkin || null; const missing = co && ci ? co.items.filter((p) => !ci.items.includes(p)) : [];
      el.innerHTML = `<h3>Set parçaları</h3><div class="pn-row" style="flex-wrap:wrap">${parts.map((p) => `<label class="bz-inl"><input type="checkbox" data-pt="${esc(p)}" ${(ci ? ci.items : co ? co.items : []).includes(p) ? 'checked' : ''}> ${esc(p)}</label>`).join('')}</div>
      <p class="pn-sm">${co ? `Çıkış: ${dt(co.at)} · ${co.items.length}/${parts.length} parça` : 'Çıkış sayımı yapılmadı.'}${ci ? ` · Dönüş: ${dt(ci.at)} · ${ci.items.length} parça` : ''}</p>${missing.length ? `<div class="pn-note"><b>Dönüşte eksik:</b> ${missing.map(esc).join(', ')}</div>` : ''}
      <div class="pn-row">${!co ? '<button class="btn sm" type="button" id="bf-co">Çıkışı kaydet</button>' : !ci ? '<button class="btn sm" type="button" id="bf-ci">Dönüşü kaydet</button>' : ''}</div>`; };
    check(); pkDraw(); partsDraw();
    F.oninput = (e) => { if (['bf-s', 'bf-e', 'bf-r', 'bf-n'].includes(e.target.id)) { check(); if (e.target.id !== 'bf-s' && e.target.id !== 'bf-e') { pkDraw(); partsDraw(); } } };
    F.onclick = async (e) => { const id = e.target.id;
      if (id === 'bf-x') { F.innerHTML = ''; st.tk.edit = null; }
      if (id === 'bf-rm') { if (await del(b.id)) { st.tk.edit = null; vTakvim(); } }
      if (id === 'bf-bs') { st.bs = b.id; }
      if (id === 'bf-co' || id === 'bf-ci') { const items = [...F.querySelectorAll('[data-pt]:checked')].map((i) => i.dataset.pt); const nd = { ...clone(b.data), [id === 'bf-co' ? 'checkout' : 'checkin']: { at: new Date().toISOString(), items } }; if (await put({ ...b, data: nd })) { toast(id === 'bf-co' ? 'Çıkış kaydedildi' : 'Dönüş kaydedildi'); st.tk.edit = b.id; vTakvim(); } }
      if (id === 'bf-cx') { if (await put({ ...b, status: 'iptal' })) { toast('İptal edildi. Boş saati bekleme listesine teklif edebilirsin.'); st.tk.edit = b.id; vTakvim(); } }
      if (id === 'bf-at') { if (await put({ ...b, data: { ...clone(b.data), attended: e.target.checked } })) toast('Kaydedildi'); }
      if (id === 'bf-sv') { const x = read(); const t = $('#bf-t').value.trim(); if (!t) return toast('Müşteri adını yaz.', true); const cl = check(); if (cl == null) return toast('Tarihleri kontrol et.', true);
        if (cl.length && live({ status: x.st }) && !confirm('Bu kayıt başka bir kayıtla çakışıyor. Yine de kaydedilsin mi?')) return;
        const nd = { ...clone(d), people: x.n, phone: $('#bf-ph').value.trim(), note: $('#bf-no').value.trim(), option_until: x.st === 'opsiyon' ? fromLocal($('#bf-o').value) : null, package: $('#bf-pks')?.value || d.package || '', compare: [...F.querySelectorAll('[data-pk]:checked')].map((i) => +i.dataset.pk) };
        const r = await put({ ...(b || { kind: 'booking' }), title: t, parent_id: x.res, status: x.st, starts_at: x.s, ends_at: x.e, data: nd }); if (r) { toast('Kaydedildi'); st.tk.edit = r.id; vTakvim(); } } };
  };
  V.addEventListener('click', (e) => { const t = e.target; if (t.id === 'tk-res') resForm(null); if (t.id === 'tk-new') { st.tk.edit = null; bkForm(null); }
    const re = t.closest('[data-re]'); if (re) resForm(rs.find((r) => r.id === re.dataset.re));
    const bk = t.closest('[data-bk]'); if (bk) { e.preventDefault(); st.tk.edit = bk.dataset.bk; bkForm(bs.find((b) => b.id === bk.dataset.bk)); F.scrollIntoView({ block: 'start' }); } });
  if (st.tk.edit) { const b = bs.find((x) => x.id === st.tk.edit); if (b) bkForm(b); }
}

// ---------- Boş Saat: iptal edilen saati bekleme listesine teklif et, ilk alan alır ----------
async function vBosSaat() {
  if (needStore()) return;
  view.innerHTML = headNo('Boş Saat', 'Bir randevu ya da kiralama iptal olunca boşalan saati bekleme listendekilere tek bağlantıyla teklif et. İlk alan alır; ikinci kişi "az önce alındı" görür. Mesajı WhatsApp\'tan sen gönderirsin; otomatik mesaj atılmaz.', canAnswer() ? '<button class="btn pri" type="button" id="bs-new">Bekleme listesine ekle</button>' : '') + '<div id="bs"><p class="pn-p">Yükleniyor…</p></div>';
  const [ws, bs, rs] = await Promise.all([recs('waitlist'), recs('booking'), recs('resource')]); const box = $('#bs'); if (!box) return;
  const R = new Map(rs.map((r) => [r.id, r]));
  const cancelled = bs.filter((b) => b.status === 'iptal' && new Date(b.starts_at) > Date.now() && !bs.some((o) => o.data?.from_id === b.id));
  const offers = bs.filter((b) => b.data?.from_id);
  const claimed = offers.filter((b) => ['alindi', 'kesin', 'tamam'].includes(b.status) || b.data?.claimed); const came = claimed.filter((b) => b.data?.attended);
  const W = ws.filter((w) => w.status === 'acik');
  box.innerHTML = `<div class="pn-kpis">${kpi('Bekleyen kişi', W.length)}${kpi('Teklif edilen boş saat', offers.length)}${kpi('Alınan', claimed.length, offers.length ? pct(claimed.length / offers.length) : '')}${kpi('Gerçekten gelen', came.length, claimed.length ? pct(came.length / claimed.length) : '')}</div>
  <section class="pn-card" id="bs-form" hidden><h2>Bekleme listesine ekle</h2><div class="pn-form bz-grid"><label>Ad<input id="bw-n" maxlength="80"></label><label>Telefon<input id="bw-p" maxlength="40" inputmode="tel"></label><label>Ne istiyor?<input id="bw-w" maxlength="120" placeholder="Cumartesi öğleden sonra, salon"></label><label>Hangi kaynak<select id="bw-r"><option value="">Fark etmez</option>${rs.map((r) => `<option value="${r.id}">${esc(r.title)}</option>`).join('')}</select></label></div><div class="pn-row"><button class="btn pri sm" type="button" id="bw-sv">Ekle</button></div></section>
  <section class="pn-card"><h2>İptal olan saatler</h2>${cancelled.length ? cancelled.map((b) => { const fit = W.filter((w) => !w.data?.resource || w.data.resource === b.parent_id); return `<div class="pn-p" data-cx="${b.id}"><b>${dt(b.starts_at)}</b> · ${esc(R.get(b.parent_id)?.title || '')} · listede uygun ${fit.length} kişi <button class="btn sm pri" type="button" data-of>Teklif bağlantısı oluştur</button></div>`; }).join('') : empty('İptal olan ileri tarihli kayıt yok.', 'Takvimde bir kaydı iptal ettiğinde burada görünür.')}</section>
  <section class="pn-card"><h2>Teklifler</h2>${offers.length ? offers.map((b) => { const fit = W.filter((w) => !w.data?.resource || w.data.resource === b.parent_id); const text = `${b.data.offer_text}\nİlk alan alır: ${pubUrl(b.token)}`; return `<div class="pn-p" data-ofr="${b.id}"><b>${dt(b.starts_at)}</b> · ${esc(R.get(b.parent_id)?.title || '')} · ${b.status === 'teklif' ? '<span class="pn-tag warn">Bekliyor</span>' : `<span class="pn-tag ok">${esc(b.data?.claimed?.name || BSTAT[b.status])} aldı</span>`}${b.status === 'teklif' ? `<div class="pn-row" style="flex-wrap:wrap">${fit.map((w) => `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${encodeURIComponent((w.data?.phone || '').replace(/\D/g, '').replace(/^0/, '90'))}?text=${encodeURIComponent(text)}">${esc(w.title)}</a>`).join('')}</div>${linkBox(pubUrl(b.token), b.data.offer_text)}` : `${new Date(b.ends_at) < Date.now() ? `<label class="bz-inl"><input type="checkbox" data-att ${b.data?.attended ? 'checked' : ''}> Geldi</label>` : ''}`}</div>`; }).join('') : '<p class="pn-sm">Henüz teklif yok.</p>'}</section>
  <section class="pn-card"><h2>Bekleme listesi</h2>${W.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ad</th><th>İstek</th><th>Eklendi</th><th></th></tr></thead><tbody>${W.map((w) => `<tr data-w="${w.id}"><td>${esc(w.title)}</td><td>${esc(w.data?.want || '')}${w.data?.resource ? ' · ' + esc(R.get(w.data.resource)?.title || '') : ''}</td><td>${ago(w.created_at)}</td><td><button class="btn sm" type="button" data-wx>Listeden çıkar</button></td></tr>`).join('')}</tbody></table></div>` : empty('Bekleme listesi boş.')}</section>`;
  const V = wrapView();
  V.addEventListener('change', async (e) => { const a = e.target.closest('[data-att]'); if (!a) return; const b = offers.find((x) => x.id === a.closest('[data-ofr]').dataset.ofr); if (await put({ ...b, data: { ...clone(b.data), attended: a.checked } })) toast('Kaydedildi'); });
  V.addEventListener('click', async (e) => { const t = e.target;
    if (t.id === 'bs-new') { $('#bs-form').hidden = false; $('#bw-n').focus(); }
    if (t.id === 'bw-sv') { const n = $('#bw-n').value.trim(); if (!n) return toast('Adı yaz.', true); if (await put({ kind: 'waitlist', title: n, status: 'acik', data: { phone: $('#bw-p').value.trim(), want: $('#bw-w').value.trim(), resource: $('#bw-r').value || null } })) { toast('Eklendi'); vBosSaat(); } }
    if (t.matches('[data-wx]')) { const w = ws.find((x) => x.id === t.closest('[data-w]').dataset.w); if (await put({ ...w, status: 'kapali' })) vBosSaat(); }
    if (t.matches('[data-of]')) { const b = bs.find((x) => x.id === t.closest('[data-cx]').dataset.cx); const r = R.get(b.parent_id);
      const text = `${r?.title || 'Boş saat'}: ${dt(b.starts_at)} saati boşaldı.`;
      if (await put({ kind: 'booking', title: 'Boş saat', parent_id: b.parent_id, status: 'teklif', starts_at: b.starts_at, ends_at: b.ends_at, token: tok(), token_expires: b.starts_at, data: { from_id: b.id, offer_text: text } })) { toast('Teklif bağlantısı hazır'); vBosSaat(); } }
  });
  if (st.bs) { const el = V.querySelector(`[data-cx="${st.bs}"]`); el?.scrollIntoView({ block: 'center' }); st.bs = null; }
}

// ---------- Bakım Kartı ----------
const addMonths = (iso, m) => { if (!iso || !m) return null; const d = new Date(iso); d.setMonth(d.getMonth() + +m); return d.toISOString().slice(0, 10); };
async function vBakim() {
  if (needStore()) return;
  view.innerHTML = headNo('Bakım Kartı', 'Kurduğun ürünün yanına karekodlu bir kart bırak. Müşteri okutunca modeli, kurulum tarihini ve sıradaki bakımı görür, tek dokunuşla bakım ya da parça ister. Kartta ad ve adres görünmez. Bakımı yaklaşanları buradan hatırlatırsın.', canAnswer() ? '<button class="btn pri" type="button" id="bk-new">Yeni kart</button>' : '') + '<div id="bk"><p class="pn-p">Yükleniyor…</p></div>';
  const [cs, ls] = await Promise.all([recs('service_card'), recs('lead')]); const box = $('#bk'); if (!box) return;
  const due = (c) => c.data?.next_due ? Math.floor((new Date(c.data.next_due) - Date.now()) / DAY) : null;
  const soon = cs.filter((c) => c.status === 'acik' && due(c) != null && due(c) <= 30).sort((a, b) => due(a) - due(b));
  const reqs = ls.filter((l) => /^Bakım kartı/.test(l.title || '') || l.data?.card);
  box.innerHTML = `<div class="pn-kpis">${kpi('Kart', cs.length)}${kpi('30 gün içinde bakım', soon.length, '', soon.length ? 'warn' : '')}${kpi('Karttan gelen talep', reqs.length)}</div>
  ${soon.length ? `<section class="pn-card"><h2>Bakımı yaklaşanlar</h2>${soon.map((c) => { const n = due(c); const ph = (c.data?.phone || '').replace(/\D/g, '').replace(/^0/, '90'); return `<p class="pn-p"><b>${esc(c.data?.customer || c.title)}</b> · ${esc(c.data?.model || '')} · ${n < 0 ? `<span class="pn-tag warn">${-n} gün geçti</span>` : `${n} gün kaldı`} <a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(`Merhaba, ${c.data?.model || 'ürününüzün'} bakım zamanı ${dd(c.data.next_due)}. Uygun bir gün ayarlayalım mı? Kart: ${pubUrl(c.token)}`)}">Hatırlat</a></p>`; }).join('')}</section>` : ''}
  ${cs.length ? cs.map((c) => { const d = c.data || {}; return `<section class="pn-card" data-c="${c.id}"><div class="pn-row" style="justify-content:space-between"><h2>${esc(d.model || c.title)}</h2>${due(c) != null ? `<span class="pn-tag${due(c) <= 30 ? ' warn' : ' ok'}">Bakım ${dd(d.next_due)}</span>` : ''}</div>
    <div class="pn-form bz-grid"><label>Model ve seri<input data-k="model" value="${esc(d.model || '')}" maxlength="120"></label><label>Kurulum tarihi<input type="date" data-k="inst" value="${esc(d.installed_at || '')}"></label><label>Bakım aralığı (ay)<input data-k="int" value="${val(d.interval_months)}" inputmode="numeric"></label><label>Sıradaki bakım<input type="date" data-k="next" value="${esc(d.next_due || '')}"></label>
    <label>Müşteri (kartta görünmez)<input data-k="cust" value="${esc(d.customer || '')}" maxlength="80"></label><label>Telefon (kartta görünmez)<input data-k="ph" value="${esc(d.phone || '')}" maxlength="40"></label><label class="wide">Değişen parça ve sarf (virgülle)<input data-k="items" value="${esc((d.items || []).join(', '))}" placeholder="Filtre seti, conta"></label></div>
    ${(d.log || []).length ? `<p class="pn-sm">Geçmiş: ${d.log.map((x) => `${dd(x.at)} ${esc(x.note)}`).join(' · ')}</p>` : ''}
    ${canAnswer() ? `<div class="pn-row" style="flex-wrap:wrap"><button class="btn sm pri" type="button" data-sv>Kaydet</button><button class="btn sm" type="button" data-done>Bakım yapıldı</button>${canWrite() ? '<button class="btn sm danger" type="button" data-rm>Sil</button>' : ''}</div>` : ''}
    ${linkBox(pubUrl(c.token), 'Bakım kartınız:')}<p class="pn-sm"><a href="${esc(pubUrl(c.token, '&yaz=1'))}" target="_blank" rel="noopener">Yazdırılabilir etiket</a></p></section>`; }).join('') : empty('Henüz kart yok.', 'Kurulumdan sonra kart oluştur, karekodu ürünün yanına yapıştır.')}`;
  const V = wrapView();
  $('#bk-new')?.addEventListener('click', async () => { const t = new Date().toISOString().slice(0, 10); if (await put({ kind: 'service_card', title: 'Bakım kartı', status: 'acik', token: tok(), data: { model: '', installed_at: t, interval_months: 12, next_due: addMonths(t, 12), items: [], log: [] } })) vBakim(); });
  const read = (el, c) => { const g = (k) => el.querySelector(`[data-k=${k}]`).value.trim(); const inst = g('inst') || null, int = numIn(g('int')); const d = { ...clone(c.data), model: g('model'), installed_at: inst, interval_months: int, customer: g('cust'), phone: g('ph'), items: g('items').split(',').map((s) => s.trim()).filter(Boolean) };
    d.next_due = g('next') && g('next') !== c.data?.next_due ? g('next') : (c.data?.next_due && c.data?.installed_at === inst && c.data?.interval_months === int ? c.data.next_due : addMonths(inst, int)); return { ...c, title: 'Bakım kartı', data: d }; };
  V.addEventListener('click', async (e) => { const el = e.target.closest('[data-c]'); if (!el) return; const c = cs.find((x) => x.id === el.dataset.c); const t = e.target;
    if (t.matches('[data-sv]')) { if (await put(read(el, c))) { toast('Kaydedildi'); vBakim(); } }
    if (t.matches('[data-done]')) { const r = read(el, c); const today = new Date().toISOString().slice(0, 10); r.data.log = [...(r.data.log || []), { at: today, note: r.data.items.join(', ') || 'bakım' }].slice(-20); r.data.next_due = addMonths(today, r.data.interval_months); if (await put(r)) { toast('Bakım işlendi, sıradaki tarih ' + dd(r.data.next_due)); vBakim(); } }
    if (t.matches('[data-rm]')) { if (await del(c.id)) vBakim(); } });
}

Object.assign(VIEWS, { bayi: vBayi, ajanda: vTakvim, bossaat: vBosSaat, bakim: vBakim });
const v = location.hash.slice(1); if (P.S.user && ["bayi", "ajanda", "bossaat", "bakim"].includes(v)) setTimeout(() => P.route(), 0);
}
}
