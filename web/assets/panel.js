// Calfa gerçek panel: Supabase'e bağlanır. Veriler RLS ile korunur; her satıcı yalnızca kendi mağazasını görür.
{
const cfg = window.CALFA_CFG;
const sb = window.supabase.createClient(cfg.url, cfg.key);
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const view = $('#view');
const S = { user: null, stores: [], store: null, tab: 'bekleyen', faqs: [], qs: [] };

const toast = (t, bad) => { const e = $('#pn-toast'); e.textContent = t; e.className = 'pn-toast' + (bad ? ' bad' : ''); e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (e.hidden = true), 4200); };
const ago = (iso) => {
  if (!iso) return '-';
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'az önce'; if (m < 60) return m + ' dk önce';
  const h = Math.round(m / 60); if (h < 24) return h + ' saat önce';
  return Math.round(h / 24) + ' gün önce';
};
const fnErr = async (error, data) => {
  if (data?.error) return data.error;
  try { const b = await error?.context?.json?.(); if (b?.problems) return b.problems.join(' '); if (b?.error) return b.detail ? b.error + ': ' + b.detail : b.error; } catch (_) {}
  return error?.message || 'Bilinmeyen hata';
};

// ---------- açılış ----------
async function boot() {
  const { data } = await sb.auth.getSession();
  if (!data.session) { location.replace('giris.html'); return; }
  S.user = data.session.user;
  try { const { data: al } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (al?.nextLevel === 'aal2' && al.currentLevel !== 'aal2') await mfaGate(); } catch (_) {}
  $('#pn-me').textContent = S.user.email;
  try { await sb.rpc('accept_invites'); } catch (_) {}
  await loadStores();
  $('#pn-wait').remove(); $('#shell').hidden = false;
  route(); badge(); if (S.store) loadQs(true);
  setInterval(() => { loadQs(true); badge(); }, 60000);
}
// İki adımlı giriş: doğrulama uygulamasındaki 6 haneli kod sorulur (kod girilmeden veriler açılmaz, veritabanı da reddeder).
async function mfaGate() {
  const { data } = await sb.auth.mfa.listFactors(); const f = (data?.totp || []).find((x) => x.status === 'verified'); if (!f) return;
  const w = $('#pn-wait');
  w.innerHTML = `<form class="pn-form pn-mfa" id="f-mfa"><h2>İki adımlı giriş</h2><p class="pn-p">Doğrulama uygulamandaki (Google Authenticator, Microsoft Authenticator vb.) 6 haneli kodu gir.</p><label>Kod<input name="c" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button class="btn pri" type="submit">Doğrula</button><button class="btn" type="button" id="mfa-out">Çıkış yap</button><p class="pn-err" id="mfa-e" hidden></p></form>`;
  $('#mfa-out').addEventListener('click', () => sb.auth.signOut());
  await new Promise((ok) => $('#f-mfa').addEventListener('submit', async (e) => {
    e.preventDefault(); const c = e.target.c.value.trim(), b = e.target.querySelector('[type=submit]'); b.disabled = true;
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: f.id, code: c });
    b.disabled = false; if (error) { const m = $('#mfa-e'); m.hidden = false; m.textContent = 'Kod hatalı ya da süresi geçti, yeniden dene.'; return; }
    w.textContent = 'Panel açılıyor…'; ok();
  }));
}
async function mfaCard() {
  if (!S.user) return; const el = Object.assign(document.createElement('section'), { className: 'pn-card', id: 'mfa' }); $('#mfa')?.remove(); view.append(el);
  const { data, error } = await sb.auth.mfa.listFactors(); if (error || !el.isConnected) { el.remove(); return; }
  const on = (data.totp || []).find((x) => x.status === 'verified');
  el.innerHTML = `<h2>İki adımlı giriş ${on ? '<span class="pn-tag ok">Açık</span>' : ''}</h2><p class="pn-p">Şifren ele geçse bile hesabına girilemesin: girişte telefonundaki doğrulama uygulamasının ürettiği kod da sorulur. Bu ayar sadece senin hesabın için; ekibindeki herkes kendi hesabında açar.</p>
  <div class="pn-row">${on ? '<button class="btn" type="button" id="mfa-off">Kapat</button>' : '<button class="btn pri" type="button" id="mfa-on">Aç</button>'}</div><div id="mfa-x"></div>`;
  $('#mfa-off')?.addEventListener('click', async (e) => {
    const b = e.target; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Kapatılsın mı? Tekrar bas'; return; }
    const { error: x } = await sb.auth.mfa.unenroll({ factorId: on.id }); if (x) return toast('Kapatılamadı: ' + x.message, true); toast('İki adımlı giriş kapatıldı.'); mfaCard();
  });
  $('#mfa-on')?.addEventListener('click', async () => {
    for (const u of (data.all || []).filter((x) => x.status !== 'verified')) await sb.auth.mfa.unenroll({ factorId: u.id });
    const { data: en, error: x } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Calfa ' + new Date().toISOString().slice(0, 10) });
    if (x) return toast('Açılamadı: ' + x.message, true);
    $('#mfa-x').innerHTML = `<ol class="pn-list"><li>Telefonuna bir doğrulama uygulaması kur (Google Authenticator, Microsoft Authenticator ya da benzeri, ücretsiz).</li><li>Uygulamada "QR kod tara"yı seç ve bu kodu tara:<br><img alt="İki adımlı giriş QR kodu" width="180" height="180" src="${esc(en.totp.qr_code)}"><br><small class="pn-sm">Tarayamıyorsan bu anahtarı elle gir: <code>${esc(en.totp.secret)}</code></small></li><li>Uygulamanın gösterdiği 6 haneli kodu yaz:</li></ol><form class="pn-row" id="f-mfa2"><input class="pn-num" name="c" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="6 haneli kod"><button class="btn pri" type="submit">Doğrula ve aç</button></form>`;
    $('#f-mfa2').addEventListener('submit', async (e) => {
      e.preventDefault(); const { error: y } = await sb.auth.mfa.challengeAndVerify({ factorId: en.id, code: e.target.c.value.trim() });
      if (y) return toast('Kod hatalı, uygulamadaki güncel kodu yaz.', true); toast('İki adımlı giriş açıldı. Bir sonraki girişte kod sorulacak.'); mfaCard();
    });
  });
}
sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') location.replace('giris.html'); });

async function loadStores() {
  const { data, error } = await sb.from('stores').select('*').order('created_at');
  if (error) { toast('Mağazalar yüklenemedi: ' + error.message, true); return; }
  S.stores = (data || []).filter((x) => x.owner_id === S.user.id);
  // Ekip üyesi olduğun mağazalar (yönetici ya da izleyici)
  const { data: mem } = await sb.rpc('member_stores');
  for (const m of mem || []) if (!S.stores.some((x) => x.id === m.id)) S.stores.push({ ...m, notify: {} });
  let id = null; try { id = localStorage.getItem('calfa-store'); } catch (_) {}
  S.store = S.stores.find((s) => s.id === id) || S.stores[0] || null;
  const sel = $('#pn-store');
  sel.innerHTML = S.stores.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}${s.role ? ' (' + ({ yonetici: 'yönetici', destek: 'müşteri hizmetleri' }[s.role] || 'izleyici') + ')' : ''}</option>`).join('') + '<option value="__new">+ Yeni mağaza</option>';
  if (S.store) sel.value = S.store.id;
  document.body.dataset.role = S.store?.role || 'sahip';
  topline();
}
function topline() {
  const s = S.store;
  refreshOnayBadge();
  document.body.dataset.biz = s?.business || 'pazaryeri';
  $('#pn-top').innerHTML = !s ? 'Başlamak için mağazanı ekle.'
    : s.connected_at ? `<span class="pn-ok"></span><span>${esc(s.name)} Trendyol'a bağlı · son kontrol ${esc(ago(s.last_polled_at))} · mod: ${s.answer_mode === 'oto' ? 'otomatik' : 'onaylı'}${s.role ? ' · yetkin: ' + ({ yonetici: 'yönetici', destek: 'müşteri hizmetleri' }[s.role] || 'izleyici') : ''}</span>`
    : `<span class="pn-no"></span><span>${esc(s.name)} henüz Trendyol'a bağlı değil</span>`;
}
$('#pn-store').addEventListener('change', (e) => {
  if (e.target.value === '__new') { S.store = null; onayBadge(0); location.hash = '#magaza'; render(); return; }
  S.store = S.stores.find((s) => s.id === e.target.value) || null;
  try { localStorage.setItem('calfa-store', S.store?.id || ''); } catch (_) {}
  S.vs = null; document.body.dataset.role = S.store?.role || 'sahip'; topline(); render(); badge();
});
$('#pn-out').addEventListener('click', () => sb.auth.signOut());

// ---------- yönlendirme ----------
const VIEWS = { ozet: vOzet, onay: vOnay, kacak: vKacak, doktor: vDoktor, simule: vSimule, sorular: vSorular, sss: vSss, satislar: vSatis, hakedis: vHakedis, urunler: vUrunler, stok: vStok, rapor: vRapor, fiyat: vFiyat, toplu: vToplu, kar: vKar, kampanya: vKampanya, iade: vIade, kalkan: vKalkan, ilan: vIlan, ihracat: vIhracat, takvim: vTakvim, sor: vSor, kurallar: vKurallar, magaza: vMagaza, puan: vPuan, yorum: vYorum, rakip: vRakip, kelime: vKelime, muhasebe: vMuhasebe, studyo: vStudyo, yeni: vYeni, vitrin: vVitrin, video: vVideo, arastirma: vArastirma, reklam: vReklam, ekip: () => { const r = vEkip(); mfaCard(); return r; }, bildirim: vBildirim, mobil: vMobil };
function route() {
  let v = location.hash.slice(1);
  if (!VIEWS[v]) v = S.store ? (S.store.connected_at ? 'ozet' : 'magaza') : 'magaza';
  for (const a of document.querySelectorAll('.sb-nav a')) { if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  sbSet(false);
  VIEWS[v]();
}
const render = route;
window.addEventListener('hashchange', route);
function sbSet(o) {
  const tg = $('#sb-toggle');
  $('#sb').classList.toggle('open', o); tg.classList.toggle('on', o); tg.setAttribute('aria-expanded', o);
  tg.setAttribute('aria-label', o ? 'Menüyü kapat' : 'Menüyü aç'); document.documentElement.classList.toggle('sb-lock', o);
}
$('#sb-toggle').addEventListener('click', () => sbSet(!$('#sb').classList.contains('open')));
$('#sb-shade').addEventListener('click', () => sbSet(false));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') sbSet(false); });

// ---------- mağaza ----------
const BIZ_TYPES = { pazaryeri: 'Pazaryerinde satış (Trendyol)', hizmet: 'Ölçüye özel iş, hizmet, tadilat', emlak: 'Emlak ofisi', oto: 'Galeri ve oto alım-satım', bayi: 'Toptan ve bayi satışı', etkinlik: 'Davet, düğün ve etkinlik', kiralama: 'Kiralama (set, ekipman)', randevu: 'Randevuyla çalışan işletme', restoran: 'Restoran, kafe ve pastane', otel: 'Otel ve pansiyon', uretim: 'Üretim, toptan ve dağıtım', tur: 'Tur ve seyahat acentesi', zincir: 'Çok şubeli işletme ve franchise', uyelik: 'Spor salonu, stüdyo ve üyelik', hepsi: 'Hepsini göster' };
function vMagaza() {
  const s = S.store, meta = S.user.user_metadata || {};
  if (s?.role) { view.innerHTML = `<h1 class="pn-h">Mağaza ve bağlantı</h1><section class="pn-card"><h2>${esc(s.name)} ${s.connected_at ? '<span class="pn-tag ok">Bağlı</span>' : '<span class="pn-tag">Bağlı değil</span>'}</h2><p class="pn-p">Bu mağazada ${s.role === 'yonetici' ? 'yönetici' : 'izleyici'}sin. Bağlantı ve API bilgilerini yalnızca mağaza sahibi yönetir.</p><p class="pn-p"><a href="#ekip">Yetkilerin</a></p></section><section class="pn-card"><h2>Kendi mağazanı ekle</h2><p class="pn-p">Mağaza seçiminden "+ Yeni mağaza" de.</p></section>`; return; }
  view.innerHTML = `
  <h1 class="pn-h">${s ? 'Mağaza ve bağlantı' : 'Mağazanı ekle'}</h1>
  <section class="pn-card">
    <h2>Mağaza bilgisi</h2>
    <form id="f-store" class="pn-form">
      <label>Mağaza adı<input name="name" required maxlength="120" value="${esc(s?.name ?? meta.magaza ?? '')}"></label>
      <label>İşletme türü<select name="business">${Object.entries(BIZ_TYPES).map(([k, v]) => `<option value="${k}"${(s?.business || 'pazaryeri') === k ? ' selected' : ''}>${v}</option>`).join('')}</select><small>Menüde yalnızca işine yarayan araçlar görünür. Hepsini görmek için "Hepsini göster"i seç; arama çubuğu her aracı her zaman bulur.</small></label>
      <label>Trendyol satıcı numarası (Satıcı ID)<input name="seller_id" inputmode="numeric" pattern="[0-9]{3,20}" ${['pazaryeri', 'hepsi'].includes(s?.business || 'pazaryeri') ? 'required' : ''} value="${esc(s?.seller_id ?? '')}"><small>Trendyol satıcı panelinde Hesap Bilgilerim, Entegrasyon Bilgileri sayfasında API bilgilerinin yanında yazar.</small></label>
      <button class="btn pri" type="submit">${s ? 'Kaydet' : 'Mağazayı ekle'}</button>
    </form>
  </section>
  ${s ? `
  <section class="pn-card">
    <h2>Trendyol API bağlantısı ${s.connected_at ? '<span class="pn-tag ok">Bağlı</span>' : '<span class="pn-tag">Bağlı değil</span>'}</h2>
    <p class="pn-p">API bilgilerini Trendyol satıcı panelinde <b>Hesap Bilgilerim</b> menüsündeki <b>Entegrasyon Bilgileri</b> sayfasında bulursun. Bilgiler şifreli kasada saklanır, kaydettikten sonra kimse geri okuyamaz; Calfa ekibi de göremez.</p>
    <form id="f-cred" class="pn-form" autocomplete="off">
      <label>API Key<input name="k" type="password" autocomplete="off" required minlength="6" spellcheck="false"></label>
      <label>API Secret<input name="s" type="password" autocomplete="off" required minlength="6" spellcheck="false"></label>
      <div class="pn-row"><button class="btn pri" type="submit">${s.connected_at ? 'Yeni bilgiyle güncelle ve dene' : 'Kaydet ve bağlantıyı dene'}</button>
      ${s.connected_at ? '<button class="btn" type="button" id="b-retest">Bağlantıyı tekrar dene</button><button class="btn danger" type="button" id="b-disc">Bağlantıyı kes</button>' : ''}</div>
    </form>
  </section>
  <section class="pn-card">
    <h2>Cevap modu</h2>
    <div class="pn-modes">
      <label class="pn-mode"><input type="radio" name="mode" value="onay" ${s.answer_mode !== 'oto' ? 'checked' : ''}><b>Onaylı</b><span>Her taslağı sen görürsün, sen onaylayınca gönderilir. Başlangıç için önerilen.</span></label>
      <label class="pn-mode"><input type="radio" name="mode" value="oto" ${s.answer_mode === 'oto' ? 'checked' : ''}><b>Otomatik</b><span>Yalnızca bilgisi ilanda ya da onaylı SSS'de açıkça yazan, kurallardan geçen taslaklar kendiliğinden gönderilir. Gerisi yine sana düşer.</span></label>
    </div>
  </section>` : ''}`;

  $('#f-store').business.addEventListener('change', (e) => { e.target.form.seller_id.required = ['pazaryeri', 'hepsi'].includes(e.target.value); });
  $('#f-store').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    const row = { name: f.name.value.trim(), seller_id: f.seller_id.value.trim() || null, business: f.business.value };
    const q = s ? sb.from('stores').update(row).eq('id', s.id).select().single()
                : sb.from('stores').insert({ ...row, owner_id: S.user.id, marketplace: 'trendyol' }).select().single();
    const { data, error } = await q;
    if (error) return toast('Kaydedilemedi: ' + error.message, true);
    try { localStorage.setItem('calfa-store', data.id); } catch (_) {}
    toast(s ? 'Mağaza bilgisi kaydedildi.' : 'Mağaza eklendi. Şimdi Trendyol API bilgilerini gir.');
    await loadStores(); vMagaza();
  });
  if (!s) return;
  $('#f-cred').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, b = f.querySelector('[type=submit]');
    b.disabled = true; b.textContent = 'Deneniyor…';
    const { error } = await sb.rpc('set_store_credentials', { p_store: s.id, p_api_key: f.k.value.trim(), p_api_secret: f.s.value.trim() });
    f.reset();
    if (error) { b.disabled = false; vMagaza(); return toast('Kaydedilemedi: ' + error.message, true); }
    await test();
  });
  const test = async () => {
    const { data, error } = await sb.functions.invoke('connect-store', { body: { store_id: s.id } });
    if (error || !data?.ok) toast(await fnErr(error, data), true);
    else toast(`Bağlantı çalışıyor. Şu an cevap bekleyen ${data.waiting} soru var; ilk taslaklar birkaç dakika içinde gelir.`);
    await loadStores(); vMagaza();
  };
  $('#b-retest')?.addEventListener('click', test);
  $('#b-disc')?.addEventListener('click', async (e) => {
    if (e.target.dataset.sure !== '1') { e.target.dataset.sure = '1'; e.target.textContent = 'Emin misin? Tekrar bas'; return; }
    const { error } = await sb.rpc('delete_store_credentials', { p_store: s.id });
    if (error) return toast('Kesilemedi: ' + error.message, true);
    toast('Bağlantı kesildi, API bilgileri silindi.'); await loadStores(); vMagaza();
  });
  for (const r of view.querySelectorAll('input[name=mode]')) r.addEventListener('change', async () => {
    const { error } = await sb.from('stores').update({ answer_mode: r.value }).eq('id', s.id);
    if (error) return toast('Değiştirilemedi: ' + error.message, true);
    toast(r.value === 'oto' ? 'Otomatik mod açık. Emin olunmayan sorular yine sana düşer.' : 'Onaylı mod açık. Her cevabı sen onaylayacaksın.');
    await loadStores();
  });
}

// ---------- sorular ----------
const TABS = { bekleyen: ['drafted', 'needs_review', 'failed', 'new'], gonderilen: ['sent', 'approved'], hepsi: null };
async function loadQs(quiet) {
  if (!S.store) return;
  let q = sb.from('questions').select('id, ext_id, product_name, text, asked_at, status, drafts(id, body, confidence, flags, sources, model, sent_at, final_body, error, created_at)').eq('store_id', S.store.id).order('asked_at', { ascending: false }).limit(100);
  if (TABS[S.tab]) q = q.in('status', TABS[S.tab]);
  const { data, error } = await q;
  if (error) { if (!quiet) toast('Sorular yüklenemedi: ' + error.message, true); return; }
  S.qs = data || [];
  const { count } = await sb.from('questions').select('id', { count: 'exact', head: true }).eq('store_id', S.store.id).in('status', TABS.bekleyen);
  const c = $('#pn-cnt'); c.hidden = !count; c.textContent = count || '';
  if (S.qSeen != null && S.qStore === S.store.id && count > S.qSeen) notifyMe('questions', `${count - S.qSeen} yeni müşteri sorusu cevap bekliyor.`);
  S.qSeen = count || 0; S.qStore = S.store.id;
  if (location.hash === '#sorular') drawQs();
}
function vSorular() {
  if (!S.store) return vMagaza();
  view.innerHTML = `<div class="pn-head"><h1 class="pn-h">Müşteri soruları</h1><button class="btn" id="b-ref" type="button">Yenile</button></div>
  <div class="pn-tabs" role="tablist">${[['bekleyen', 'Onay bekleyen'], ['gonderilen', 'Gönderilen'], ['hepsi', 'Hepsi']].map(([k, t]) => `<button role="tab" type="button" data-t="${k}" aria-selected="${S.tab === k}">${t}</button>`).join('')}</div>
  <div id="qs"><p class="pn-p">Yükleniyor…</p></div>`;
  $('#b-ref').addEventListener('click', () => loadQs());
  for (const b of view.querySelectorAll('[data-t]')) b.addEventListener('click', () => { S.tab = b.dataset.t; vSorular(); });
  q('reply_templates', 'id, title, body', (x) => x.order('title'), 200).then((t) => { S.tpls = t; loadQs(); });
}
const CONF = { high: 'Kaynakta açıkça yazıyor', medium: 'Çıkarım içeriyor, kontrol et', low: 'Emin değil' };
function drawQs() {
  const box = $('#qs'); if (!box) return;
  if (!S.qs.length) {
    box.innerHTML = `<div class="pn-empty"><b>${S.tab === 'bekleyen' ? 'Bekleyen soru yok.' : 'Burada henüz soru yok.'}</b><span>${S.store.connected_at ? 'Sorular 5 dakikada bir kontrol ediliyor.' : 'Önce <a href="#magaza">Trendyol bağlantısını</a> kur.'}</span></div>`;
    return;
  }
  box.innerHTML = S.qs.map((q) => {
    const d = (q.drafts || []).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    const sent = q.status === 'sent';
    const flags = (d?.flags || []).map((f) => `<li>${esc(f)}</li>`).join('');
    const text = sent ? (d?.final_body || d?.body) : (d?.body || '');
    return `<article class="pn-q" data-q="${esc(q.id)}" data-d="${esc(d?.id || '')}">
      <header><span class="pn-prod">${esc(q.product_name || 'Ürün bilgisi yok')}</span><time>${esc(ago(q.asked_at))}</time></header>
      <p class="pn-ask">${esc(q.text)}</p>
      ${sent ? `<div class="pn-sent"><span class="pn-tag ok">Gönderildi</span><p>${esc(text)}</p></div>` : `
      ${d ? `<p class="pn-conf c-${esc(d.confidence)}">${esc(CONF[d.confidence] || '')}${d.sources?.length ? ' · kaynak: ' + esc(d.sources.join(', ')) : ''}</p>` : '<p class="pn-conf c-low">Taslak hazırlanamadı, cevabı sen yaz.</p>'}
      ${flags ? `<ul class="pn-flags">${flags}</ul>` : ''}
      ${d?.error ? `<p class="pn-err">Son gönderim hatası: ${esc(d.error)}</p>` : ''}
      ${S.tpls?.length && canAnswer() ? `<label class="pn-inl">Hazır cevap<select data-tpl><option value="">Seç</option>${S.tpls.map((t, i) => `<option value="${i}">${esc(t.title)}</option>`).join('')}</select></label>` : ''}
      <label class="pn-ans"><span class="sr">Cevap</span><textarea rows="4" maxlength="2000" placeholder="Cevabını yaz (en az 10 karakter)">${esc(text)}</textarea></label>
      ${canAnswer() ? '<div class="pn-row"><button class="btn pri" type="button" data-send>Onayla ve gönder</button><span class="pn-len"></span></div>' : '<p class="pn-sm">İzleyici yetkinle cevap gönderemezsin.</p>'}`}
    </article>`;
  }).join('');
  for (const a of box.querySelectorAll('.pn-q')) {
    const ta = a.querySelector('textarea'); if (!ta) continue;
    const len = a.querySelector('.pn-len'); if (!len) continue;
    const upd = () => { const n = ta.value.trim().length; len.textContent = n + ' / 2000'; len.classList.toggle('bad', n < 10); };
    ta.addEventListener('input', upd); upd();
    a.querySelector('[data-tpl]')?.addEventListener('change', (e) => { const t = S.tpls[+e.target.value]; if (!t) return; const pn = a.querySelector('.pn-prod').textContent; ta.value = t.body.replaceAll('{urun}', pn === 'Ürün bilgisi yok' ? 'ürün' : pn); upd(); ta.focus(); e.target.value = ''; });
    a.querySelector('[data-send]').addEventListener('click', async (e) => {
      const b = e.target, text = ta.value.trim();
      if (text.length < 10) return toast('Cevap en az 10 karakter olmalı.', true);
      b.disabled = true; b.textContent = 'Gönderiliyor…';
      const body = a.dataset.d ? { draft_id: a.dataset.d, text } : { question_id: a.dataset.q, text };
      const { data, error } = await sb.functions.invoke('answer-question', { body });
      if (error || !data?.ok) { b.disabled = false; b.textContent = 'Onayla ve gönder'; return toast(await fnErr(error, data), true); }
      toast('Cevap Trendyol\'a gönderildi.');
      a.classList.add('pn-gone'); setTimeout(() => loadQs(true), 350);
    });
  }
}

// ---------- Hazır cevap şablonları (Sorular'da tek seçimle cevaba eklenir)
async function tplBox(el) {
  const ts = await q('reply_templates', 'id, title, body', (x) => x.order('title'), 200); if (!el.isConnected) return;
  el.innerHTML = `<section class="pn-card"><h2>Hazır cevap şablonları</h2><p class="pn-p">Sık yazdığın cevapları kaydet; Sorular ekranında tek seçimle cevap kutusuna gelir. <code>{urun}</code> yazarsan ürün adıyla değişir.</p>
  ${canAnswer() ? `<form class="pn-form" id="f-tpl"><label>Başlık<input name="title" required minlength="2" maxlength="60" placeholder="Örnek: Kargo süresi"></label><label>Cevap<textarea name="body" required minlength="10" maxlength="2000" rows="3" placeholder="Örnek: Merhaba, {urun} siparişiniz 1-2 iş günü içinde kargoya verilir. İyi günlerde kullanın."></textarea></label><button class="btn pri" type="submit">Şablonu kaydet</button></form>` : ''}
  ${ts.length ? `<ul class="pn-list">${ts.map((t) => `<li><b>${esc(t.title)}</b>: ${esc(t.body)} ${canAnswer() ? `<button class="btn sm" type="button" data-tdel="${t.id}">Sil</button>` : ''}</li>`).join('')}</ul>` : '<p class="pn-sm">Henüz şablon yok.</p>'}</section>`;
  $('#f-tpl')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    const { error } = await sb.from('reply_templates').insert({ store_id: S.store.id, title: f.title.value.trim(), body: f.body.value.trim() });
    if (error) return toast('Kaydedilemedi: ' + error.message, true); toast('Şablon kaydedildi.'); tplBox(el);
  });
  el.addEventListener('click', async (e) => { const b = e.target.closest('[data-tdel]'); if (!b) return; const { error } = await sb.from('reply_templates').delete().eq('id', b.dataset.tdel); if (error) return toast(error.message, true); tplBox(el); }, { once: true });
}

// ---------- SSS ----------
async function vSss() {
  if (!S.store) return vMagaza();
  view.innerHTML = `<h1 class="pn-h">Onaylı SSS</h1>
  <p class="pn-p">Taslaklar yalnızca ürün ilanına ve buradaki onaylı bilgilere dayanır. Kargo süresi, iade, garanti, beden gibi sık sorulan bilgileri bir kez yaz; her cevapta doğru bilgi kullanılsın.</p>
  <section class="pn-card"><h2>Yeni bilgi ekle</h2>
    <form id="f-faq" class="pn-form">
      <label>Konu<input name="topic" required maxlength="80" placeholder="Örnek: Kargo süresi"></label>
      <label>Bilgi<textarea name="body" required minlength="3" maxlength="1000" rows="3" placeholder="Örnek: Siparişler 1-2 iş günü içinde kargoya verilir."></textarea></label>
      <button class="btn pri" type="submit">Ekle</button>
    </form></section>
  <div id="faqs"><p class="pn-p">Yükleniyor…</p></div><div id="tpl"></div>`;
  tplBox($('#tpl'));
  $('#f-faq').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    const { error } = await sb.from('faqs').insert({ store_id: S.store.id, topic: f.topic.value.trim(), body: f.body.value.trim(), approved: true, approved_at: new Date().toISOString(), source: 'satici' });
    if (error) return toast('Eklenemedi: ' + error.message, true);
    f.reset(); toast('Bilgi eklendi.'); drawFaqs();
  });
  drawFaqs();
}
async function drawFaqs() {
  const { data, error } = await sb.from('faqs').select('*').eq('store_id', S.store.id).order('created_at', { ascending: false });
  const box = $('#faqs'); if (!box) return;
  if (error) { box.innerHTML = `<p class="pn-err">${esc(error.message)}</p>`; return; }
  if (!data.length) { box.innerHTML = '<div class="pn-empty"><b>Henüz bilgi yok.</b><span>İlk olarak kargo süresi ve iade koşullarını eklemeni öneririz.</span></div>'; return; }
  box.innerHTML = data.map((x) => `<article class="pn-faq" data-id="${esc(x.id)}"><div><b>${esc(x.topic)}</b><p>${esc(x.body)}</p></div>
    <div class="pn-row"><label class="pn-sw"><input type="checkbox" ${x.approved ? 'checked' : ''}> Kullanılsın</label><button class="btn danger" type="button" data-del>Sil</button></div></article>`).join('');
  for (const a of box.querySelectorAll('.pn-faq')) {
    a.querySelector('input').addEventListener('change', async (e) => {
      const { error } = await sb.from('faqs').update({ approved: e.target.checked, approved_at: e.target.checked ? new Date().toISOString() : null }).eq('id', a.dataset.id);
      if (error) toast(error.message, true);
    });
    a.querySelector('[data-del]').addEventListener('click', async (e) => {
      if (e.target.dataset.sure !== '1') { e.target.dataset.sure = '1'; e.target.textContent = 'Emin misin?'; return; }
      const { error } = await sb.from('faqs').delete().eq('id', a.dataset.id);
      if (error) return toast(error.message, true);
      drawFaqs();
    });
  }
}

// ---------- ürünler, kâr, kampanya, ilan yazarı, Calfa'ya sor ----------
// Kâr formülü supabase/functions/_shared/tools.ts ile aynı (testli). Tutarlar KDV dahil.
const profit = (i) => {
  const g = i.cargo || 0, o = i.other || 0, v = i.vat, kom = i.price * i.commission / 100;
  const vatDue = i.price * v / (100 + v) - (i.cost * v / (100 + v) + (kom + g + o) * 20 / 120);
  const net = i.price - i.cost - kom - g - o - vatDue;
  return { kom, vatDue, net, margin: i.price ? net / i.price : 0, breakeven: priceFor(0, i) };
};
const priceFor = (m, i) => { const a = 1 - i.vat / (100 + i.vat) - i.commission / 100 * 5 / 6 - m; return a > 0 ? (i.cost * 100 / (100 + i.vat) + ((i.cargo || 0) + (i.other || 0)) * 5 / 6) / a : null; };
const tl = (n) => n == null || !isFinite(n) ? '-' : n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
const pct = (n) => (n < 0 ? '-%' : '%') + Math.abs(n * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const numIn = (v) => { const n = parseFloat(String(v).replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : null; };
const fmtIn = (n) => n == null ? '' : String(n).replace('.', ',');
const vName = (v) => v.title + (v.attrs?.length ? ' · ' + v.attrs.map((a) => a[1]).join(', ') : '');
const vProfit = (v) => v.cost == null || v.sale_price == null || v.commission == null ? null
  : profit({ price: +v.sale_price, cost: +v.cost, commission: +v.commission, vat: +(v.vat_rate ?? 20), cargo: +(v.cargo_cost ?? 0), other: +(v.other_cost ?? 0) });

async function loadVariants(force) {
  const store = S.store;
  if (!store) return [];
  if (!force && S.vs && S.vsStore === store.id) return S.vs;
  const { data, error } = await sb.from('variants').select('*').eq('store_id', store.id).order('title').limit(2000);
  if (error) { toast('Ürünler yüklenemedi: ' + error.message, true); return []; }
  const variants = data || [];
  if (S.store === store) { S.vs = variants; S.vsStore = store.id; }
  return variants;
}
const needStore = () => { if (!S.store) { vMagaza(); return true; } return false; };
const noConn = () => `<div class="pn-empty"><b>Önce Trendyol bağlantısını kur.</b><span><a href="#magaza">Mağaza ve bağlantı</a> sayfasından API bilgilerini gir.</span></div>`;
async function syncNow(btn) {
  btn.disabled = true; const t = btn.textContent; btn.textContent = 'Güncelleniyor…';
  const { data, error } = await sb.functions.invoke('sync-products', { body: { store_id: S.store.id } });
  btn.disabled = false; btn.textContent = t;
  if (error || !data?.ok) return toast(await fnErr(error, data), true);
  toast(`${data.variants} ürün (barkod) güncellendi.`); await loadStores(); await loadVariants(true); route();
}

// Ürünler ve birim kâr
async function vUrunler() {
  if (needStore()) return;
  view.innerHTML = `<div class="pn-head"><h1 class="pn-h">Ürünler ve kâr</h1>${S.store.connected_at ? '<button class="btn" id="b-sync" type="button">Trendyol\'dan güncelle</button>' : ''}</div>
  <p class="pn-p">Fiyat, stok ve komisyon Trendyol'dan gelir. Alış maliyetini ve kargo ücretini sen gir (KDV dahil); birim kâr KDV farkı düşülerek hesaplanır. ${S.store.products_synced_at ? 'Son güncelleme ' + esc(ago(S.store.products_synced_at)) + '.' : ''}</p>
  <div id="vs"><p class="pn-p">Yükleniyor…</p></div>`;
  $('#b-sync')?.addEventListener('click', (e) => syncNow(e.target));
  if (!S.store.connected_at) { $('#vs').innerHTML = noConn(); return; }
  const vs = await loadVariants();
  const box = $('#vs'); if (!box) return;
  if (!vs.length) { box.innerHTML = `<div class="pn-empty"><b>Henüz ürün yok.</b><span>"Trendyol'dan güncelle" ile onaylı ürünlerini çek.</span></div>`; return; }
  const filled = vs.filter((v) => v.cost != null).length;
  box.innerHTML = `<div class="pn-row pn-tools"><label class="pn-search"><span class="sr">Ürün ara</span><input id="v-q" type="search" placeholder="Ürün adı ya da barkod ara"></label><span class="pn-sm">${vs.length} ürün · ${filled} ürünün maliyeti girildi</span></div>
  <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Fiyat</th><th class="r">Stok</th><th class="r">Komisyon</th><th class="r">Maliyet</th><th class="r">Kargo</th><th class="r">Birim kâr</th></tr></thead><tbody id="v-rows"></tbody></table></div>`;
  const rows = () => {
    const q = ($('#v-q').value || '').toLocaleLowerCase('tr-TR');
    $('#v-rows').innerHTML = vs.filter((v) => !q || vName(v).toLocaleLowerCase('tr-TR').includes(q) || v.barcode.includes(q)).slice(0, 400).map((v) => {
      const p = vProfit(v);
      return `<tr data-b="${esc(v.barcode)}"><td><div class="pn-pc">${v.image ? `<img src="${esc(v.image)}" alt="" loading="lazy" width="40" height="40">` : '<span class="pn-ph"></span>'}<div><b>${esc(vName(v))}</b><small>${esc(v.barcode)}${v.on_sale === false ? ' · satışta değil' : ''}</small></div></div></td>
      <td class="r">${tl(v.sale_price)}</td><td class="r${v.stock === 0 ? ' bad' : ''}">${v.stock ?? '-'}</td><td class="r">${v.commission != null ? '%' + fmtIn(v.commission) : '-'}</td>
      <td class="r"><input class="pn-num" inputmode="decimal" data-f="cost" value="${fmtIn(v.cost)}" aria-label="${esc(vName(v))} maliyet" placeholder="0,00"></td>
      <td class="r"><input class="pn-num" inputmode="decimal" data-f="cargo_cost" value="${fmtIn(v.cargo_cost)}" aria-label="${esc(vName(v))} kargo" placeholder="0,00"></td>
      <td class="r pn-pr">${p ? `<b class="${p.net < 0 ? 'neg' : ''}">${tl(p.net)}</b><small>${pct(p.margin)}</small>` : '<small class="pn-sm">Maliyet gir</small>'}</td></tr>`;
    }).join('');
  };
  rows();
  $('#v-q').addEventListener('input', rows);
  $('#v-rows').addEventListener('change', async (e) => {
    const inp = e.target.closest('.pn-num'); if (!inp) return;
    const tr = inp.closest('tr'), v = vs.find((x) => x.barcode === tr.dataset.b), val = inp.value.trim() === '' ? null : numIn(inp.value);
    if (inp.value.trim() !== '' && (val == null || val < 0)) { inp.classList.add('bad'); return toast('Geçerli bir tutar gir.', true); }
    inp.classList.remove('bad');
    const { error } = await sb.from('variants').update({ [inp.dataset.f]: val }).eq('store_id', S.store.id).eq('barcode', v.barcode);
    if (error) return toast('Kaydedilemedi: ' + error.message, true);
    v[inp.dataset.f] = val;
    const p = vProfit(v); tr.querySelector('.pn-pr').innerHTML = p ? `<b class="${p.net < 0 ? 'neg' : ''}">${tl(p.net)}</b><small>${pct(p.margin)}</small>` : '<small class="pn-sm">Maliyet gir</small>';
    inp.classList.add('saved'); setTimeout(() => inp.classList.remove('saved'), 900);
  });
}

// Kâr hesabı ve kampanya hesaplayıcı: aynı form, farklı çıktı.
function calcForm(id, extra) {
  return `<form class="pn-form pn-calc" id="${id}" novalidate>
    <label>Ürün (isteğe bağlı)<select name="v"><option value="">Elle gir</option></select><small>Seçersen fiyat, komisyon, KDV ve girdiğin maliyet dolar.</small></label>
    <div class="pn-grid">
      <label>Satış fiyatı (KDV dahil)<input name="price" inputmode="decimal" required></label>
      <label>Alış maliyeti (KDV dahil)<input name="cost" inputmode="decimal" required></label>
      <label>Komisyon oranı (%)<input name="commission" inputmode="decimal" required></label>
      <label>KDV oranı<select name="vat"><option value="20">%20</option><option value="10">%10</option><option value="1">%1</option><option value="0">%0</option></select></label>
      <label>Kargo (KDV dahil)<input name="cargo" inputmode="decimal" value="0"></label>
      <label>Diğer gider (KDV dahil)<input name="other" inputmode="decimal" value="0"><small>Hizmet bedeli, paketleme vb. <button class="lnk" type="button" data-fee>+ Trendyol hizmet bedeli</button></small></label>
      ${extra}
    </div></form>`;
}
async function fillVariantSelect(form) {
  const vs = await loadVariants(); const sel = form.v;
  sel.insertAdjacentHTML('beforeend', vs.slice(0, 1000).map((v) => `<option value="${esc(v.barcode)}">${esc(vName(v))}</option>`).join(''));
  sel.addEventListener('change', () => {
    const v = vs.find((x) => x.barcode === sel.value); if (!v) return;
    form.price.value = fmtIn(v.sale_price); form.commission.value = fmtIn(v.commission); form.cost.value = fmtIn(v.cost);
    form.cargo.value = fmtIn(v.cargo_cost ?? 0); form.other.value = fmtIn(v.other_cost ?? 0);
    const r = String(Math.round(v.vat_rate ?? 20)); form.vat.value = [...form.vat.options].some((o) => o.value === r) ? r : '20';
    form.dispatchEvent(new Event('input'));
  });
}
// Trendyol platform hizmet bedeli (gönderi başına, 2026: 10,99 TL + KDV). Satıcı panelinde güncel tutarı kontrol et.
const TY_FEE = 13.19;
document.addEventListener('click', (e) => { const b = e.target.closest('[data-fee]'); if (!b) return; const f = b.closest('form'); f.other.value = fmtIn(Math.round(((numIn(f.other.value) || 0) + TY_FEE) * 100) / 100); f.dispatchEvent(new Event('input')); });
const readCalc = (f) => {
  const g = (n) => numIn(f[n].value);
  const i = { price: g('price'), cost: g('cost'), commission: g('commission'), vat: +f.vat.value, cargo: g('cargo') ?? 0, other: g('other') ?? 0 };
  const bad = ['price', 'cost', 'commission'].filter((k) => i[k] == null || i[k] < 0) .concat(i.commission > 100 ? ['commission'] : []);
  for (const el of f.querySelectorAll('input')) el.classList.toggle('bad', bad.includes(el.name) && el.value.trim() !== '');
  return bad.length ? null : i;
};
function vKar() {
  if (needStore()) return;
  view.innerHTML = `<h1 class="pn-h">Kâr hesabı</h1><p class="pn-p">Bir satıştan cebine ne kaldığını görürsün. Komisyon KDV dahil fiyattan alınır; komisyon, kargo ve diğer giderlerin %20 KDV'si indirilir.</p>
  <section class="pn-card">${calcForm('f-kar', '<label>Hedef marj (%)<input name="target" inputmode="decimal" value="15"></label>')}</section>
  <section class="pn-card pn-out" id="o-kar" aria-live="polite"><p class="pn-p">Fiyat, maliyet ve komisyonu gir.</p></section>`;
  const f = $('#f-kar');
  const out = () => {
    const i = readCalc(f), o = $('#o-kar'); if (!i) { o.innerHTML = '<p class="pn-p">Fiyat, maliyet ve komisyonu gir.</p>'; return; }
    const r = profit(i), t = numIn(f.target.value), tp = t != null ? priceFor(t / 100, i) : null;
    o.innerHTML = `<div class="pn-big ${r.net < 0 ? 'neg' : ''}"><small>Birim net kâr</small><b>${tl(r.net)}</b><span>Marj ${pct(r.margin)}</span></div>
    <dl class="pn-kv"><dt>Satış fiyatı</dt><dd>${tl(i.price)}</dd><dt>Alış maliyeti</dt><dd>-${tl(i.cost)}</dd><dt>Komisyon (%${fmtIn(i.commission)})</dt><dd>-${tl(r.kom)}</dd>
    <dt>Kargo</dt><dd>${i.cargo ? '-' : ''}${tl(i.cargo)}</dd><dt>Diğer gider</dt><dd>${i.other ? '-' : ''}${tl(i.other)}</dd><dt>Ödenecek KDV farkı</dt><dd>${r.vatDue >= 0 ? '-' : '+'}${tl(Math.abs(r.vatDue))}</dd></dl>
    <p class="pn-sm">E-ticaret stopajı: Trendyol hakedişinden KDV hariç satışın %1'i (${tl(i.price / (1 + i.vat / 100) * 0.01)}) kesilir. Gelir vergisinden mahsup edildiği için net kâra katılmadı; nakit akışında düşer.</p>
    <div class="pn-row"><span class="pn-tag">Başabaş fiyat: ${r.breakeven ? tl(r.breakeven) : 'yok'}</span>${t != null ? `<span class="pn-tag ok">%${fmtIn(t)} marj için fiyat: ${tp ? tl(tp) : 'ulaşılamaz'}</span>` : ''}</div>`;
  };
  f.addEventListener('input', out); fillVariantSelect(f); out();
  karList();
}
// Bütün ürünlerin şu anki fiyatla birim kârı; en düşük marj üstte.
async function karList() {
  view.insertAdjacentHTML('beforeend', '<section class="pn-card" id="kl"><h2>Ürünlerinin kârlılığı</h2><p class="pn-p">Yükleniyor…</p></section>');
  if (!S.store.connected_at) { $('#kl').remove(); return; }
  const vs = await loadVariants(), box = $('#kl'); if (!box) return;
  const rows = vs.filter((v) => v.on_sale !== false).map((v) => ({ v, p: vProfit(v) }));
  const known = rows.filter((r) => r.p).sort((a, b) => a.p.margin - b.p.margin), miss = rows.length - known.length;
  const loss = known.filter((r) => r.p.net < 0).length, thin = known.filter((r) => r.p.net >= 0 && r.p.margin < 0.05).length;
  S.klf = S.klf || 'all';
  const F = { all: ['Hepsi', () => true], loss: ['Zararda', (r) => r.p.net < 0], thin: ['Marj %5 altı', (r) => r.p.net >= 0 && r.p.margin < 0.05], good: ['Marj %20 üstü', (r) => r.p.margin >= 0.2] };
  const draw = () => {
    const list = known.filter(F[S.klf][1]);
    box.innerHTML = `<h2>Ürünlerinin kârlılığı</h2><p class="pn-p">Şu anki satış fiyatınla her ürünün birim net kârı. En düşük marj en üstte.</p>
    <div class="pn-kpis">${kpi('Zararda', loss + ' ürün', '', loss ? 'warn' : '')}${kpi('Marjı %5 altında', thin + ' ürün', '', thin ? 'warn' : '')}${kpi('Maliyeti eksik', miss + ' ürün', miss ? '<a href="#urunler">Maliyet gir</a>' : '')}</div>
    <div class="pn-tabs" role="tablist">${Object.entries(F).map(([k, [t]]) => `<button role="tab" type="button" data-klf="${k}" aria-selected="${S.klf === k}">${t}</button>`).join('')}</div>
    ${list.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Fiyat</th><th class="r">Birim kâr</th><th class="r">Marj</th><th class="r">Başabaş fiyat</th></tr></thead><tbody>${list.slice(0, 300).map(({ v, p }) => `<tr><td>${esc(vName(v))}</td><td class="r">${tl(+v.sale_price)}</td><td class="r"><b class="${p.net < 0 ? 'neg' : ''}">${tl(p.net)}</b></td><td class="r"><span class="pn-tag ${p.net < 0 ? 'bad' : p.margin < 0.05 ? 'wait' : 'ok'}">${pct(p.margin)}</span></td><td class="r">${tl(p.breakeven)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="pn-empty"><b>${known.length ? 'Bu filtrede ürün yok.' : 'Maliyeti girilmiş ürün yok.'}</b><span><a href="#urunler">Ürünler ve maliyet</a> sayfasından alış maliyetini gir.</span></div>`}`;
  };
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-klf]'); if (b) { S.klf = b.dataset.klf; draw(); } });
  draw();
}
function vKampanya() {
  if (needStore()) return;
  view.innerHTML = `<h1 class="pn-h">Kampanya hesaplayıcı</h1><p class="pn-p">Bir kampanyaya katılmadan önce indirimli fiyatta kârın ne olur, kaç adet daha satman gerekir, gör.</p>
  <section class="pn-card">${calcForm('f-km', `<label>Kampanya fiyatı (KDV dahil)<input name="camp" inputmode="decimal"><small>Ya da indirim oranı gir.</small></label><label>İndirim oranı (%)<input name="disc" inputmode="decimal"></label><label>Kampanyada komisyon (%)<input name="ccom" inputmode="decimal"><small>Boşsa normal komisyon.</small></label>`)}</section>
  <section class="pn-card pn-out" id="o-km" aria-live="polite"></section><div id="km-rm"></div>`;
  remindBox($('#km-rm'), { kind: 'kampanya', h: 'Kampanya bitince hatırlat', p: 'Kampanya bitiş tarihini gir; o gün fiyatını eski haline döndürmeyi ve stoğunu kontrol etmeyi hatırlatırım. Calfa kampanyaya kendisi katılmaz.', ph: 'Örnek: Sepette %20 bitti, fiyatı eski haline al', url: '/panel.html#fiyat', due: Date.now() + 7 * DAYMS });
  const f = $('#f-km');
  f.disc.addEventListener('input', () => { const i = numIn(f.price.value), d = numIn(f.disc.value); if (i != null && d != null) f.camp.value = fmtIn(Math.round(i * (1 - d / 100) * 100) / 100); });
  f.camp.addEventListener('input', () => { const i = numIn(f.price.value), c = numIn(f.camp.value); if (i && c != null) f.disc.value = fmtIn(Math.round((1 - c / i) * 1000) / 10); });
  const out = () => {
    const i = readCalc(f), o = $('#o-km'), c = numIn(f.camp.value);
    if (!i || c == null || c <= 0) { o.innerHTML = '<p class="pn-p">Normal fiyatı, maliyeti, komisyonu ve kampanya fiyatını gir.</p>'; return; }
    const cc = numIn(f.ccom.value); const a = profit(i), b = profit({ ...i, price: c, commission: cc ?? i.commission });
    const need = a.net > 0 && b.net > 0 ? a.net / b.net : null;
    const rec = b.net <= 0 ? ['bad', 'Katılma: her satışta zarar edersin.'] : b.margin < 0.05 ? ['wait', 'Dikkat: marj %5\'in altında. Sadece stok eritmek ya da görünürlük için mantıklı.'] : ['ok', 'Katılabilirsin: kampanya fiyatında da kârlısın.'];
    o.innerHTML = `<div class="pn-cmp"><div class="pn-big"><small>Şimdi birim kâr</small><b>${tl(a.net)}</b><span>Marj ${pct(a.margin)}</span></div><div class="pn-big ${b.net < 0 ? 'neg' : ''}"><small>Kampanyada birim kâr</small><b>${tl(b.net)}</b><span>Marj ${pct(b.margin)}</span></div></div>
    <p class="pn-rec ${rec[0]}">${rec[1]}</p>
    ${need ? `<p class="pn-p">Aynı toplam kârı korumak için kampanyada normalin <b>${need.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} katı</b> satman gerekir (normalde 100 adet satıyorsan ${Math.ceil(need * 100)} adet).</p>` : ''}
    <p class="pn-p">Kampanyada başabaş fiyat: <b>${tl(priceFor(0, { ...i, commission: cc ?? i.commission }))}</b>.</p>`;
  };
  f.addEventListener('input', out); fillVariantSelect(f); out();
  tariffBox();
  if (S.store.connected_at) campAll();
}
// Komisyon tarifesi / avantajlı ürün etiketi / flash ürün: fiyat aralığına göre komisyon değişir; her aralığın tavan fiyatında kâr.
function tariffBox() {
  view.insertAdjacentHTML('beforeend', `<section class="pn-card" id="tf"><h2>Tarife analizi</h2><p class="pn-p">Trendyol'un komisyon tarifesi, avantajlı ürün etiketi ve flash ürün tekliflerinde fiyatı düşürürsen komisyon da düşer. Satıcı panelindeki aralıkları yaz; Calfa her aralığın en yüksek fiyatında birim kârını hesaplar ve en kârlısını işaretler. Yukarıdaki formdaki maliyet, KDV, kargo ve diğer gider kullanılır.</p>
  <form class="pn-form" id="f-tf"><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Aralık</th><th>En yüksek fiyat (KDV dahil)</th><th>Komisyon (%)</th></tr></thead><tbody>${[1, 2, 3, 4].map((n) => `<tr><td>${n}</td><td><input class="pn-num" name="p${n}" inputmode="decimal" placeholder="${['Örnek: 549', 'Örnek: 519', 'Örnek: 489', ''][n - 1]}"></td><td><input class="pn-num" name="c${n}" inputmode="decimal" placeholder="${['Örnek: 21', 'Örnek: 17', 'Örnek: 13', ''][n - 1]}"></td></tr>`).join('')}</tbody></table></div></form><div id="tf-o" aria-live="polite"></div></section>`);
  const tf = $('#f-tf'), base = $('#f-km');
  const draw = () => {
    const i = readCalc(base), o = $('#tf-o');
    if (!i) { o.innerHTML = '<p class="pn-sm">Önce yukarıda maliyeti ve KDV\'yi gir (komisyon ve fiyat yerine aralıklar kullanılır).</p>'; return; }
    const rows = [1, 2, 3, 4].map((n) => ({ n, p: numIn(tf['p' + n].value), c: numIn(tf['c' + n].value) })).filter((r) => r.p > 0 && r.c != null && r.c >= 0 && r.c < 100).map((r) => ({ ...r, x: profit({ ...i, price: r.p, commission: r.c }) }));
    if (!rows.length) { o.innerHTML = '<p class="pn-sm">En az bir aralığın fiyatını ve komisyonunu yaz.</p>'; return; }
    const best = rows.reduce((a, b) => (b.x.net > a.x.net ? b : a));
    o.innerHTML = `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Aralık</th><th class="r">Fiyat</th><th class="r">Komisyon</th><th class="r">Birim kâr</th><th class="r">Marj</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.n}${r === best ? ' <span class="pn-tag ok">En kârlı</span>' : ''}</td><td class="r">${tl(r.p)}</td><td class="r">%${fmtIn(r.c)}</td><td class="r"><b class="${r.x.net < 0 ? 'neg' : ''}">${tl(r.x.net)}</b></td><td class="r">${pct(r.x.margin)}</td></tr>`).join('')}</tbody></table></div>
    <p class="pn-p">Birim kâr en yüksek <b>${best.n}. aralıkta</b>. Daha düşük aralık daha fazla satış getirebilir; ${rows.filter((r) => r.n !== best.n && r.x.net > 0).map((r) => `${r.n}. aralıkta aynı toplam kâr için ${(best.x.net / r.x.net).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} kat satış gerekir`).join(', ') || 'diğer aralıklar kârlı değil'}.</p>`;
  };
  tf.addEventListener('input', draw); base.addEventListener('input', draw); draw();
}
// Aynı indirim oranı bütün ürünlere uygulanırsa hangileri kârlı kalır.
async function campAll() {
  view.insertAdjacentHTML('beforeend', `<section class="pn-card" id="ka"><h2>Bütün ürünlerde dene</h2><p class="pn-p">Davetteki indirim oranını gir; maliyeti girilmiş her ürün için kampanyada kârın ne olur, gör.</p>
  <form class="pn-form pn-calc" id="f-ka"><div class="pn-grid"><label>İndirim oranı (%)<input name="d" inputmode="decimal" value="20"></label><label>Kampanyada komisyon (%)<input name="c" inputmode="decimal"><small>Boşsa ürünün kendi komisyonu.</small></label><label>En az marj (%)<input name="m" inputmode="decimal" value="5"></label></div></form>
  <div class="pn-row pn-tools"><span class="pn-sm" id="ka-n"></span><button class="btn sm" type="button" id="ka-csv">Listeyi indir (CSV)</button></div><div id="ka-o"></div></section>`);
  const vs = (await loadVariants()).filter((v) => v.on_sale !== false && vProfit(v)), f = $('#f-ka'); if (!f) return;
  let rows = [];
  const draw = () => {
    const d = numIn(f.d.value), c = numIn(f.c.value), m = (numIn(f.m.value) ?? 0) / 100;
    if (d == null || d <= 0 || d >= 100) { $('#ka-o').innerHTML = '<p class="pn-p">0 ile 100 arasında bir indirim oranı gir.</p>'; return; }
    rows = vs.map((v) => {
      const i = { price: +v.sale_price * (1 - d / 100), cost: +v.cost, commission: c ?? +v.commission, vat: +(v.vat_rate ?? 20), cargo: +(v.cargo_cost ?? 0), other: +(v.other_cost ?? 0) };
      const p = profit(i), mp = priceFor(m, i);
      return { v, i, p, max: mp ? Math.max(0, Math.floor((1 - mp / +v.sale_price) * 1000) / 10) : 0, st: p.net < 0 ? 'bad' : p.margin < m ? 'wait' : 'ok' };
    }).sort((a, b) => a.p.margin - b.p.margin);
    const ok = rows.filter((r) => r.st === 'ok').length, bad = rows.filter((r) => r.st === 'bad').length;
    $('#ka-n').textContent = vs.length ? `${ok} ürün katılabilir, ${rows.length - ok - bad} ürün sınırda, ${bad} ürün zarar eder.` : '';
    $('#ka-o').innerHTML = vs.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Kampanya fiyatı</th><th class="r">Birim kâr</th><th class="r">Marj</th><th class="r">En fazla indirim</th></tr></thead><tbody>${rows.slice(0, 300).map((r) => `<tr><td>${esc(vName(r.v))}</td><td class="r">${tl(r.i.price)}</td><td class="r"><b class="${r.p.net < 0 ? 'neg' : ''}">${tl(r.p.net)}</b></td><td class="r"><span class="pn-tag ${r.st}">${pct(r.p.margin)}</span></td><td class="r">%${r.max.toLocaleString('tr-TR')}</td></tr>`).join('')}</tbody></table></div><p class="pn-sm">"En fazla indirim": en az marjını koruyarak yapabileceğin en büyük indirim.</p>` : '<div class="pn-empty"><b>Maliyeti girilmiş ürün yok.</b><span><a href="#urunler">Ürünler ve maliyet</a> sayfasından maliyet gir.</span></div>';
  };
  f.addEventListener('input', draw); draw();
  $('#ka-csv').addEventListener('click', () => { if (!rows.length) return toast('Liste boş.', true); csvDl('calfa-kampanya.csv', [['Barkod', 'Ürün', 'Normal fiyat', 'Kampanya fiyatı', 'Birim kâr', 'Marj %', 'En fazla indirim %'], ...rows.map((r) => [r.v.barcode, vName(r.v), r.v.sale_price, r.i.price.toFixed(2), r.p.net.toFixed(2), (r.p.margin * 100).toFixed(1), r.max])]); });
}

// İlan yazarı
async function vIlan() {
  if (needStore()) return;
  view.innerHTML = `<h1 class="pn-h">İlan yazarı</h1><p class="pn-p">Bir ürün seç; Calfa ilandaki bilgiye sadık kalarak başlığı ve açıklamayı yeniden yazar, eksikleri gösterir. Sonucu kopyalayıp Trendyol panelinde ilana yapıştırırsın.</p><div id="il"></div>`;
  if (!S.store.connected_at) { $('#il').innerHTML = noConn(); return; }
  const { data: ps, error } = await sb.from('products').select('ext_id, title, description, image').eq('store_id', S.store.id).order('title').limit(1000);
  const box = $('#il'); if (!box) return;
  if (error) { box.innerHTML = `<p class="pn-err">${esc(error.message)}</p>`; return; }
  if (!ps.length) { box.innerHTML = `<div class="pn-empty"><b>Henüz ürün yok.</b><span><a href="#urunler">Ürünler</a> sayfasından Trendyol'dan güncelle.</span></div>`; return; }
  box.innerHTML = `<section class="pn-card"><form class="pn-form" id="f-il"><label>Ürün<select name="p" required>${ps.map((p) => `<option value="${esc(p.ext_id)}">${esc(p.title)}</option>`).join('')}</select></label>
  <div class="pn-cur" id="il-cur"></div>
  <label>Ek bilgi (isteğe bağlı)<textarea name="note" rows="2" maxlength="500" placeholder="Örnek: Model 1.82 m, L beden giyiyor. Kumaş 160 gr/m²."></textarea><small>İlanda olmayan ama doğru olan bilgileri yaz; Calfa sadece bunları ekler.</small></label>
  <button class="btn pri" type="submit">Önerini hazırla</button></form></section><div id="il-out" aria-live="polite"></div>`;
  const f = $('#f-il');
  const cur = () => { const p = ps.find((x) => x.ext_id === f.p.value); $('#il-cur').innerHTML = `<b>Şu anki başlık</b><p>${esc(p?.title || '')} <span class="pn-sm">(${(p?.title || '').length} karakter)</span></p><b>Şu anki açıklama</b><p class="pn-desc">${esc((p.description || 'Açıklama yok.').slice(0, 600))}${(p.description || '').length > 600 ? '…' : ''}</p>`; };
  if (S.carry?.title) { const t = S.carry.title.toLocaleLowerCase('tr'), hit = ps.find((x) => (x.title || '').toLocaleLowerCase('tr') === t) || ps.find((x) => (x.title || '').toLocaleLowerCase('tr').includes(t) || t.includes((x.title || '').toLocaleLowerCase('tr'))); if (hit) S.carry.product = hit.ext_id; else { f.note.value = S.carry.note; toast('Ürünü listeden seç; iade notu ek bilgiye yazıldı.'); S.carry = null; } }
  if (S.carry && ps.some((x) => x.ext_id === S.carry.product)) { f.p.value = S.carry.product; f.note.value = S.carry.note; toast('Not ek bilgiye aktarıldı.'); } S.carry = null;
  f.p.addEventListener('change', () => { cur(); $('#il-out').innerHTML = ''; }); cur();
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Hazırlanıyor… (15-20 sn)';
    const { data, error } = await sb.functions.invoke('ai-tool', { body: { store_id: S.store.id, action: 'listing', product: f.p.value, note: f.note.value } });
    b.disabled = false; b.textContent = 'Yeniden hazırla';
    if (error || !data?.ok) return toast(await fnErr(error, data), true);
    const r = data.result, li = (a) => a.map((x) => `<li>${esc(x)}</li>`).join('');
    $('#il-out').innerHTML = `<section class="pn-card"><h2>Önerilen başlık <span class="pn-sm">${r.title.length} / 100</span></h2><p class="pn-res" id="r-t">${esc(r.title)}</p><div class="pn-row"><button class="btn sm" type="button" data-copy="r-t">Başlığı kopyala</button></div>
    <h2>Önerilen açıklama</h2><p class="pn-res pn-desc" id="r-d">${esc(r.description)}</p><div class="pn-row"><button class="btn sm" type="button" data-copy="r-d">Açıklamayı kopyala</button></div>
    ${r.issues.length ? `<h2>Mevcut ilandaki sorunlar</h2><ul class="pn-list">${li(r.issues)}</ul>` : ''}
    ${r.missing.length ? `<h2>Eksik bilgiler</h2><ul class="pn-list warn">${li(r.missing)}</ul><p class="pn-sm">Bunları ilana eklersen müşteri sorusu azalır. Bilgiyi "Ek bilgi"ye yazıp yeniden hazırlatabilirsin.</p>` : ''}
    ${r.keywords.length ? `<h2>Arama ifadeleri</h2><div class="pn-row">${r.keywords.map((k) => `<span class="pn-tag">${esc(k)}</span>`).join('')}</div>` : ''}
    <div class="pn-row"><a class="btn sm" href="#ihracat" id="il-ih">Yurt dışı için çevir</a></div>
    <p class="pn-sm">AI önerisidir; yayınlamadan önce oku ve doğruluğunu kontrol et.</p></section>`;
    $('#il-ih').addEventListener('click', () => { S.carryIh = f.p.value; });
  });
}
document.addEventListener('click', async (e) => {
  const c = e.target.closest('[data-copy]'); if (!c) return;
  const t = $('#' + c.dataset.copy)?.innerText || '';
  try { await navigator.clipboard.writeText(t); toast('Kopyalandı.'); } catch (_) { toast('Kopyalanamadı; metni seçip kopyala.', true); }
});

// Calfa'ya sor
const SUG = ['Hangi ürünlerde zarar ediyorum?', 'Stoğu bitmek üzere olan ürünler hangileri?', 'Marjı en yüksek 5 ürünüm hangisi?', 'Maliyetini girmediğim ürünler hangileri?'];
function vSor() {
  if (needStore()) return;
  S.chat = S.chat && S.chatStore === S.store.id ? S.chat : []; S.chatStore = S.store.id;
  view.innerHTML = `<div class="pn-head"><h1 class="pn-h">Calfa'ya sor</h1>${S.chat.length ? '<button class="btn" type="button" id="ch-clr">Sohbeti temizle</button>' : ''}</div>
  <p class="pn-p">Ürün, fiyat, stok, maliyet ve soru verinden cevap verir. Satış adedi ve rakip verisi henüz bağlı değil; bunları sorarsan söyler.</p>
  ${S.store.connected_at ? '' : noConn()}
  <div class="pn-chat" id="ch">${S.chat.map((m) => `<div class="pn-msg ${m.r}">${esc(m.t)}</div>`).join('') || `<div class="pn-row">${SUG.map((q) => `<button class="btn sm" type="button" data-sug="${esc(q)}">${esc(q)}</button>`).join('')}</div>`}</div>
  <form class="pn-ask-f" id="f-ch"><label class="sr" for="ch-q">Sorun</label><textarea id="ch-q" rows="2" maxlength="1000" placeholder="Örnek: Hangi ürünün fiyatını artırabilirim?"></textarea><button class="btn pri" type="submit">Sor</button></form>`;
  const f = $('#f-ch'), ta = $('#ch-q');
  $('#ch-clr')?.addEventListener('click', () => { S.chat = []; vSor(); });
  for (const b of view.querySelectorAll('[data-sug]')) b.addEventListener('click', () => { ta.value = b.dataset.sug; f.requestSubmit(); });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const q = ta.value.trim();
    if (q.length < 3) return toast('Sorunu biraz daha aç.', true);
    S.chat.push({ r: 'me', t: q }); S.chat.push({ r: 'ai wait', t: 'Düşünüyorum…' }); vSor();
    const { data, error } = await sb.functions.invoke('ai-tool', { body: { store_id: S.store.id, action: 'ask', question: q } });
    S.chat.pop();
    if (error || !data?.ok) { S.chat.push({ r: 'ai bad', t: await fnErr(error, data) }); }
    else S.chat.push({ r: 'ai', t: data.answer });
    if (location.hash === '#sor') vSor();
  });
  const ch = $('#ch'); ch.scrollTop = ch.scrollHeight;
}

// ================= Faz 2: satış, stok, fiyat, iade, rapor, kurallar, takvim, ihracat =================
const DAYMS = 86_400_000;
const CANCEL = ['Cancelled', 'UnSupplied', 'Returned', 'UnDelivered'];
const tl0 = (n) => n == null || !isFinite(n) ? '-' : Math.round(n).toLocaleString('tr-TR') + ' TL';
const sinceISO = (d) => new Date(Date.now() - d * DAYMS).toISOString();
const csvDl = (name, rows) => {
  const txt = '﻿' + rows.map((r) => r.map((c) => { const s = String(c ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
};
async function q(table, cols, f = (x) => x, limit = 5000) {
  const { data, error } = await f(sb.from(table).select(cols).eq('store_id', S.store.id)).limit(limit);
  if (error) { toast(error.message, true); return []; }
  return data || [];
}
const loadLines = (days) => q('order_lines', '*', (x) => x.gte('order_date', sinceISO(days)).order('order_date', { ascending: false }));
const loadClaims = (days) => q('claims', '*', (x) => x.gte('claim_date', sinceISO(days)).order('claim_date', { ascending: false }));
// Satış satırının tahmini net kârı (maliyet girilmişse).
function lineNet(l, vmap) {
  const v = vmap.get(l.barcode); if (!v || v.cost == null) return null;
  const unit = +l.revenue / (l.qty || 1);
  return profit({ price: unit, cost: +v.cost, commission: +(l.commission ?? v.commission ?? 0), vat: +(l.vat_rate ?? v.vat_rate ?? 20), cargo: +(v.cargo_cost ?? 0), other: +(v.other_cost ?? 0) }).net * (l.qty || 1);
}
function aggregate(lines, vmap) {
  const ok = lines.filter((l) => !CANCEL.includes(l.status));
  const by = new Map();
  let rev = 0, units = 0, net = 0, netKnown = 0, orders = new Set();
  for (const l of ok) {
    const n = lineNet(l, vmap); rev += +l.revenue; units += l.qty; orders.add(l.order_number);
    if (n != null) { net += n; netKnown += +l.revenue; }
    const b = by.get(l.barcode) || { barcode: l.barcode, name: l.product_name || vmap.get(l.barcode)?.title || l.barcode, units: 0, rev: 0, net: 0, known: true };
    b.units += l.qty; b.rev += +l.revenue; if (n == null) b.known = false; else b.net += n; by.set(l.barcode, b);
  }
  return { rev, units, net, netCover: rev ? netKnown / rev : 0, orders: orders.size, cancelled: lines.length - ok.length, rows: [...by.values()].sort((a, b) => b.rev - a.rev) };
}
const vmapOf = (vs) => new Map(vs.map((v) => [v.barcode, v]));
const syncBtn = () => S.store.connected_at ? '<button class="btn" id="b-sync" type="button">Trendyol\'dan güncelle</button>' : '';
const bindSync = (parts) => $('#b-sync')?.addEventListener('click', (e) => storeSync(e.target, parts));
async function storeSync(btn, parts) {
  btn.disabled = true; const t = btn.textContent; btn.textContent = 'Güncelleniyor…';
  const { data, error } = await sb.functions.invoke('store-sync', { body: { store_id: S.store.id, parts } });
  btn.disabled = false; btn.textContent = t;
  if (error || !data?.ok) return toast(await fnErr(error, data), true);
  const errs = Object.entries(data.errors || {}).map(([k, v]) => ({ products: 'Ürünler', orders: 'Siparişler', claims: 'İadeler', buybox: 'Buybox' }[k] + ': ' + v));
  toast(errs.length ? 'Güncellendi, ama: ' + errs.join(' ') : 'Veriler Trendyol\'dan güncellendi.', !!errs.length);
  await loadStores(); await loadVariants(true); route();
}
const head = (title, sub, right = '') => `<div class="pn-head"><h1 class="pn-h">${title}</h1><div class="pn-row">${right}${syncBtn()}</div></div>${sub ? `<p class="pn-p">${sub}</p>` : ''}`;
const headNo = (title, sub, right = '') => `<div class="pn-head"><h1 class="pn-h">${title}</h1><div class="pn-row">${right}</div></div>${sub ? `<p class="pn-p">${sub}</p>` : ''}`;
const kpi = (l, v, s = '', cls = '') => `<div class="pn-kpi ${cls}"><small>${l}</small><b>${v}</b>${s ? `<span>${s}</span>` : ''}</div>`;
const delta = (a, b) => !b ? '' : `<span class="${a >= b ? 'up' : 'down'}">${a >= b ? '▲' : '▼'} %${Math.abs(Math.round((a - b) / b * 100))}</span>`;

// ---------- Mağaza sağlığı (Calfa'nın kendi puanı; Trendyol puanı API'de yok)
function health({ waitH, answered, claims, units, vs, bb }) {
  const parts = [];
  const qScore = waitH.length ? Math.max(0, 100 - waitH.filter((h) => h > 24).length / waitH.length * 100) : 100;
  parts.push(['Soru cevaplama', qScore, waitH.length ? `${waitH.filter((h) => h > 24).length} soru 24 saatten uzun bekliyor` : 'Bekleyen soru yok']);
  const rr = units ? claims / units : 0;
  parts.push(['İade oranı', Math.max(0, 100 - rr * 400), units ? `%${(rr * 100).toFixed(1)} (son 30 gün)` : 'Satış verisi yok']);
  const out = vs.filter((v) => v.on_sale !== false && v.stock === 0).length;
  parts.push(['Stok', vs.length ? 100 - out / vs.length * 100 : 100, out ? `${out} ürün stokta yok` : 'Stoksuz ürün yok']);
  const lost = bb.filter((b) => b.buybox_order > 1).length;
  parts.push(['Buybox', bb.length ? 100 - lost / bb.length * 100 : 100, bb.length ? `${lost} / ${bb.length} üründe buybox başkasında` : 'Buybox verisi yok']);
  const noCost = vs.filter((v) => v.cost == null).length;
  parts.push(['Kâr görünürlüğü', vs.length ? 100 - noCost / vs.length * 100 : 0, noCost ? `${noCost} ürünün maliyeti girilmemiş` : 'Tüm maliyetler girilmiş']);
  const total = Math.round(parts.reduce((a, p) => a + p[1], 0) / parts.length);
  return { total, parts: parts.map(([n, s, d]) => [n, Math.round(s), d]) };
}

async function vOzet() {
  if (needStore()) return;
  view.innerHTML = head('Özet', S.store.orders_synced_at ? 'Son 7 gün, önceki 7 günle karşılaştırmalı. Veriler ' + esc(ago(S.store.orders_synced_at)) + ' güncellendi.' : 'Siparişler henüz çekilmedi. "Trendyol\'dan güncelle"ye bas.') + '<div id="oz"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync();
  view.insertAdjacentHTML('beforeend', '<section class="pn-card"><h2>Haftalık İşletme Raporu</h2><p class="pn-p">Satış, kargo, hakediş ve ürün kârını mağaza bazında karşılaştır.</p><a class="btn sm" href="#rapor-arsivi">Rapor arşivini aç</a></section>');
  if (!S.store.connected_at) { $('#oz').innerHTML = noConn(); return; }
  const [vs, lines, cl, bb, al, qs] = await Promise.all([loadVariants(), loadLines(30), loadClaims(30), q('buybox', '*'), q('alerts', '*', (x) => x.is('read_at', null).order('created_at', { ascending: false }), 50),
    q('questions', 'asked_at, status', (x) => x.in('status', ['new', 'drafted', 'needs_review', 'failed']))]);
  const box = $('#oz'); if (!box) return;
  const vm = vmapOf(vs), now = Date.now();
  const w1 = aggregate(lines.filter((l) => now - new Date(l.order_date) <= 7 * DAYMS), vm), w0 = aggregate(lines.filter((l) => { const a = now - new Date(l.order_date); return a > 7 * DAYMS && a <= 14 * DAYMS; }), vm);
  const m = aggregate(lines, vm);
  const h = health({ waitH: qs.map((x) => (now - new Date(x.asked_at)) / 3600000), claims: cl.length, units: m.units, vs, bb });
  box.innerHTML = `<div class="pn-kpis">${kpi('Ciro (7 gün)', tl0(w1.rev), delta(w1.rev, w0.rev))}${kpi('Tahmini net kâr', w1.netCover ? tl0(w1.net) : '-', w1.netCover && w1.netCover < 0.99 ? `cironun %${Math.round(w1.netCover * 100)}'i için` : '')}${kpi('Sipariş', w1.orders, delta(w1.orders, w0.orders))}${kpi('Bekleyen soru', qs.length, '', qs.length ? 'warn' : '')}</div>
  <div id="oz-hunt"></div><div id="oz-all"></div><div id="oz-goal"></div><div id="oz-stop"></div>
  <section class="pn-card"><h2>Mağaza sağlığı <span class="pn-score ${h.total >= 80 ? 'ok' : h.total >= 60 ? 'wait' : 'bad'}">${h.total}/100</span></h2>
  <div class="pn-bars">${h.parts.map(([n, s, d]) => `<div class="pn-bar"><span>${n}</span><i><b style="width:${s}%" class="${s >= 80 ? 'ok' : s >= 60 ? 'wait' : 'bad'}"></b></i><small>${esc(d)}</small></div>`).join('')}</div>
  <p class="pn-sm">Calfa'nın kendi hesabıdır; Trendyol'un mağaza puanı API'de paylaşılmıyor.</p></section>
  <section class="pn-card"><h2>Uyarılar ${al.length ? `<span class="pn-tag">${al.length}</span>` : ''}</h2>${al.length ? `<ul class="pn-alerts">${al.map((a) => `<li data-al="${a.id}"><div><b>${esc(a.title)}</b><small>${esc(a.body || '')} · ${esc(ago(a.created_at))}</small></div><button class="btn sm" type="button">Okundu</button></li>`).join('')}</ul>` : `<p class="pn-p">Yeni uyarı yok. <a href="#kurallar">Kurallar</a> sayfasından hangi durumda uyarı alacağını seç.</p>`}</section>
  <section class="pn-card"><h2>Bu hafta en çok satanlar</h2>${w1.rows.length ? `<ol class="pn-top5">${w1.rows.slice(0, 5).map((r) => `<li><span>${esc(r.name)}</span><b>${r.units} adet · ${tl0(r.rev)}</b></li>`).join('')}</ol>` : '<p class="pn-p">Bu hafta satış yok ya da siparişler henüz çekilmedi.</p>'}</section>`;
  huntCard($('#oz-hunt')).catch(() => {}); goalCard($('#oz-goal'), lines, vm); allStores($('#oz-all')); stopped($('#oz-stop'), vs, lines);
  for (const li of box.querySelectorAll('[data-al]')) li.querySelector('button').addEventListener('click', async () => {
    const { error } = await sb.from('alerts').update({ read_at: new Date().toISOString() }).eq('id', li.dataset.al);
    if (error) return toast(error.message, true); li.remove(); badge();
  });
}
// Son 30 günde satmış ama şu an satışta olmayan ya da stoğu biten ürünler (satıştan düşme, onay kaybı, stok unutma).
function stopped(el, vs, lines) {
  if (!el) return;
  const sold = new Map(); for (const l of lines) if (!CANCEL.includes(l.status)) sold.set(l.barcode, (sold.get(l.barcode) || 0) + l.qty);
  const list = vs.filter((v) => sold.has(v.barcode) && (v.on_sale === false || v.stock === 0)).map((v) => ({ v, n: sold.get(v.barcode), why: v.on_sale === false ? 'Satışta değil' : 'Stok 0' })).sort((a, b) => b.n - a.n);
  if (!list.length) return;
  el.innerHTML = `<section class="pn-card"><h2>Satışı duran ürünler <span class="pn-tag bad">${list.length}</span></h2><p class="pn-p">Son 30 günde satmış ama şu an satılamayan ürünler. Satıştan kaldırılmış, onayı düşmüş ya da stoğu bitmiş olabilir; Trendyol satıcı panelinde kontrol et.</p>
  <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">30 günde satış</th><th>Durum</th></tr></thead><tbody>${list.slice(0, 20).map((r) => `<tr><td>${esc(vName(r.v))}</td><td class="r">${r.n} adet</td><td><span class="pn-tag ${r.why === 'Stok 0' ? 'wait' : 'bad'}">${r.why}</span></td></tr>`).join('')}</tbody></table></div></section>`;
}
// Birden fazla mağazası olana tek tabloda son 7 gün (ciro, sipariş, bekleyen soru, okunmamış uyarı).
async function allStores(el) {
  const ss = (S.stores || []).filter((x) => x.connected_at); if (!el || ss.length < 2) return;
  const ids = ss.map((x) => x.id), since = sinceISO(7);
  const [ol, qs, al] = await Promise.all([
    sb.from('order_lines').select('store_id, order_number, revenue, status').in('store_id', ids).gte('order_date', since).limit(20000),
    sb.from('questions').select('store_id').in('store_id', ids).in('status', ['new', 'drafted', 'needs_review', 'failed']).limit(5000),
    sb.from('alerts').select('store_id').in('store_id', ids).is('read_at', null).limit(5000)]);
  if (!el.isConnected) return;
  const by = new Map(ids.map((id) => [id, { rev: 0, ord: new Set(), q: 0, a: 0 }]));
  for (const l of ol.data || []) { const b = by.get(l.store_id); if (!b || CANCEL.includes(l.status)) continue; b.rev += +l.revenue || 0; b.ord.add(l.order_number); }
  for (const x of qs.data || []) { const b = by.get(x.store_id); if (b) b.q++; } for (const x of al.data || []) { const b = by.get(x.store_id); if (b) b.a++; }
  const tot = [...by.values()].reduce((t, b) => ({ rev: t.rev + b.rev, ord: t.ord + b.ord.size, q: t.q + b.q, a: t.a + b.a }), { rev: 0, ord: 0, q: 0, a: 0 });
  el.innerHTML = `<section class="pn-card"><h2>Tüm mağazalar, son 7 gün</h2><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Mağaza</th><th class="r">Ciro</th><th class="r">Sipariş</th><th class="r">Bekleyen soru</th><th class="r">Uyarı</th><th></th></tr></thead><tbody>
  ${ss.map((x) => { const b = by.get(x.id); return `<tr><td>${esc(x.name)}${x.id === S.store.id ? ' <span class="pn-tag">Açık</span>' : ''}</td><td class="r">${tl0(b.rev)}</td><td class="r">${b.ord.size}</td><td class="r">${b.q}</td><td class="r">${b.a}</td><td class="r">${x.id === S.store.id ? '' : `<button class="btn sm" type="button" data-go="${x.id}">Geç</button>`}</td></tr>`; }).join('')}
  <tr><td><b>Toplam</b></td><td class="r"><b>${tl0(tot.rev)}</b></td><td class="r"><b>${tot.ord}</b></td><td class="r"><b>${tot.q}</b></td><td class="r"><b>${tot.a}</b></td><td></td></tr></tbody></table></div></section>`;
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (!b) return; const sel = $('#pn-store'); sel.value = b.dataset.go; sel.dispatchEvent(new Event('change')); });
}
// Aylık hedef: ay başından bugüne net kâr (ya da ciro) ve bu hızla ay sonu tahmini.
function goalCard(el, lines, vm) {
  if (!el) return;
  const g = S.store.goal || {}, kind = g.kind === 'rev' ? 'rev' : 'net', amt = +g.amount || 0;
  const now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth(), 1), days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const el1 = Math.max(1, (now - m0) / DAYMS), a = aggregate(lines.filter((l) => new Date(l.order_date) >= m0), vm);
  const cur = kind === 'rev' ? a.rev : a.net, pace = cur / el1 * days, left = Math.max(0, days - Math.floor(el1)), need = amt ? Math.max(0, (amt - cur) / Math.max(1, left)) : 0;
  const pctv = amt ? Math.min(100, Math.round(cur / amt * 100)) : 0, ok = pace >= amt;
  const name = kind === 'rev' ? 'ciro' : 'net kâr';
  el.innerHTML = `<section class="pn-card"><h2>Bu ayın hedefi${amt ? ` <span class="pn-tag ${ok ? 'ok' : 'wait'}">${ok ? 'Yolunda' : 'Geride'}</span>` : ''}</h2>
  ${amt ? `<div class="pn-bars"><div class="pn-bar"><span>${tl0(cur)} / ${tl0(amt)} ${name}</span><i><b style="width:${pctv}%" class="${ok ? 'ok' : 'wait'}"></b></i><small>%${pctv}</small></div></div>
  <p class="pn-p">Bu hızla ay sonunda yaklaşık <b>${tl0(pace)}</b> ${name}. ${ok ? 'Hedefin üstündesin.' : `Hedefe ulaşmak için kalan ${left} günde günde ortalama <b>${tl0(need)}</b> ${name} gerekiyor.`}${kind === 'net' && a.netCover < 0.95 ? ` Maliyeti girilmemiş ürünler kâra katılmadı (cironun %${Math.round(a.netCover * 100)}'i hesaplandı).` : ''}</p>`
  : '<p class="pn-p">Aylık bir hedef koy; Calfa ay sonuna nasıl gittiğini ve günde ne kadar gerektiğini göstersin.</p>'}
  ${isOwner() ? `<form class="pn-row" id="f-goal"><select name="kind" aria-label="Hedef türü"><option value="net" ${kind === 'net' ? 'selected' : ''}>Net kâr</option><option value="rev" ${kind === 'rev' ? 'selected' : ''}>Ciro</option></select><input class="pn-num" name="amount" inputmode="numeric" value="${amt || ''}" placeholder="Örnek: 50000" aria-label="Aylık hedef (TL)"><button class="btn sm" type="submit">Hedefi kaydet</button></form>` : ''}
  <p class="pn-sm">Trendyol siparişlerinden hesaplanır; iptal ve iadeler düşülür.</p></section>`;
  $('#f-goal')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, v = Math.round(numIn(f.amount.value) || 0);
    const goal = v > 0 ? { kind: f.kind.value, amount: v } : {};
    const { error } = await sb.from('stores').update({ goal }).eq('id', S.store.id);
    if (error) return toast('Kaydedilemedi: ' + error.message, true);
    S.store.goal = goal; toast(v ? 'Hedef kaydedildi.' : 'Hedef kaldırıldı.'); goalCard(el, lines, vm);
  });
}
async function badge() {
  if (!S.store) return;
  const { count } = await sb.from('alerts').select('id', { count: 'exact', head: true }).eq('store_id', S.store.id).is('read_at', null);
  const c = $('#pn-al'); if (c) { c.hidden = !count; c.textContent = count || ''; }
  if (S.alSeen != null && S.alStore === S.store.id && count > S.alSeen) notifyMe('alerts', `${count - S.alSeen} yeni uyarı var.`);
  S.alSeen = count || 0; S.alStore = S.store.id;
}

// ---------- Hakediş kontrolü
// Trendyol'un cari hesap ekstresindeki satış kayıtlarını sipariş verisiyle karşılaştırır.
const absN = (v) => Math.abs(+v || 0);
function finSigned(r) { // satıcının hakedişine etkisi (+ alacak, - borç)
  if (r.tx_type === 'Sale') return absN(r.seller_revenue ?? (absN(r.credit) - absN(r.commission_amount)));
  if (r.tx_type === 'Return') return -absN(r.seller_revenue ?? (absN(r.debt) - absN(r.commission_amount)));
  return (+r.credit || 0) - (+r.debt || 0);
}
function finCheck(st, lines, now = Date.now()) {
  const sales = st.filter((r) => r.tx_type === 'Sale'), rets = st.filter((r) => r.tx_type === 'Return');
  const lk = new Map(); for (const l of lines) lk.set(l.order_number + '|' + l.barcode, l);
  const issues = [];
  for (const r of sales) {
    const l = lk.get(r.order_number + '|' + r.barcode), amt = absN(r.credit), ca = absN(r.commission_amount), rate = r.commission_rate != null ? +r.commission_rate : null;
    if (l && l.commission != null && rate != null && Math.abs(+l.commission - rate) >= 0.1) {
      const diff = amt * (rate - +l.commission) / 100;
      issues.push({ kind: 'Komisyon oranı farklı', order: r.order_number, barcode: r.barcode, name: l.product_name, expected: +l.commission, actual: rate, diff, note: `Siparişte %${fmtIn(+l.commission)}, hakedişte %${fmtIn(rate)} kesildi.` });
    } else if (rate != null && amt && Math.abs(ca - amt * rate / 100) > 1) {
      issues.push({ kind: 'Komisyon tutarı tutmuyor', order: r.order_number, barcode: r.barcode, name: l?.product_name, expected: amt * rate / 100, actual: ca, diff: ca - amt * rate / 100, note: `%${fmtIn(rate)} oranla ${tl(amt * rate / 100)} olmalıydı, ${tl(ca)} kesildi.` });
    }
  }
  const soldKeys = new Set(sales.map((r) => r.order_number));
  const firstFin = st.length ? Math.min(...st.map((r) => +new Date(r.tx_date))) : now;
  const seenOrd = new Set();
  for (const l of lines) {
    if (l.status !== 'Delivered' || soldKeys.has(l.order_number) || seenOrd.has(l.order_number)) continue;
    const od = +new Date(l.order_date); if (od < firstFin || now - od < 7 * DAYMS) continue;
    seenOrd.add(l.order_number);
    issues.push({ kind: 'Hakediş kaydı yok', order: l.order_number, barcode: l.barcode, name: l.product_name, expected: +l.revenue, actual: 0, diff: null, note: 'Teslim edildi ama ekstrede satış kaydı görünmüyor.' });
  }
  for (const r of rets) if (!absN(r.commission_amount) && sales.some((s) => s.order_number === r.order_number && s.barcode === r.barcode && absN(s.commission_amount)))
    issues.push({ kind: 'İadede komisyon geri gelmemiş', order: r.order_number, barcode: r.barcode, name: lk.get(r.order_number + '|' + r.barcode)?.product_name, expected: null, actual: 0, diff: null, note: 'İade kaydında komisyon iadesi görünmüyor.' });
  return issues;
}
async function vHakedis() {
  if (needStore()) return;
  view.innerHTML = head('Hakediş kontrolü', 'Trendyol\'un cari hesap ekstresindeki son 30 günün kayıtları: ne kadar hakediş oluştu, ne zaman ödenecek ve siparişlerinle tutmayan bir şey var mı.') + '<div id="hk"><p class="pn-p">Yükleniyor…</p></div>';
  $('#b-sync')?.addEventListener('click', async (e) => {
    const b = e.target; b.disabled = true; const t = b.textContent; b.textContent = 'Güncelleniyor… (1 dk sürebilir)';
    await sb.functions.invoke('store-sync', { body: { store_id: S.store.id, parts: ['orders'] } });
    const { data, error } = await sb.functions.invoke('finance-sync', { body: { store_id: S.store.id } });
    b.disabled = false; b.textContent = t;
    if (error || !data?.ok) return toast(await fnErr(error, data), true);
    toast(`${data.rows} hakediş kaydı güncellendi.`); await loadStores(); route();
  });
  if (!S.store.connected_at) { $('#hk').innerHTML = noConn(); return; }
  const [st, lines] = await Promise.all([q('settlements', '*', (x) => x.gte('tx_date', sinceISO(31)).order('tx_date', { ascending: false }), 10000), loadLines(30)]);
  const box = $('#hk'); if (!box) return;
  if (!st.length) { box.innerHTML = `<div class="pn-empty"><b>Hakediş verisi yok.</b><span>${S.store.finance_synced_at ? 'Son 30 günde ekstrede kayıt görünmüyor. Kayıtlar sipariş teslim edildikten sonra oluşur.' : '"Trendyol\'dan güncelle" ile hakediş kayıtlarını çek.'}</span></div>`; return; }
  const set = st.filter((r) => r.kind === 'settlement'), oth = st.filter((r) => r.kind === 'other');
  const sum = (a, f) => a.reduce((t, r) => t + f(r), 0);
  const sale = set.filter((r) => r.tx_type === 'Sale'), ret = set.filter((r) => r.tx_type === 'Return');
  const disc = set.filter((r) => !['Sale', 'Return'].includes(r.tx_type));
  const ded = oth.filter((r) => r.tx_type === 'DeductionInvoices'), pays = oth.filter((r) => r.tx_type === 'PaymentOrder'), stop = oth.filter((r) => r.tx_type === 'Stoppage');
  const gross = sum(sale, (r) => absN(r.credit)), com = sum(sale, (r) => absN(r.commission_amount)) - sum(ret, (r) => absN(r.commission_amount));
  const retAmt = sum(ret, (r) => absN(r.debt)), dedAmt = sum(ded, (r) => absN((+r.debt || 0) - (+r.credit || 0))), stopAmt = sum(stop, (r) => absN((+r.debt || 0) - (+r.credit || 0)));
  const net = sum(set, finSigned) - dedAmt - stopAmt;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const up = {}; for (const r of set) if (r.payment_date && new Date(r.payment_date) >= today) { const d = r.payment_date.slice(0, 10); up[d] = (up[d] || 0) + finSigned(r); }
  const upc = Object.entries(up).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, 6);
  const dd = {}; for (const r of ded) { const k = (r.description || 'Kesinti faturası').replace(/\s*\d[\d./-]*\s*$/, '').slice(0, 60); dd[k] = (dd[k] || 0) + absN((+r.debt || 0) - (+r.credit || 0)); }
  const dds = Object.entries(dd).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const issues = finCheck(set, lines), money = sum(issues.filter((i) => i.diff > 0), (i) => i.diff);
  const fd = (d) => new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });
  box.innerHTML = `<div class="pn-kpis">${kpi('Satış (ekstre)', tl0(gross), sale.length + ' kayıt')}${kpi('Komisyon', tl0(com), gross ? '%' + (com / gross * 100).toFixed(1) + ' ortalama' : '')}${kpi('İade', tl0(retAmt), ret.length + ' kayıt')}${kpi('Kesinti ve stopaj', tl0(dedAmt + stopAmt), 'kargo, hizmet bedeli vb.')}${kpi('Net hakediş', tl0(net), 'son 30 gün')}</div>
  <section class="pn-card"><h2>Kontrol ${issues.length ? `<span class="pn-tag bad">${issues.length} kayıt</span>` : '<span class="pn-tag ok">Sorun yok</span>'}</h2>
  ${issues.length ? `<p class="pn-p">${money > 0 ? `Fazla kesilmiş olabilecek tutar: <b>${tl(money)}</b>. ` : ''}Aşağıdaki kayıtları Trendyol satıcı panelindeki cari hesap ekstresinde kontrol et; haklıysan satıcı destekten itiraz aç.</p>
  <div class="pn-row pn-tools"><span></span><button class="btn sm" type="button" id="hk-csv">İtiraz listesini indir (CSV)</button></div>
  <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Sipariş</th><th>Ürün</th><th>Sorun</th><th class="r">Fark</th></tr></thead><tbody>${issues.slice(0, 200).map((i) => `<tr><td class="nowrap">${esc(i.order || '-')}</td><td>${esc(i.name || i.barcode || '-')}</td><td><b>${esc(i.kind)}</b><small class="pn-sm" style="display:block">${esc(i.note)}</small></td><td class="r">${i.diff != null ? `<b class="${i.diff > 0 ? 'neg' : ''}">${tl(i.diff)}</b>` : '-'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="pn-p">Ekstredeki komisyon oranları siparişlerinle tutuyor ve teslim edilen siparişlerin hakediş kaydı oluşmuş.</p>'}</section>
  <div class="pn-cols"><section class="pn-card"><h2>Yaklaşan ödemeler</h2>${upc.length ? `<ul class="pn-pay">${upc.map(([d, v]) => `<li><span>${fd(d)}</span><b>${tl(v)}</b></li>`).join('')}</ul><p class="pn-sm">Kesinti faturaları ödeme gününde ayrıca düşülür.</p>` : '<p class="pn-p">Vadesi gelecek kayıt görünmüyor.</p>'}
  ${pays.length ? `<h2>Yapılan ödemeler</h2><ul class="pn-pay">${pays.slice(0, 5).map((r) => `<li><span>${fd(r.tx_date)}</span><b>${tl(absN((+r.debt || 0) - (+r.credit || 0)))}</b></li>`).join('')}</ul>` : ''}</section>
  <section class="pn-card"><h2>Kesinti faturaları</h2>${dds.length ? `<ul class="pn-pay">${dds.map(([k, v]) => `<li><span>${esc(k)}</span><b>${tl(v)}</b></li>`).join('')}</ul>` : '<p class="pn-p">Son 30 günde kesinti faturası yok.</p>'}${disc.length ? `<p class="pn-sm">${disc.length} indirim, kupon ya da provizyon kaydı net hakedişe dahil edildi.</p>` : ''}</section></div>
  <p class="pn-sm">Veriler ${esc(ago(S.store.finance_synced_at))} güncellendi. Kayıtlar sipariş teslim edildikten sonra oluşur; bu yüzden son günlerin satışları henüz görünmeyebilir. Calfa'nın kontrolüdür, kesin tutar Trendyol cari hesap ekstresindedir.</p>`;
  $('#hk-csv')?.addEventListener('click', () => csvDl('calfa-hakedis-itiraz.csv', [['Sipariş no', 'Barkod', 'Ürün', 'Sorun', 'Açıklama', 'Beklenen', 'Ekstrede', 'Fark'], ...issues.map((i) => [i.order, i.barcode, i.name, i.kind, i.note, i.expected?.toFixed?.(2) ?? '', i.actual?.toFixed?.(2) ?? '', i.diff?.toFixed?.(2) ?? ''])]));
}

// ---------- Kaçak Avcısı
// Son 30 günün verisinden mağazadan sızan parayı bulur. Her kalem: kesin (itiraz/düzeltme), kontrol (doğrulanmalı), tahmini, sermaye.
const HUNT_ORD = { kesin: 0, duzelt: 1, kontrol: 2, tahmini: 3, sermaye: 4 };
const HUNT_PREV = /kusur|hasar|bozuk|yanl[ıi]ş|eksik|farkl[ıi]|k[üu]ç[üu]k|b[üu]y[üu]k|dar |dar$|bol |bol$|kal[ıi]p|beden|renk/i;
async function huntData() {
  const [vs, lines, st, cl] = await Promise.all([loadVariants(), loadLines(30), q('settlements', '*', (x) => x.gte('tx_date', sinceISO(31)).order('tx_date', { ascending: false }), 10000), loadClaims(30)]);
  return { vs, lines, st, cl };
}
function huntCompute({ vs, lines, st, cl }, now = Date.now()) {
  const vm = vmapOf(vs), out = [];
  const name = (b, n) => n || (vm.get(b) ? vName(vm.get(b)) : b || '-');
  // 1) Hakediş: fazla kesilen komisyon, eksik hakediş kaydı, iadede geri gelmeyen komisyon
  const set = st.filter((r) => r.kind === 'settlement');
  if (set.length) {
    const iss = finCheck(set, lines, now);
    const over = iss.filter((i) => i.diff > 0.5);
    if (over.length) out.push({ id: 'kom', kind: 'kesin', title: 'Fazla kesilen komisyon', amount: over.reduce((t, i) => t + i.diff, 0), why: 'Ekstredeki komisyon, siparişteki orandan ya da tutardan fazla.', fix: 'İtiraz metnini kopyala, Trendyol satıcı panelinde destek talebi aç.', rows: over.map((i) => ({ k: i.order, n: name(i.barcode, i.name), d: i.note, v: i.diff })), claim: true });
    const miss = iss.filter((i) => i.kind === 'Hakediş kaydı yok');
    if (miss.length) out.push({ id: 'hak', kind: 'kontrol', title: 'Hakedişi görünmeyen teslimatlar', amount: miss.reduce((t, i) => { const l = lines.find((x) => x.order_number === i.order); return t + (+i.expected || 0) * (1 - (+(l?.commission ?? 0)) / 100); }, 0), why: 'Teslim edileli 7 günden fazla olmuş ama ekstrede satış kaydı yok. Tutar, komisyon düşülmüş tahmini hakediştir.', fix: 'Cari hesap ekstresinde kontrol et; gerçekten yoksa itiraz et.', rows: miss.map((i) => { const l = lines.find((x) => x.order_number === i.order); return { k: i.order, n: name(i.barcode, i.name), d: i.note, v: (+i.expected || 0) * (1 - (+(l?.commission ?? 0)) / 100) }; }), claim: true });
    const sales = set.filter((r) => r.tx_type === 'Sale');
    const rc = iss.filter((i) => i.kind === 'İadede komisyon geri gelmemiş').map((i) => { const s = sales.find((x) => x.order_number === i.order && x.barcode === i.barcode); return { ...i, diff: absN(s?.commission_amount) }; });
    if (rc.length) out.push({ id: 'irc', kind: 'kesin', title: 'İadede geri gelmeyen komisyon', amount: rc.reduce((t, i) => t + i.diff, 0), why: 'Ürün iade edildi ama satışta kesilen komisyon iade kaydında geri verilmemiş.', fix: 'İtiraz metnini kopyala, destek talebi aç.', rows: rc.map((i) => ({ k: i.order, n: name(i.barcode, i.name), d: i.note, v: i.diff })), claim: true });
    // Aynı gün, aynı açıklama ve aynı tutarla iki kez kesilen fatura
    const ded = st.filter((r) => r.tx_type === 'DeductionInvoices'), seen = new Map(), dup = [];
    for (const r of ded) { const amt = absN((+r.debt || 0) - (+r.credit || 0)); const k = String(r.tx_date).slice(0, 10) + '|' + (r.description || '').replace(/\s*[A-Z]{2,}\d[\w./-]*\s*$/, '') + '|' + amt.toFixed(2); if (seen.has(k)) dup.push({ r, amt }); else seen.set(k, r); }
    if (dup.length) out.push({ id: 'dup', kind: 'kontrol', title: 'İki kez kesilmiş olabilecek faturalar', amount: dup.reduce((t, x) => t + x.amt, 0), why: 'Aynı gün, aynı açıklama ve aynı tutarla birden fazla kesinti faturası var.', fix: 'Fatura numaralarını ekstrede karşılaştır; mükerrerse itiraz et.', rows: dup.map(({ r, amt }) => ({ k: new Date(r.tx_date).toLocaleDateString('tr-TR'), n: r.description || 'Kesinti faturası', d: 'Aynı kesinti ikinci kez görünüyor.', v: amt })), claim: true });
  }
  // 2) Zararına satılan siparişler (maliyeti girilmiş ürünlerde)
  const neg = new Map();
  for (const l of lines) { if (CANCEL.includes(l.status)) continue; const n = lineNet(l, vm); if (n == null || n >= -0.5) continue; const b = neg.get(l.barcode) || { b: l.barcode, n: name(l.barcode, l.product_name), loss: 0, cnt: 0, disc: 0 }; b.loss += -n; b.cnt += l.qty || 1; b.disc += +l.seller_discount || 0; neg.set(l.barcode, b); }
  if (neg.size) { const rs = [...neg.values()].sort((a, b) => b.loss - a.loss); out.push({ id: 'zar', kind: 'duzelt', title: 'Zararına satılan ürünler', amount: rs.reduce((t, r) => t + r.loss, 0), why: 'Komisyon, kargo, KDV ve maliyet düşülünce bu satışlar zarar ettirdi.', fix: 'Fiyatı ya da alt sınırı yükselt, kampanya ve kupondan çıkar.', go: ['#urunler', 'Fiyat ve alt sınır'], rows: rs.map((r) => ({ k: r.cnt + ' adet', n: r.n, d: r.disc > 0 ? `Satıcı indirimi/kupon: ${tl(r.disc)}` : 'Fiyat maliyeti karşılamıyor', v: r.loss })) }); }
  // 3) Önlenebilir iadeler: ürün ya da ilan kaynaklı nedenler, gidiş-dönüş kargo kaybı (tahmini)
  const pv = cl.filter((c) => HUNT_PREV.test((c.reason || '') + ' ' + (c.customer_note || '')));
  if (pv.length) { const by = new Map(); for (const c of pv) { const b = by.get(c.barcode) || { n: name(c.barcode, c.product_name), cnt: 0, loss: 0, r: {} }; b.cnt++; b.loss += 2 * (+(vm.get(c.barcode)?.cargo_cost) || 0); b.r[c.reason || '-'] = (b.r[c.reason || '-'] || 0) + 1; by.set(c.barcode, b); }
    const rs = [...by.values()].sort((a, b) => b.cnt - a.cnt); const tot = rs.reduce((t, r) => t + r.loss, 0);
    out.push({ id: 'iad', kind: 'tahmini', title: 'Önlenebilir iadeler', amount: tot, why: `Beden, renk, kusur gibi ilan ya da ürün kaynaklı ${pv.length} iade. Tutar, ürün kartındaki kargo bedeliyle gidiş-dönüş kargo kaybıdır${tot ? '' : ' (kargo bedeli girilmemiş)'}.`, fix: 'İlanı düzelt: beden tablosu, gerçek renk fotoğrafı, kalite kontrolü.', go: ['#iade', 'İade analizi'], rows: rs.map((r) => ({ k: r.cnt + ' iade', n: r.n, d: Object.entries(r.r).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join(', '), v: r.loss })) }); }
  // 4) Satışı duran ürünler: son 30 günün hızıyla haftalık kaçan kâr (tahmini)
  const sold = new Map(); for (const l of lines) if (!CANCEL.includes(l.status)) { const s = sold.get(l.barcode) || { q: 0, rev: 0, net: 0, known: true }; s.q += l.qty; s.rev += +l.revenue; const n = lineNet(l, vm); if (n == null) s.known = false; else s.net += n; sold.set(l.barcode, s); }
  const stp = vs.filter((v) => sold.has(v.barcode) && (v.on_sale === false || v.stock === 0)).map((v) => { const s = sold.get(v.barcode); return { v, s, wk: (s.known ? s.net : s.rev) / 30 * 7 }; }).filter((x) => x.wk > 0).sort((a, b) => b.wk - a.wk);
  if (stp.length) out.push({ id: 'dur', kind: 'tahmini', title: 'Satışı duran ürünler (haftalık)', amount: stp.reduce((t, x) => t + x.wk, 0), why: 'Son 30 günde satan ama şu an satışta olmayan ya da stoğu biten ürünler. Tutar, bu hızla bir haftada kaçan net kârdır (maliyet yoksa ciro).', fix: 'Stok ekle ya da ürünü yeniden satışa aç.', go: ['#stok', 'Stok tahmini'], rows: stp.map((x) => ({ k: x.s.q + ' adet/30 gün', n: vName(x.v), d: x.v.on_sale === false ? 'Satışta değil' : 'Stok 0', v: x.wk })) });
  // 5) Yavaş dönen stoğa bağlı sermaye (kayıp değil, nakde çevrilebilir)
  const slow = vs.filter((v) => (v.stock || 0) > 0 && +v.cost > 0).map((v) => { const d = (sold.get(v.barcode)?.q || 0) / 30; return { v, left: d ? v.stock / d : Infinity, cap: v.stock * +v.cost }; }).filter((x) => x.left > 90).sort((a, b) => b.cap - a.cap);
  if (slow.length) out.push({ id: 'ser', kind: 'sermaye', title: 'Rafta bekleyen sermaye', amount: slow.reduce((t, x) => t + x.cap, 0), why: 'Bu hızla 90 günden uzun yetecek ya da hiç satmayan stok, maliyet fiyatıyla.', fix: 'Kampanyaya sok, paket yap ya da yeni tedarik siparişini durdur.', go: ['#kampanya', 'Kampanya hesaplayıcı'], rows: slow.map((x) => ({ k: x.v.stock + ' adet', n: vName(x.v), d: x.left === Infinity ? '30 günde hiç satmadı' : `~${Math.round(x.left)} gün yeter`, v: x.cap })) });
  const sum = (k) => out.filter((x) => k.includes(x.kind)).reduce((t, x) => t + x.amount, 0);
  return { items: out.sort((a, b) => HUNT_ORD[a.kind] - HUNT_ORD[b.kind] || b.amount - a.amount), found: sum(['kesin', 'duzelt', 'kontrol']), est: sum(['tahmini']), cap: sum(['sermaye']), hasFin: set.length > 0, hasCost: vs.some((v) => v.cost != null) };
}
const HUNT_TAG = { kesin: ['ok', 'İtiraz edilebilir'], duzelt: ['wait', 'Düzeltilebilir'], kontrol: ['', 'Kontrol et'], tahmini: ['', 'Tahmini'], sermaye: ['', 'Sermaye'] };
function huntClaimText(items) {
  const rows = items.filter((x) => x.claim).flatMap((x) => x.rows.map((r) => `- ${r.k} · ${r.n}: ${x.title.toLocaleLowerCase('tr-TR')}, ${tl(r.v)} (${r.d})`));
  return rows.length ? `Merhaba,\n\nCari hesap ekstremi siparişlerimle karşılaştırdığımda aşağıdaki kayıtlarda fark görüyorum:\n\n${rows.join('\n')}\n\nBu kayıtların kontrol edilmesini ve fark varsa hesabıma yansıtılmasını rica ederim.\n\nTeşekkürler.` : '';
}
async function vKacak() {
  if (needStore()) return;
  view.innerHTML = head('Kaçak Avcısı', 'Son 30 günün siparişlerini, hakediş ekstresini, iadeleri ve stoğu tarar; mağazandan sızan parayı TL olarak bulur ve her biri için ne yapacağını söyler.') + '<div id="kc"><p class="pn-p">Taranıyor…</p></div>';
  bindSync(['orders', 'claims']);
  if (!S.store.connected_at) { $('#kc').innerHTML = noConn(); return; }
  const r = huntCompute(await huntData()), box = $('#kc'); if (!box) return;
  const claim = huntClaimText(r.items);
  box.innerHTML = `<div class="pn-kpis">${kpi('Bulunan para', tl0(r.found), 'itiraz edilecek, düzeltilecek ya da kontrol edilecek')}${kpi('Tahmini kaçan', tl0(r.est), 'önlenebilir iade, duran satış')}${kpi('Rafta bekleyen sermaye', tl0(r.cap), 'nakde çevrilebilir')}</div>
  ${!r.hasFin || !r.hasCost ? `<p class="pn-note">${!r.hasFin ? 'Hakediş ekstresi henüz çekilmedi; komisyon ve kesinti kontrolleri için <a href="#hakedis">Hakediş kontrolü</a>nden güncelle. ' : ''}${!r.hasCost ? 'Ürün maliyetleri girilmemiş; zarar ve sermaye hesabı için <a href="#urunler">maliyetleri gir</a>.' : ''}</p>` : ''}
  ${r.items.length ? r.items.map((x) => `<section class="pn-card"><h2>${esc(x.title)} <span class="pn-tag ${HUNT_TAG[x.kind][0]}">${HUNT_TAG[x.kind][1]}</span> <span class="pn-hunt-amt">${tl0(x.amount)}</span></h2><p class="pn-p">${esc(x.why)} <b>Ne yapmalı:</b> ${esc(x.fix)}${x.go ? ` <a href="${x.go[0]}">${esc(x.go[1])} →</a>` : ''}</p>
    <div class="pn-tbl-w"><table class="pn-tbl"><tbody>${x.rows.slice(0, 15).map((w) => `<tr><td class="nowrap">${esc(w.k)}</td><td>${esc(w.n)}<small class="pn-sm" style="display:block">${esc(w.d)}</small></td><td class="r"><b>${tl(w.v)}</b></td></tr>`).join('')}</tbody></table></div>${x.rows.length > 15 ? `<p class="pn-sm">+${x.rows.length - 15} kayıt daha (CSV'de)</p>` : ''}</section>`).join('')
  : '<div class="pn-empty"><b>Bu dönemde kaçak bulunmadı.</b><span>Komisyonlar tutuyor, zararına satış ve önlenebilir iade görünmüyor.</span></div>'}
  ${claim ? `<section class="pn-card"><h2>Hazır itiraz metni</h2><p class="pn-p">Trendyol satıcı panelinde destek talebi açarken yapıştır. Göndermeden önce kayıtları ekstrede kontrol et.</p><pre class="pn-pre" id="kc-claim">${esc(claim)}</pre><div class="pn-row"><button class="btn pri" type="button" data-copy="kc-claim">Metni kopyala</button></div></section>` : ''}
  <div class="pn-row"><button class="btn" type="button" id="kc-csv">Tüm bulguları indir (CSV)</button></div>
  <p class="pn-sm">Calfa'nın kendi hesabıdır. "İtiraz edilebilir" ve "Kontrol et" tutarları Trendyol'un ekstresiyle doğrulanmalıdır; itirazın sonucunu Trendyol belirler. Tahmini tutarlar son 30 günün hızıyla hesaplanır.</p>`;
  $('#kc-csv').addEventListener('click', () => csvDl(`calfa-kacak-${new Date().toISOString().slice(0, 10)}.csv`, [['Bulgu', 'Tür', 'Kayıt', 'Ürün / açıklama', 'Not', 'Tutar'], ...r.items.flatMap((x) => x.rows.map((w) => [x.title, HUNT_TAG[x.kind][1], w.k, w.n, w.d, w.v.toFixed(2)]))]));
}
async function huntCard(el) {
  if (!el) return; const r = huntCompute(await huntData()); if (!el.isConnected || !r.items.length) return;
  const top = r.items.filter((x) => x.kind !== 'sermaye').slice(0, 3);
  el.innerHTML = `<section class="pn-card pn-hunt"><h2>Kaçak Avcısı <span class="pn-hunt-amt">${tl0(r.found + r.est)}</span></h2><p class="pn-p">Son 30 günde mağazandan sızan para: <b>${tl0(r.found)}</b> itiraz edilecek, düzeltilecek ya da kontrol edilecek; <b>${tl0(r.est)}</b> tahmini kaçan.${r.cap ? ` Ayrıca rafta <b>${tl0(r.cap)}</b> sermaye bekliyor.` : ''}</p>${top.length ? `<ul class="pn-pay">${top.map((x) => `<li><span>${esc(x.title)}</span><b>${tl0(x.amount)}</b></li>`).join('')}</ul>` : ''}<div class="pn-row"><a class="btn pri" href="#kacak">Ayrıntılar ve itiraz metni</a></div></section>`;
}

// ---------- Soru doktoru
// Aynı konu bir ürüne tekrar tekrar soruluyorsa ya da iade nedeni oluyorsa ilanda o bilgi eksiktir.
const DOC_TOPICS = [
  ['beden', 'Beden ve kalıp', /beden|kal[ıi]p|dar m[ıi]|bol m[ıi]|k[üu]ç[üu]k|b[üu]y[üu]k|boy[uü]m|kilom|kilo |numara|tam kal[ıi]p/i, /beden tablosu|kal[ıi]p|ölçü tablosu|manken/i, 'Beden tablosunu cm olarak ekle (göğüs, bel, boy) ve mankenin boyunu, giydiği bedeni yaz.'],
  ['renk', 'Renk', /renk|ton|koyu|açık m[ıi]|fotoğraftaki gibi|solma|soluk/i, /renk|ton/i, 'Gün ışığında çekilmiş gerçek renk fotoğrafı ekle, rengi açıklamada adıyla yaz.'],
  ['malzeme', 'Kumaş ve malzeme', /kuma[şs]|pamuk|keten|polyester|malzeme|terletir|kal[ıi]n m[ıi]|ince mi|i[çc]i/i, /%|pamuk|keten|polyester|malzeme|kuma[şs]/i, 'Kumaş içeriğini yüzde olarak ve kalınlığını yaz.'],
  ['olcu', 'Ölçü ve boyut', /ölçü|ebat|boyut|kaç cm|cm mi|uzunluk|genişlik|yükseklik|santim|litre|kapasite/i, /\d+\s?(cm|mm|m|lt|l)\b|ebat|ölçü/i, 'Ölçüleri cm olarak ve bir ölçü görseliyle ekle.'],
  ['bakim', 'Yıkama ve kullanım', /yıka|ütü|kurutma|makinede|nasıl kullan|bakım|çeker mi|çekme/i, /yıka|ütü|bakım|makine/i, 'Yıkama sıcaklığını, kurutma ve ütü talimatını yaz.'],
  ['kargo', 'Kargo ve teslim', /kargo|ne zaman gelir|teslim|kaç gün|hızlı|bugün/i, /kargo|teslim|gün içinde/i, 'Kargoya veriliş süresini açıklamada belirt.'],
  ['stok', 'Stok ve varyant', /stok|gelecek mi|ne zaman gelecek|tükendi|başka renk|başka beden|var mı/i, null, 'Tükenen varyantlar için stok tahmini sayfasından sipariş ver; sık sorulan varyantı eklemeyi düşün.'],
  ['garanti', 'Garanti ve orijinallik', /garanti|orijinal|faturalı|sahte|ithalat/i, /garanti|orijinal|fatura/i, 'Garanti süresini ve fatura bilgisini yaz.'],
];
const docTopic = (t) => DOC_TOPICS.filter((x) => x[2].test(t || '')).map((x) => x[0]);
function doctorCompute(qs, ps, cl, vs, now = Date.now()) {
  const pm = new Map(ps.map((p) => [p.ext_id, p])), vm = vmapOf(vs), by = new Map();
  const get = (id, name) => { if (!by.has(id)) by.set(id, { id, name: pm.get(id)?.title || name || 'Ürün', t: {} }); return by.get(id); };
  for (const q0 of qs) {
    const id = q0.product_ext_id || q0.product_name; if (!id) continue; const recent = now - new Date(q0.asked_at) <= 30 * DAYMS;
    for (const k of docTopic(q0.text)) { const t = get(id, q0.product_name).t; t[k] = t[k] || { q: 0, q30: 0, q60: 0, r: 0, ex: [] }; t[k].q++; if (recent) t[k].q30++; else if (now - new Date(q0.asked_at) <= 60 * DAYMS) t[k].q60++; if (t[k].ex.length < 2) t[k].ex.push(q0.text); }
  }
  for (const c of cl) {
    const id = vm.get(c.barcode)?.content_id || c.product_name; if (!id) continue;
    for (const k of docTopic((c.reason || '') + ' ' + (c.customer_note || ''))) { const t = get(id, c.product_name).t; t[k] = t[k] || { q: 0, q30: 0, q60: 0, r: 0, ex: [] }; t[k].r++; }
  }
  const rows = [];
  for (const p of by.values()) for (const [k, x] of Object.entries(p.t)) {
    const tp = DOC_TOPICS.find((d) => d[0] === k), desc = (pm.get(p.id)?.title || '') + ' ' + (pm.get(p.id)?.description || '');
    const score = x.q + x.r * 2; if (score < 2) continue;
    rows.push({ pid: p.id, name: p.name, k, label: tp[1], q: x.q, q30: x.q30, q60: x.q60, r: x.r, ex: x.ex, missing: tp[3] ? !tp[3].test(desc) : false, fix: tp[4], score: score * (tp[3] && !tp[3].test(desc) ? 1.5 : 1), inStore: pm.has(p.id) });
  }
  return rows.sort((a, b) => b.score - a.score);
}
async function vDoktor() {
  if (needStore()) return;
  view.innerHTML = head('Soru doktoru', 'Aynı bilgi bir ürüne tekrar tekrar soruluyorsa ya da iade nedeni oluyorsa ilanda eksik demektir. Son 90 günün sorularını ve son 30 günün iadelerini konulara ayırır, ilana ne eklemen gerektiğini söyler.') + '<div id="dk"><p class="pn-p">İnceleniyor…</p></div>';
  bindSync(['questions', 'products', 'claims']);
  const [qs, ps, cl, vs] = await Promise.all([q('questions', 'product_ext_id, product_name, text, asked_at', (x) => x.gte('asked_at', sinceISO(90)), 5000), q('products', 'ext_id, title, description', undefined, 5000), loadClaims(30), loadVariants()]);
  const box = $('#dk'); if (!box) return;
  const rows = doctorCompute(qs, ps, cl, vs);
  if (!rows.length) { box.innerHTML = `<div class="pn-empty"><b>Tekrar eden bir eksik görünmüyor.</b><span>${qs.length ? 'Sorular dağınık; aynı konu bir ürüne en az iki kez sorulunca burada görünür.' : 'Henüz soru yok.'}</span></div>`; return; }
  const miss = rows.filter((r) => r.missing).length;
  box.innerHTML = `<div class="pn-kpis">${kpi('Tekrar eden konu', rows.length, 'ürün × konu')}${kpi('İlanda eksik', miss, 'açıklamada hiç geçmiyor')}${kpi('İlgili iade', rows.reduce((t, r) => t + r.r, 0), 'son 30 gün')}</div>
  <section class="pn-card"><h2>Reçeteler</h2><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th>Konu</th><th class="r">Soru</th><th class="r">İade</th><th>Ne eklemeli</th><th></th></tr></thead><tbody>
  ${rows.slice(0, 40).map((r, i) => `<tr><td>${esc(r.name)}</td><td><b>${esc(r.label)}</b>${r.missing ? ' <span class="pn-tag bad">İlanda yok</span>' : ''}${r.ex.length ? `<small class="pn-sm" style="display:block">"${esc(r.ex[0].slice(0, 80))}"</small>` : ''}</td><td class="r">${r.q}${r.q60 || r.q30 ? `<small class="pn-sm" style="display:block">${r.q30} son 30 gün · ${r.q60} önceki</small>` : ''}</td><td class="r">${r.r || '-'}</td><td>${esc(r.fix)}</td><td>${r.inStore ? `<a class="btn sm" href="#ilan" data-dk="${i}">İlan yazarına aktar</a>` : ''}</td></tr>`).join('')}</tbody></table></div>
  <p class="pn-sm">"Son 30 gün · önceki" sayıları ilanı düzelttikten sonra soruların azalıp azalmadığını gösterir. Konular anahtar kelimeyle ayrılır; Calfa'nın tahminidir.</p></section>`;
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-dk]'); if (!b) return; const r = rows[+b.dataset.dk]; S.carry = { product: r.pid, note: (`Müşteriler "${r.label}" konusunu ${r.q} kez sordu${r.r ? `, ${r.r} iade bu nedenle` : ''}. ${r.fix} Bu bilgiyi açıklamaya doğal biçimde ekle; bilmediğin ölçüyü uydurma, yer tutucu bırak.`).slice(0, 500) }; });
}

// ---------- Ya şöyle olursa? (kâr simülatörü)
// Son 30 günün gerçek satışlarını değiştirilmiş koşullarla yeniden hesaplar. Hesap koddadır; metin sadece alanları doldurur.
function simParse(t) {
  const o = {};
  for (const part of (t || '').toLocaleLowerCase('tr-TR').replace(/(\d),(\d)/g, '$1.$2').split(/\s+ve\s+|,|;|\s+ama\s+|\s+ile\s+/)) Object.assign(o, simClause(part));
  return o;
}
function simClause(s) {
  const o = {};
  const num = (re) => { const m = s.match(re); return m ? parseFloat(m[1]) : null; };
  const up = (re) => re.test(s);
  let v;
  if ((v = num(/kargo[^0-9%]*?(\d+(?:\.\d+)?)\s*(?:tl|lira)?/)) != null) o.cargo = up(/kargo[^.]*?(düş|azal|ucuzla|indir)/) ? -v : v;
  if ((v = num(/komisyon[^0-9]*?(\d+(?:\.\d+)?)/)) != null) o.com = up(/komisyon[^.]*?(düş|azal|indir)/) ? -v : v;
  if ((v = num(/maliyet[^0-9%]*?%?\s*(\d+(?:\.\d+)?)/)) != null) o.cost = up(/maliyet[^.]*?(düş|azal|ucuzla)/) ? -v : v;
  if ((v = num(/%\s*(\d+(?:\.\d+)?)\s*(?:indirim|ucuz)/) ?? num(/(\d+(?:\.\d+)?)\s*%?\s*indirim/)) != null) o.price = -v;
  else if ((v = num(/%\s*(\d+(?:\.\d+)?)\s*zam/) ?? num(/(\d+(?:\.\d+)?)\s*%?\s*zam/) ?? num(/(?:fiyat|zam)[^0-9]*?%?\s*(\d+(?:\.\d+)?)/)) != null) o.price = up(/fiyat[^.]*?(düş|azal|indir)/) ? -v : v;
  if ((v = num(/(?:satış|adet|sipariş)[^0-9]*?%?\s*(\d+(?:\.\d+)?)/)) != null) o.vol = up(/(satış|adet|sipariş)[^.]*?(düş|azal)/) ? -v : v;
  return o;
}
function simRun(lines, vm, sc) {
  const ok = lines.filter((l) => !CANCEL.includes(l.status)), by = new Map(); let base = 0, next = 0, rev0 = 0, rev1 = 0, known = 0;
  for (const l of ok) {
    const v = vm.get(l.barcode); if (!v || v.cost == null) continue; known++;
    const qn = l.qty || 1, unit = +l.revenue / qn, c = +(l.commission ?? v.commission ?? 0), vat = +(l.vat_rate ?? v.vat_rate ?? 20), g = +(v.cargo_cost ?? 0), o = +(v.other_cost ?? 0), cost = +v.cost;
    const a = profit({ price: unit, cost, commission: c, vat, cargo: g, other: o }).net * qn;
    const p1 = unit * (1 + (sc.price || 0) / 100), q1 = qn * (1 + (sc.vol || 0) / 100);
    const b = profit({ price: p1, cost: cost * (1 + (sc.cost || 0) / 100), commission: Math.max(0, c + (sc.com || 0)), vat, cargo: Math.max(0, g + (sc.cargo || 0)), other: o }).net * q1;
    base += a; next += b; rev0 += +l.revenue; rev1 += p1 * q1;
    const r = by.get(l.barcode) || { name: vName(v), a: 0, b: 0 }; r.a += a; r.b += b; by.set(l.barcode, r);
  }
  const rows = [...by.values()].map((r) => ({ ...r, d: r.b - r.a })).sort((x, y) => x.d - y.d);
  return { base, next, rev0, rev1, rows, flip: rows.filter((r) => r.a >= 0 && r.b < 0), known, total: ok.length };
}
async function vSimule() {
  if (needStore()) return;
  const P = [['Kargo 10 TL artarsa', { cargo: 10 }], ['Komisyon 2 puan artarsa', { com: 2 }], ['Her şeye %10 indirim', { price: -10 }], ['%10 indirim, satış %30 artarsa', { price: -10, vol: 30 }], ['Maliyet %15 artarsa', { cost: 15 }], ['%5 zam, satış %10 düşerse', { price: 5, vol: -10 }]];
  view.innerHTML = head('Ya şöyle olursa?', 'Bir değişikliğin aylık net kârına etkisini son 30 günün gerçek satışlarıyla hesaplar. Düz Türkçe yaz ya da alanları doldur.') + `<section class="pn-card"><form id="f-sim" class="pn-form"><label>Soru<input name="t" placeholder="Örnek: kargo 8 TL artarsa ve %10 indirim yaparsam ne olur?"></label>
  <div class="pn-row" style="flex-wrap:wrap">${P.map(([t], i) => `<button class="btn sm" type="button" data-sp="${i}">${esc(t)}</button>`).join('')}</div>
  <div class="pn-grid">${[['price', 'Fiyat değişimi (%)'], ['vol', 'Satış adedi değişimi (%)'], ['cargo', 'Kargo değişimi (TL/adet)'], ['com', 'Komisyon değişimi (puan)'], ['cost', 'Maliyet değişimi (%)']].map(([k, t]) => `<label>${t}<input class="pn-num" name="${k}" inputmode="decimal" placeholder="0"></label>`).join('')}</div>
  <button class="btn pri" type="submit">Hesapla</button></form></section><div id="sim"></div>`;
  bindSync(['orders']);
  if (!S.store.connected_at) { $('#sim').innerHTML = noConn(); return; }
  const [vs, lines] = await Promise.all([loadVariants(), loadLines(30)]); const vm = vmapOf(vs), f = $('#f-sim'); if (!f) return;
  const fill = (o) => { for (const k of ['price', 'vol', 'cargo', 'com', 'cost']) f[k].value = o[k] != null ? fmtIn(o[k]) : ''; };
  const run = () => {
    const sc = {}; for (const k of ['price', 'vol', 'cargo', 'com', 'cost']) { const n = numIn(f[k].value); if (n) sc[k] = n; }
    const r = simRun(lines, vm, sc), d = r.next - r.base, box = $('#sim'); if (!box) return;
    if (!r.known) { box.innerHTML = '<div class="pn-empty"><b>Maliyet girilmiş ürünün satışı yok.</b><span><a href="#urunler">Ürünler ve maliyet</a> sayfasından maliyetleri gir.</span></div>'; return; }
    box.innerHTML = `<div class="pn-kpis">${kpi('Şu anki net kâr (30 gün)', tl0(r.base))}${kpi('Değişiklikten sonra', tl0(r.next), (d >= 0 ? '+' : '') + tl0(d))}${kpi('Ciro', tl0(r.rev1), (r.rev1 - r.rev0 >= 0 ? '+' : '') + tl0(r.rev1 - r.rev0))}${kpi('Zarara geçen ürün', r.flip.length)}</div>
    <section class="pn-card"><h2>En çok etkilenen ürünler</h2><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Şu an</th><th class="r">Sonra</th><th class="r">Fark</th></tr></thead><tbody>${r.rows.slice(0, 15).map((x) => `<tr><td>${esc(x.name)}${x.a >= 0 && x.b < 0 ? ' <span class="pn-tag bad">Zarara geçer</span>' : ''}</td><td class="r">${tl0(x.a)}</td><td class="r"><b class="${x.b < 0 ? 'neg' : ''}">${tl0(x.b)}</b></td><td class="r">${tl0(x.d)}</td></tr>`).join('')}</tbody></table></div>
    <p class="pn-sm">Maliyeti girilmiş ${r.known} satış satırı üzerinden (toplam ${r.total}). Satış adedi değişimi senin tahminindir; Calfa talebi tahmin etmez. KDV ve komisyon Kâr hesabındaki formülle hesaplanır.</p></section>`;
  };
  f.addEventListener('submit', (e) => { e.preventDefault(); const o = simParse(f.t.value); if (f.t.value.trim() && !Object.keys(o).length) toast('Sorudan bir değişiklik çıkaramadım; alanları doldur.', true); else if (f.t.value.trim()) fill(o); run(); });
  view.querySelectorAll('[data-sp]').forEach((b) => b.addEventListener('click', () => { const [t, o] = P[+b.dataset.sp]; f.t.value = t; fill(o); run(); }));
}

// ---------- Onay kutusu
// Calfa'nın önerdiği işler tek listede: soru cevabı, zarar eden ürüne fiyat, itiraz, uyarı, hatırlatma, tedarik.
// "Sonra" denen kart 24 saat gizlenir; sık ertelenen türler listenin sonuna iner.
const ONAY_KEY = () => 'calfa-onay-' + S.store.id;
const onayMem = () => { try { return JSON.parse(localStorage.getItem(ONAY_KEY()) || '{}'); } catch (_) { return {}; } };
const onaySave = (m) => { try { localStorage.setItem(ONAY_KEY(), JSON.stringify(m)); } catch (_) {} };
const priceUp = (x) => Math.ceil(x) - 0.1 < x ? Math.ceil(x) + 0.9 : Math.ceil(x) - 0.1;
const onayLoads = new Map();
function loadOnayItems(store) {
  if (!onayLoads.has(store)) {
    onayLoads.set(store, onayItems(store).finally(() => onayLoads.delete(store)));
  }
  return onayLoads.get(store);
}
async function onayItems(store) {
  const [qs, al, rm, hd] = await Promise.all([
    q('questions', 'id, text, product_name, asked_at, status, drafts(id, body, confidence, created_at)', (x) => x.in('status', ['drafted', 'needs_review']).order('asked_at'), 100),
    q('alerts', '*', (x) => x.is('read_at', null).order('created_at', { ascending: false }), 30),
    q('reminders', '*', (x) => x.is('done_at', null).lte('due_at', new Date(Date.now() + DAYMS).toISOString()), 30),
    huntData()]);
  if (S.store !== store) return [];
  const out = [], now = Date.now();
  for (const x of qs) { const d = (x.drafts || []).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]; if (!d?.body) continue; const h = (now - new Date(x.asked_at)) / 3600000;
    out.push({ key: 'q' + x.id, kind: 'soru', tag: 'Soru cevabı', urgent: h > 8, title: x.product_name || 'Müşteri sorusu', body: `"${x.text}"`, prop: d.body, sub: `${Math.floor(h)} saat önce soruldu · 12 saat sınırına ${Math.max(0, Math.ceil(12 - h))} saat`, ok: 'Cevabı gönder', can: canAnswer(), run: async () => { const { data, error } = await sb.functions.invoke('answer-question', { body: { draft_id: d.id, text: d.body } }); if (error || !data?.ok) throw new Error(await fnErr(error, data)); return 'Cevap Trendyol\'a gönderildi.'; } }); }
  const r = huntCompute(hd), vm = vmapOf(hd.vs);
  const zar = r.items.find((x) => x.id === 'zar');
  if (zar) for (const [b, v] of vm) { const p = vProfit(v); if (!p || p.net >= 0 || !(+v.sale_price > 0)) continue; const i = { price: +v.sale_price, cost: +v.cost, commission: +v.commission, vat: +(v.vat_rate ?? 20), cargo: +(v.cargo_cost ?? 0), other: +(v.other_cost ?? 0) };
    const t0 = priceFor(0.05, i); if (!t0) continue; const to = priceUp(Math.max(t0, +v.min_price || 0));
    out.push({ key: 'p' + b + to, kind: 'fiyat', tag: 'Fiyat', urgent: true, title: vName(v), body: `Şu an ${tl(+v.sale_price)}, her satışta ${tl(-p.net)} zarar.`, prop: `Yeni fiyat ${tl(to)} (yaklaşık %5 net marj). Komisyon, kargo ve KDV dahil.`, ok: 'Fiyatı gönder', can: canWrite(), run: async (btn) => { await sendPrices([{ barcode: b, price: to }], btn); return null; } }); }
  const claim = huntClaimText(r.items);
  if (claim) { const amt = r.items.filter((x) => x.claim).reduce((t, x) => t + x.amount, 0); out.push({ key: 'c' + Math.round(amt), kind: 'itiraz', tag: 'İtiraz', urgent: amt > 100, title: 'Hakediş itirazı', body: `Ekstrede ${tl(amt)} tutarında fark var (Kaçak Avcısı).`, prop: claim.split('\n').slice(4, 7).join('\n') + (claim.split('\n').length > 8 ? '\n…' : ''), ok: 'Metni kopyala', can: true, run: async () => { await navigator.clipboard.writeText(claim).catch(() => {}); open('https://partner.trendyol.com', '_blank', 'noopener'); return 'İtiraz metni kopyalandı; Trendyol satıcı panelinde destek talebine yapıştır.'; } }); }
  const sk = r.items.find((x) => x.id === 'dur');
  if (sk) for (const w of sk.rows.slice(0, 5)) out.push({ key: 'd' + w.n, kind: 'stok', tag: 'Stok', urgent: false, title: w.n, body: `${w.d}. Son 30 günde ${w.k} sattı.`, prop: `Haftada yaklaşık ${tl0(w.v)} kaçıyor. Stok ekle ya da satışa aç.`, ok: 'Stok tahminine git', can: true, run: async () => { location.hash = '#stok'; return null; } });
  for (const x of rm) out.push({ key: 'r' + x.id, kind: 'hatirlatma', tag: 'Hatırlatma', urgent: new Date(x.due_at) < now, title: x.title, body: x.note || 'Zamanı geldi.', prop: new Date(x.due_at).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), ok: 'Yapıldı', can: canWrite(), run: async () => { const { error } = await sb.from('reminders').update({ done_at: new Date().toISOString() }).eq('id', x.id); if (error) throw error; return 'Hatırlatma kapatıldı.'; } });
  for (const x of al) out.push({ key: 'a' + x.id, kind: 'uyari', tag: 'Uyarı', urgent: false, title: x.title, body: x.body || '', prop: '', ok: 'Gördüm', can: true, run: async () => { const { error } = await sb.from('alerts').update({ read_at: new Date().toISOString() }).eq('id', x.id); if (error) throw error; badge(); return null; } });
  const m = onayMem(), skips = m.skips || {}, until = m.until || {};
  return out.filter((x) => !(until[x.key] > now)).sort((a, b) => (b.urgent - a.urgent) || ((skips[a.kind] || 0) - (skips[b.kind] || 0)));
}
async function vOnay() {
  if (needStore()) return;
  view.innerHTML = head('Onay kutusu', 'Calfa\'nın önerdiği işler tek listede. Sağa kaydır ya da "Onayla"ya bas: Calfa yapar. Sola kaydır ya da "Sonra": kart yarına kadar gizlenir.') + '<div id="on"><p class="pn-p">Hazırlanıyor…</p></div>';
  if (!S.store.connected_at) { $('#on').innerHTML = noConn(); return; }
  const store = S.store;
  const box = $('#on');
  let items;
  try {
    items = await loadOnayItems(store);
  } catch {
    if (box.isConnected) box.textContent = 'Öneriler yüklenemedi. Yeniden denemek için sayfayı yenile.';
    return;
  }
  if (!box.isConnected || S.store !== store) return;
  let done = 0;
  const draw = () => {
    if (!box.isConnected || S.store !== store) return;
    const x = items[0]; onayBadge(items.length);
    if (!x) { box.innerHTML = `<div class="pn-empty"><b>Hepsi tamam.</b><span>${done ? `Bu oturumda ${done} işi bitirdin. ` : ''}Yeni öneri gelince burada görünür.</span></div>`; return; }
    box.innerHTML = `<p class="pn-sm">${items.length} öneri bekliyor${done ? ` · ${done} tamamlandı` : ''}</p>
    <article class="pn-card pn-swipe" id="on-c" tabindex="0" aria-label="Öneri kartı"><p><span class="pn-tag ${x.urgent ? 'bad' : ''}">${esc(x.tag)}</span>${x.urgent ? ' <span class="pn-tag wait">Acil</span>' : ''}</p><h2>${esc(x.title)}</h2><p class="pn-p">${esc(x.body)}</p>${x.prop ? `<div class="pn-pre">${esc(x.prop)}</div>` : ''}${x.sub ? `<p class="pn-sm">${esc(x.sub)}</p>` : ''}
    <div class="pn-row"><button class="btn" type="button" id="on-no">Sonra</button>${x.can ? `<button class="btn pri" type="button" id="on-ok">${esc(x.ok)}</button>` : '<span class="pn-sm">Bu işlem için yetkin yok.</span>'}</div></article>
    ${items.length > 1 ? `<p class="pn-sm">Sıradaki: ${esc(items[1].tag)} · ${esc(items[1].title)}</p>` : ''}`;
    const c = $('#on-c'), ok = $('#on-ok'), no = $('#on-no');
    const skip = () => { const m = onayMem(); m.until = m.until || {}; m.skips = m.skips || {}; m.until[x.key] = Date.now() + DAYMS; m.skips[x.kind] = (m.skips[x.kind] || 0) + 1; onaySave(m); items.shift(); draw(); };
    const go = async () => { if (!ok || ok.disabled) return; ok.disabled = true; try { const msg = await x.run(ok); if (msg) toast(msg); const m = onayMem(); if (m.skips?.[x.kind]) { m.skips[x.kind] = Math.max(0, m.skips[x.kind] - 1); onaySave(m); } done++; items.shift(); draw(); } catch (e) { ok.disabled = false; toast(e.message || 'Yapılamadı.', true); } };
    no.addEventListener('click', skip); ok?.addEventListener('click', go);
    let x0 = null; c.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; x0 = e.clientX; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (x0 == null) return; const dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 30}deg)`; c.classList.toggle('yes', dx > 60); c.classList.toggle('nope', dx < -60); });
    c.addEventListener('pointerup', (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; c.style.transform = ''; c.classList.remove('yes', 'nope'); if (dx > 100 && ok) go(); else if (dx < -100) skip(); });
    c.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(); if (e.key === 'ArrowLeft') skip(); });
  };
  draw();
}
function onayBadge(count) {
  const badge = $('#pn-on');
  if (!badge) return;
  badge.hidden = !count;
  badge.textContent = count || '';
  badge.setAttribute('aria-label', count ? `${count} öneri bekliyor` : '');
}

async function refreshOnayBadge() {
  const store = S.store;
  onayBadge(0);
  if (!store?.connected_at) return;
  try {
    const items = await loadOnayItems(store);
    if (S.store === store) onayBadge(items.length);
  } catch {
    // Liste açılamazsa rozet gizli kalır.
  }
}

// ---------- İade Kalkanı
// Paketleme anı telefon kamerasıyla, ekrana sipariş numarası ve saat yazılarak kaydedilir. Video cihazda kalır (indirilir);
// Calfa'ya sadece parmak izi (SHA-256), süre ve zaman yazılır. Şüpheli iadede itiraz metni bu kayıtla hazırlanır.
const KALKAN_SUS = /boş|bos kutu|eksik|yanlış|yanlis|farklı ürün|kullanılmış|kullanilmis|kırık|kirik|hasar|bozuk|parça/i;
const sha256hex = async (blob) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('');
async function vKalkan() {
  if (needStore()) return;
  view.innerHTML = head('İade Kalkanı', 'Paketlerken 10-30 saniyelik video çek: ekrana sipariş numarası, tarih ve saat yazılır. Boş kutu, yanlış ya da kullanılmış ürün iadesi gelirse kanıtın ve itiraz metnin hazır olur.') +
  `<section class="pn-card"><h2>Paketle ve kaydet</h2>${canAnswer() ? `<form class="pn-row" id="f-kk" style="flex-wrap:wrap"><input name="ref" required maxlength="60" placeholder="Sipariş ya da paket numarası" aria-label="Sipariş ya da paket numarası" style="min-width:220px"><button class="btn" type="button" id="kk-scan">Barkod okut</button><button class="btn pri" type="submit" id="kk-go">Kaydı başlat</button></form>
  <div id="kk-cam" hidden><video id="kk-v" playsinline muted style="display:none"></video><canvas id="kk-c" style="width:100%;max-width:480px;border-radius:12px;background:#111"></canvas><div class="pn-row"><button class="btn pri" type="button" id="kk-stop">Kaydı bitir</button><span class="pn-sm" id="kk-t"></span></div></div>
  <p class="pn-sm">Video telefonuna indirilir, Calfa'ya yüklenmez (adres etiketi görünebilir). Videoyu silme; itirazda bu dosyayı eklersin. Kayıt en fazla 30 saniye.</p>` : '<p class="pn-p">Kayıt için cevap yetkisi gerekir.</p>'}</section><div id="kk"><p class="pn-p">Yükleniyor…</p></div>`;
  const [pp, cl, lines] = await Promise.all([q('pack_proofs', '*', (x) => x.order('recorded_at', { ascending: false }), 500), loadClaims(30), loadLines(30)]);
  const box = $('#kk'); if (!box) return;
  const byOrd = new Map(pp.filter((p) => p.order_number).map((p) => [p.order_number, p]));
  const rows = cl.map((c) => ({ c, p: byOrd.get(c.order_number), sus: KALKAN_SUS.test((c.reason || '') + ' ' + (c.customer_note || '')) })).sort((a, b) => (b.sus - a.sus) || (!!b.p - !!a.p));
  const txt = (r) => `Merhaba,\n\n${r.c.order_number} numaralı siparişin iadesinde gelen ürün gönderdiğimiz ürünle uyuşmuyor (iade nedeni: ${r.c.reason || '-'}${r.c.customer_note ? '; müşteri notu: ' + r.c.customer_note : ''}).\n\n${r.p ? `Paketleme anını kayıt altına aldık: ${new Date(r.p.recorded_at).toLocaleString('tr-TR')} tarihli, ${fmtIn(+r.p.seconds)} saniyelik video ("${r.p.file_name}"). Videoda ürün, paket ve sipariş numarası görünmektedir. Dosyanın SHA-256 parmak izi: ${r.p.sha256}. Video ektedir.` : 'Ürünü eksiksiz ve kusursuz gönderdik.'}\n\nİadenin incelenmesini ve ürün bedelinin hesabıma yansıtılmamasını rica ederim.\n\nTeşekkürler.`;
  box.innerHTML = `<div class="pn-kpis">${kpi('Paketleme kaydı', pp.length, 'toplam')}${kpi('Kanıtlı iade', rows.filter((r) => r.p).length, 'son 30 gün')}${kpi('Şüpheli iade', rows.filter((r) => r.sus).length, 'boş, eksik, yanlış, hasarlı')}</div>
  <section class="pn-card"><h2>İadeler ve kanıtlar</h2>${rows.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Sipariş</th><th>Ürün ve neden</th><th>Kanıt</th><th></th></tr></thead><tbody>${rows.slice(0, 50).map((r, i) => `<tr><td class="nowrap">${esc(r.c.order_number || '-')}</td><td>${esc(r.c.product_name || '-')}<small class="pn-sm" style="display:block">${esc(r.c.reason || '-')}${r.sus ? ' · <b>şüpheli</b>' : ''}</small></td><td>${r.p ? `<span class="pn-tag ok">Video var</span><small class="pn-sm" style="display:block">${esc(new Date(r.p.recorded_at).toLocaleDateString('tr-TR'))}</small>` : '<span class="pn-tag">Yok</span>'}</td><td>${r.sus || r.p ? `<button class="btn sm" type="button" data-kk="${i}">İtiraz metni</button>` : ''}</td></tr>`).join('')}</tbody></table></div><div id="kk-txt"></div>` : '<p class="pn-p">Son 30 günde iade yok.</p>'}</section>
  <section class="pn-card"><h2>Son paketleme kayıtları</h2>${pp.length ? `<ul class="pn-pay">${pp.slice(0, 15).map((p) => `<li><span>${esc(p.order_number || p.ref)} · ${esc(new Date(p.recorded_at).toLocaleString('tr-TR'))}</span><b>${fmtIn(+p.seconds)} sn</b></li>`).join('')}</ul>` : '<p class="pn-p">Henüz kayıt yok. İlk paketi kaydet.</p>'}</section>`;
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-kk]'); if (!b) return; const r = rows[+b.dataset.kk]; $('#kk-txt').innerHTML = `<h3>${esc(r.c.order_number)} için itiraz metni</h3><pre class="pn-pre" id="kk-pre">${esc(txt(r))}</pre><div class="pn-row"><button class="btn pri" type="button" data-copy="kk-pre">Metni kopyala</button></div><p class="pn-sm">Trendyol satıcı panelinde iade itirazı açarken yapıştır${r.p ? ' ve telefonundaki videoyu ekle' : ''}. Kararı Trendyol verir.</p>`; });
  const f = $('#f-kk'); if (!f) return;
  let stream = null, rec = null, timer = null, raf = 0, scanning = false;
  const stopAll = () => { cancelAnimationFrame(raf); clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); stream = null; scanning = false; const c = $('#kk-cam'); if (c) c.hidden = true; };
  const cam = async () => { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }); const v = $('#kk-v'); v.srcObject = stream; await v.play(); $('#kk-cam').hidden = false; return v; };
  const paint = (v, label) => { const c = $('#kk-c'); if (!c) return; const g = c.getContext('2d'); c.width = v.videoWidth || 640; c.height = v.videoHeight || 480; const loop = () => { if (!stream) return; g.drawImage(v, 0, 0, c.width, c.height); if (label) { const s = Math.max(16, c.width / 32); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, c.height - s * 2.2, c.width, s * 2.2); g.fillStyle = '#fff'; g.font = `600 ${s}px system-ui,sans-serif`; g.fillText(`${label} · ${new Date().toLocaleString('tr-TR')} · Calfa`, s * 0.6, c.height - s * 0.75); } raf = requestAnimationFrame(loop); }; loop(); return c; };
  $('#kk-scan').addEventListener('click', async () => {
    if (!('BarcodeDetector' in window)) return toast('Bu tarayıcı barkod okumayı desteklemiyor; numarayı elle yaz.', true);
    try { const v = await cam(); paint(v, ''); scanning = true; const det = new BarcodeDetector(); $('#kk-t').textContent = 'Barkodu kameraya göster…';
      while (scanning) { const r = await det.detect(v).catch(() => []); if (r[0]?.rawValue) { f.ref.value = r[0].rawValue.slice(0, 60); toast('Okundu: ' + f.ref.value); break; } await new Promise((ok) => setTimeout(ok, 300)); }
    } catch (e) { toast('Kamera açılamadı: ' + e.message, true); } stopAll();
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); if (rec) return; const ref = f.ref.value.trim(); const l = lines.find((x) => x.order_number === ref || x.package_id === ref); const ord = l?.order_number || null;
    try { const v = await cam(); const c = paint(v, 'Sipariş ' + (ord || ref)); const mt = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((m) => window.MediaRecorder?.isTypeSupported?.(m)); if (!mt) throw new Error('Bu tarayıcı video kaydını desteklemiyor.');
      const parts = [], t0 = Date.now(); rec = new MediaRecorder(c.captureStream(15), { mimeType: mt, videoBitsPerSecond: 1500000 }); rec.ondataavailable = (ev) => ev.data.size && parts.push(ev.data);
      rec.onstop = async () => { const sec = (Date.now() - t0) / 1000; stopAll(); rec = null; const blob = new Blob(parts, { type: mt.split(';')[0] }), ext = mt.includes('mp4') ? 'mp4' : 'webm';
        const name = `calfa-paket-${(ord || ref).replace(/[^\w-]/g, '')}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.${ext}`;
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove();
        const { error } = await sb.from('pack_proofs').insert({ store_id: S.store.id, ref, order_number: ord, file_name: name, sha256: await sha256hex(blob), bytes: blob.size, seconds: Math.round(sec * 10) / 10 });
        if (error) return toast('Video indirildi ama kayıt yazılamadı: ' + error.message, true);
        toast(`Kaydedildi${ord ? '' : ' (sipariş eşleşmedi, numara olduğu gibi saklandı)'}. Videoyu silme.`); vKalkan(); };
      rec.start(1000); $('#kk-go').disabled = true; timer = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); $('#kk-t').textContent = `Kaydediliyor: ${s} sn`; if (s >= 30) rec?.stop(); }, 500);
    } catch (err) { stopAll(); rec = null; toast('Kayıt başlatılamadı: ' + err.message, true); }
  });
  $('#kk-stop').addEventListener('click', () => { if (rec) rec.stop(); else stopAll(); });
}

// ---------- Fotoğraftan yayına
// Fotoğraf + maliyet → yapay zekâ ilan taslağı (başlık, açıklama, kategori, özellikler) ve hedef marja göre fiyat.
const shrinkImg = (file, max = 1024) => new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.85).split(',')[1]); }; im.onerror = () => no(new Error('Fotoğraf açılamadı.')); im.src = u; });
async function vYeni() {
  if (needStore()) return;
  const vs = await loadVariants(); const avg = (k, d) => { const a = vs.map((v) => +v[k]).filter((x) => x > 0); return a.length ? Math.round(a.reduce((t, x) => t + x, 0) / a.length * 10) / 10 : d; };
  view.innerHTML = head('Fotoğraftan yayına', 'Ürünün fotoğrafını çek, maliyetini yaz. Calfa başlığı, açıklamayı, kategori özelliklerini ve hedef kârına göre fiyatı hazırlar; beyaz fon görseli Stüdyo\'da çıkar.') +
  `<section class="pn-card"><form class="pn-form" id="f-yn"><label class="pn-drop">Fotoğraf çek ya da seç<input type="file" name="f" accept="image/jpeg,image/png,image/webp" capture="environment" required></label><img id="yn-pv" alt="" hidden style="max-width:220px;border-radius:12px">
  <label>Bildiklerin (isteğe bağlı)<textarea name="note" rows="2" maxlength="500" placeholder="Örnek: Marka Örnek, %100 pamuk, 50x90 cm, 4'lü set"></textarea></label>
  <div class="pn-grid"><label>Maliyet (TL, KDV dahil)<input class="pn-num" name="cost" inputmode="decimal" required></label><label>Komisyon (%)<input class="pn-num" name="com" inputmode="decimal" value="${fmtIn(avg('commission', 20))}"></label><label>Kargo (TL)<input class="pn-num" name="cargo" inputmode="decimal" value="${fmtIn(avg('cargo_cost', 45))}"></label><label>KDV (%)<input class="pn-num" name="vat" inputmode="decimal" value="20"></label><label>Hedef net marj (%)<input class="pn-num" name="m" inputmode="decimal" value="15"></label></div>
  <button class="btn pri" type="submit">İlanı hazırla</button><p class="pn-sm">Fotoğraf küçültülüp yapay zekâya gönderilir, Calfa'da saklanmaz. Günlük yapay zekâ sınırından düşer.</p></form></section><div id="yn"></div>`;
  const f = $('#f-yn'); let file = null;
  f.f.addEventListener('change', () => { file = f.f.files[0] || null; const pv = $('#yn-pv'); if (file) { pv.src = URL.createObjectURL(file); pv.hidden = false; } });
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); if (!file) return toast('Önce fotoğraf seç.', true);
    const cost = numIn(f.cost.value); if (!(cost > 0)) return toast('Maliyeti yaz.', true);
    const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Hazırlanıyor… (20-40 sn)';
    try {
      const image = await shrinkImg(file);
      const { data, error } = await sb.functions.invoke('ai-photo', { body: { store_id: S.store.id, image, mime: 'image/jpeg', note: f.note.value } });
      if (error || !data?.ok) throw new Error(await fnErr(error, data));
      const r = data.result, i = { cost, commission: numIn(f.com.value) ?? 20, vat: numIn(f.vat.value) ?? 20, cargo: numIn(f.cargo.value) ?? 0, other: 0 };
      const p0 = priceFor((numIn(f.m.value) ?? 15) / 100, i), price = p0 ? priceUp(p0) : null, pr = price ? profit({ ...i, price }) : null;
      $('#yn').innerHTML = `<section class="pn-card"><h2>İlan taslağı</h2>
      ${r.verify.length ? `<div class="pn-note"><b>Göndermeden önce kontrol et:</b><ul class="pn-list">${r.verify.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <form class="pn-form" id="f-yd"><label>Başlık <small class="pn-sm" id="yd-n"></small><input name="t" maxlength="100" value="${esc(r.title)}"></label><label>Kategori<input name="c" value="${esc(r.category)}"></label><label>Açıklama<textarea name="d" rows="9">${esc(r.description)}</textarea></label>
      <h3>Özellikler</h3><div class="pn-grid">${r.attributes.map((a, k) => `<label>${esc(a.name)}<input name="a${k}" value="${esc(a.value)}" ${a.value === '?' ? 'class="bad"' : ''}></label>`).join('')}</div>
      <h3>Fiyat</h3><p class="pn-p">${price ? `Önerilen satış fiyatı <b>${tl(price)}</b>: komisyon ${tl(pr.kom)}, kargo ${tl(i.cargo)}, KDV farkı ${tl(pr.vatDue)} düşülünce net kâr <b>${tl(pr.net)}</b> (marj ${pct(pr.margin)}). Başabaş fiyatı ${tl(pr.breakeven)}.` : 'Bu maliyet ve komisyonla hedef marja ulaşılamıyor; hedefi düşür.'}</p>
      ${r.keywords.length ? `<p class="pn-sm">Arama ifadeleri: ${r.keywords.map(esc).join(', ')}</p>` : ''}${r.photo_tips.length ? `<p class="pn-sm">Görsel önerileri: ${r.photo_tips.map(esc).join(' · ')}</p>` : ''}
      <div class="pn-row" style="flex-wrap:wrap"><button class="btn pri" type="button" id="yd-cp">Başlık ve açıklamayı kopyala</button><button class="btn" type="button" id="yd-st">Beyaz fon görseli (Stüdyo)</button><button class="btn" type="button" id="yd-csv">Taslağı indir (CSV)</button><a class="btn" href="https://partner.trendyol.com" target="_blank" rel="noopener">Trendyol satıcı paneli</a></div>
      <p class="pn-sm">Ürünü Trendyol satıcı panelinden "Ürün ekle" ile oluştur ve bu alanları yapıştır. Trendyol'a doğrudan gönderme, kategori özelliklerinin Trendyol listesiyle eşleştirilmesi gerektiği için sonraki adımda gelecek.</p></form></section>`;
      const g = $('#f-yd'), n = () => { $('#yd-n').textContent = `(${g.t.value.length}/100)`; }; g.t.addEventListener('input', n); n();
      const attrs = () => r.attributes.map((a, k) => [a.name, g['a' + k].value]);
      $('#yd-cp').addEventListener('click', async () => { try { await navigator.clipboard.writeText(`${g.t.value}\n\n${g.d.value}\n\n${attrs().map(([k, v]) => `${k}: ${v}`).join('\n')}`); toast('Kopyalandı.'); } catch (_) { toast('Kopyalanamadı.', true); } });
      $('#yd-csv').addEventListener('click', () => csvDl(`calfa-yeni-ilan-${new Date().toISOString().slice(0, 10)}.csv`, [['Alan', 'Değer'], ['Başlık', g.t.value], ['Kategori', g.c.value], ['Açıklama', g.d.value], ['Satış fiyatı', price ? price.toFixed(2) : ''], ['Maliyet', cost.toFixed(2)], ...attrs()]));
      $('#yd-st').addEventListener('click', () => { S.stFiles = [file]; location.hash = '#studyo'; });
    } catch (err) { toast(err.message || 'Hazırlanamadı.', true); }
    b.disabled = false; b.textContent = 'İlanı hazırla';
  });
}

// ---------- Yapay zekâ vitrini: ilanın makinece okunabilirlik puanı
// Trendyol'un kişiselleştirilmiş araması ve sohbet botlarının ürün önerileri eksiksiz, ölçülü, net ilanları öne çıkarır.
function vitrinScore(p, qn = 0) {
  const t = p.title || '', d = p.description || '', at = p.attributes && typeof p.attributes === 'object' ? Object.keys(p.attributes).length : 0, all = t + ' ' + d;
  const checks = [
    ['Başlık uzunluğu', t.length >= 40 && t.length <= 100, 10, `Başlık ${t.length} karakter; 40-100 arası olmalı.`],
    ['Başlıkta büyük harf yığını yok', !/[A-ZÇĞİÖŞÜ]{6,}/.test(t), 5, 'Başlıktaki tamamı büyük harf kelimeleri düzelt.'],
    ['Marka', !!p.brand, 10, 'Marka bilgisi eksik.'],
    ['Kategori', !!p.category, 5, 'Kategori bilgisi gelmedi; ürünleri güncelle.'],
    ['Açıklama uzunluğu', d.length >= 300, 15, `Açıklama ${d.length} karakter; en az 300 karakter olmalı.`],
    ['Maddeli yapı', /(^|\n)\s*[-•*]\s/.test(d), 5, 'Açıklamaya madde işaretli özellik listesi ekle.'],
    ['Ölçü bilgisi', /\d+\s?(cm|mm|m|lt|ml|gr|g|kg)\b|\d+\s?x\s?\d+/i.test(all), 15, 'Ölçü, hacim ya da ağırlığı sayıyla yaz (cm, ml, gr).'],
    ['Malzeme', /%\s?\d+|\d+\s?%|pamuk|keten|polyester|deri|ahşap|çelik|cam|seramik|plastik|silikon|yün|viskon|akrilik|alüminyum/i.test(all), 10, 'Malzemeyi (ve varsa yüzdesini) yaz.'],
    ['Kullanım ve bakım', /yıka|bakım|temizle|kullanım|ütü|bulaşık makinesi/i.test(d), 5, 'Kullanım ya da bakım talimatı ekle.'],
    ['Özellik alanları', at >= 5, 10, `Trendyol özellik alanlarından ${at} tanesi dolu; en az 5 olmalı.`],
    ['Görsel', !!p.image, 5, 'Ürün görseli bulunamadı.'],
    ['Soru yükü', qn < 3, 5, `Son 90 günde ${qn} soru; ilanda cevabı olmayan bilgiler var (Soru doktoru).`],
  ];
  const score = checks.reduce((s, c) => s + (c[1] ? c[2] : 0), 0);
  return { score, miss: checks.filter((c) => !c[1]).map((c) => ({ name: c[0], tip: c[3], w: c[2] })).sort((a, b) => b.w - a.w) };
}
async function vVitrin() {
  if (needStore()) return;
  view.innerHTML = head('Yapay zekâ vitrini', 'Her ilana 100 üzerinden okunabilirlik puanı verir. Trendyol\'un kişiselleştirilmiş araması ve sohbet botlarının ürün önerileri eksiksiz, ölçülü ve net ilanları öne çıkarır.') + '<div id="vt"><p class="pn-p">Puanlanıyor…</p></div>';
  bindSync(['products']);
  const [ps, qs] = await Promise.all([q('products', 'ext_id, title, description, brand, category, image, attributes', undefined, 5000), q('questions', 'product_ext_id', (x) => x.gte('asked_at', sinceISO(90)), 5000)]);
  const box = $('#vt'); if (!box) return;
  if (!ps.length) { box.innerHTML = '<div class="pn-empty"><b>Ürün yok.</b><span>"Trendyol\'dan güncelle" ile ürünleri çek.</span></div>'; return; }
  const qc = {}; for (const x of qs) if (x.product_ext_id) qc[x.product_ext_id] = (qc[x.product_ext_id] || 0) + 1;
  const rows = ps.map((p) => ({ p, ...vitrinScore(p, qc[p.ext_id] || 0) })).sort((a, b) => a.score - b.score);
  const avg = Math.round(rows.reduce((t, r) => t + r.score, 0) / rows.length), low = rows.filter((r) => r.score < 60).length;
  const common = {}; for (const r of rows) for (const m of r.miss) common[m.name] = (common[m.name] || 0) + 1;
  box.innerHTML = `<div class="pn-kpis">${kpi('Ortalama puan', avg + '/100')}${kpi('Zayıf ilan', low, '60 puanın altında')}${kpi('İlan', rows.length)}</div>
  <section class="pn-card"><h2>En sık eksikler</h2><ul class="pn-pay">${Object.entries(common).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `<li><span>${esc(k)}</span><b>${v} ilan</b></li>`).join('')}</ul></section>
  <section class="pn-card"><h2>İlanlar (en zayıftan)</h2><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>İlan</th><th class="r">Puan</th><th>İlk düzeltilecek</th><th></th></tr></thead><tbody>${rows.slice(0, 60).map((r, i) => `<tr><td>${esc(r.p.title)}</td><td class="r"><span class="pn-score ${r.score >= 80 ? 'ok' : r.score >= 60 ? 'wait' : 'bad'}">${r.score}</span></td><td>${r.miss.slice(0, 2).map((m) => esc(m.tip)).join('<br>') || 'Eksik yok'}</td><td>${r.miss.length ? `<a class="btn sm" href="#ilan" data-vt="${i}">İlan yazarı</a>` : ''}</td></tr>`).join('')}</tbody></table></div><p class="pn-sm">Calfa'nın kendi ölçütleridir; Trendyol'un sıralama formülü açık değildir.</p></section>`;
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-vt]'); if (!b) return; const r = rows[+b.dataset.vt]; S.carry = { product: r.p.ext_id, note: ('Eksikler: ' + r.miss.map((m) => m.tip).join(' ') + ' Bilmediğin bilgiyi uydurma, yer tutucu bırak.').slice(0, 500) }; });
}

// ---------- Satışlar ve kâr
// Kategori ve marka bazında ciro ve net kâr
async function catReport(box, vs, lines) {
  const ps = await q('products', 'ext_id, category, brand', undefined, 5000), pm = new Map(ps.map((p) => [p.ext_id, p])), vm = vmapOf(vs);
  const key = (k) => (l) => pm.get(vm.get(l.barcode)?.content_id)?.[k] || 'Bilinmiyor';
  const grp = (f) => { const g = new Map(); for (const l of lines) { const k = f(l); if (!g.has(k)) g.set(k, []); g.get(k).push(l); } return [...g].map(([k, ls]) => ({ k, ...aggregate(ls, vm) })).filter((r) => r.rev > 0).sort((x, y) => y.rev - x.rev); };
  const tbl = (t, rows) => rows.length ? `<h3>${t}</h3><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>${t}</th><th class="r">Ciro</th><th class="r">Adet</th><th class="r">Net kâr</th><th class="r">Marj</th></tr></thead><tbody>${rows.slice(0, 15).map((r) => `<tr><td>${esc(r.k)}</td><td class="r">${tl0(r.rev)}</td><td class="r">${r.units}</td><td class="r">${r.netCover ? `<b class="${r.net < 0 ? 'neg' : ''}">${tl0(r.net)}</b>${r.netCover < 0.95 ? ' <small class="pn-sm">kısmi</small>' : ''}` : '-'}</td><td class="r">${r.netCover ? pct(r.net / (r.rev * r.netCover)) : '-'}</td></tr>`).join('')}</tbody></table></div>` : '';
  const c = grp(key('category')), b = grp(key('brand'));
  if (!box.isConnected || (c.length < 2 && b.length < 2)) return;
  box.insertAdjacentHTML('beforeend', `<section class="pn-card"><h2>Kategori ve marka kârlılığı</h2>${c.length > 1 ? tbl('Kategori', c) : ''}${b.length > 1 ? tbl('Marka', b) : ''}<p class="pn-sm">"kısmi": o grupta maliyeti girilmemiş ürün var; marj sadece maliyeti bilinen satışlardan hesaplandı.</p></section>`);
}
async function vSatis() {
  if (needStore()) return;
  S.per = S.per || 30;
  view.innerHTML = head('Satışlar ve kâr', 'İptal ve iadeler hariç. Net kâr, "Ürünler ve kâr" sayfasında girdiğin maliyetlerle hesaplanır; Trendyol son 30 günün siparişlerini paylaşıyor.', '<button class="btn" id="b-csv" type="button">Muhasebe dosyası (CSV)</button>') +
    `<div class="pn-tabs" role="tablist">${[[7, 'Son 7 gün'], [14, 'Son 14 gün'], [30, 'Son 30 gün']].map(([d, t]) => `<button role="tab" type="button" data-per="${d}" aria-selected="${S.per === d}">${t}</button>`).join('')}</div><div id="st"><p class="pn-p">Yükleniyor…</p></div><div id="st-man"></div>`;
  bindSync(['orders', 'claims']);
  for (const b of view.querySelectorAll('[data-per]')) b.addEventListener('click', () => { S.per = +b.dataset.per; vSatis(); });
  manualSales($('#st-man'), S.per);
  if (!S.store.connected_at) { $('#st').innerHTML = noConn(); return; }
  const [vs, lines] = await Promise.all([loadVariants(), loadLines(S.per)]);
  const box = $('#st'); if (!box) return;
  $('#b-csv').addEventListener('click', () => csvDl(`calfa-siparisler-${new Date().toISOString().slice(0, 10)}.csv`, [['Tarih', 'Sipariş no', 'Paket', 'Durum', 'Barkod', 'Ürün', 'Adet', 'Brüt', 'Satıcı indirimi', 'Gelir', 'Komisyon %', 'KDV %', 'Kargo firması'],
    ...lines.map((l) => [new Date(l.order_date).toLocaleString('tr-TR'), l.order_number, l.package_id, l.status, l.barcode, l.product_name, l.qty, l.gross, l.seller_discount, l.revenue, l.commission, l.vat_rate, l.cargo_provider])]));
  if (!lines.length) { box.innerHTML = `<div class="pn-empty"><b>Bu dönemde sipariş yok.</b><span>${S.store.orders_synced_at ? 'Siparişler ' + esc(ago(S.store.orders_synced_at)) + ' güncellendi.' : '"Trendyol\'dan güncelle" ile siparişleri çek.'}</span></div>`; return; }
  const a = aggregate(lines, vmapOf(vs));
  catReport(box, vs, lines).catch(() => {});
  box.innerHTML = `<div class="pn-kpis">${kpi('Ciro', tl0(a.rev))}${kpi('Tahmini net kâr', a.netCover ? tl0(a.net) : '-', a.netCover && a.netCover < 0.99 ? `cironun %${Math.round(a.netCover * 100)}'i için (maliyeti eksik ürünler var)` : a.netCover ? 'marj %' + (a.net / a.rev * 100).toFixed(1) : 'maliyet gir')}${kpi('Sipariş / adet', a.orders + ' / ' + a.units)}${kpi('İptal / iade satırı', a.cancelled)}</div>
  <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Adet</th><th class="r">Ciro</th><th class="r">Net kâr</th><th class="r">Marj</th></tr></thead><tbody>${a.rows.map((r) => `<tr><td>${esc(r.name)}<small class="pn-sm" style="display:block">${esc(r.barcode)}</small></td><td class="r">${r.units}</td><td class="r">${tl(r.rev)}</td><td class="r">${r.known ? `<b class="${r.net < 0 ? 'neg' : ''}">${tl(r.net)}</b>` : '<a href="#urunler" class="pn-sm">Maliyet gir</a>'}</td><td class="r">${r.known && r.rev ? pct(r.net / r.rev) : '-'}</td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- Stok tahmini
// Elle eklenen satışlar: pazaryeri API'sinden gelmeyen kanallar (kendi siten, Instagram, mağaza, başka pazaryeri)
async function manualSales(el, per) {
  if (!el) return;
  const [ms, vs] = await Promise.all([q('manual_sales', '*', (x) => x.gte('sold_on', sinceISO(per).slice(0, 10)).order('sold_on', { ascending: false }), 2000), S.store.connected_at ? loadVariants() : []]);
  if (!el.isConnected) return;
  const net = (m) => m.unit_cost == null ? null : profit({ price: +m.unit_price, cost: +m.unit_cost, commission: +m.fee_pct, vat: +m.vat_rate, cargo: +m.cargo, other: 0 }).net * m.qty;
  const rev = ms.reduce((a, m) => a + m.qty * +m.unit_price, 0), kn = ms.filter((m) => m.unit_cost != null), nt = kn.reduce((a, m) => a + net(m), 0);
  const today = new Date().toISOString().slice(0, 10);
  el.innerHTML = `<section class="pn-card"><h2>Diğer kanallardaki satışlar</h2><p class="pn-p">Trendyol dışında sattıklarını (kendi siten, Instagram, mağazan, başka pazaryeri) elle ekle; kârı aynı formülle hesaplanır.</p>
  ${ms.length ? `<div class="pn-kpis">${kpi('Ciro', tl0(rev))}${kpi('Tahmini net kâr', kn.length ? tl0(nt) : '-', kn.length < ms.length ? `${ms.length - kn.length} satırda maliyet yok` : '')}${kpi('Satış satırı', ms.length)}</div>` : ''}
  ${canWrite() ? `<form class="pn-form pn-calc" id="f-ms"><div class="pn-grid">
    <label>Tarih<input type="date" name="d" value="${today}" required></label><label>Kanal<input name="ch" maxlength="40" value="Kendi sitem" list="ms-ch"><datalist id="ms-ch"><option>Kendi sitem</option><option>Instagram</option><option>Mağaza</option><option>Hepsiburada</option><option>n11</option><option>Amazon</option></datalist></label>
    <label>Ürün<select name="b"><option value="">Listede yok, adını yaz</option>${vs.map((v) => `<option value="${esc(v.barcode)}">${esc(vName(v))}</option>`).join('')}</select></label>
    <label>Ürün adı<input name="n" maxlength="200" placeholder="Ürün seçtiysen boş bırak"></label>
    <label>Adet<input name="q" inputmode="numeric" value="1" required></label><label>Birim satış fiyatı (KDV dahil)<input name="p" inputmode="decimal" required></label>
    <label>Birim maliyet<input name="c" inputmode="decimal" placeholder="Ürün seçtiysen otomatik"></label><label>Kargo (satır başına)<input name="g" inputmode="decimal" value="0"></label>
    <label>Komisyon / ödeme ücreti (%)<input name="f" inputmode="decimal" value="0"></label><label>KDV (%)<input name="v" inputmode="decimal" value="20"></label></div>
    <div class="pn-row"><button class="btn pri" type="submit">Satışı ekle</button></div></form>` : ''}
  ${ms.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Tarih</th><th>Kanal</th><th>Ürün</th><th class="r">Adet</th><th class="r">Ciro</th><th class="r">Net kâr</th><th></th></tr></thead><tbody>${ms.map((m) => { const n = net(m); return `<tr data-mid="${esc(m.id)}"><td class="nowrap">${new Date(m.sold_on).toLocaleDateString('tr-TR')}</td><td>${esc(m.channel)}</td><td>${esc(m.name)}</td><td class="r">${m.qty}</td><td class="r">${tl(m.qty * +m.unit_price)}</td><td class="r">${n == null ? '-' : `<b class="${n < 0 ? 'neg' : ''}">${tl(n)}</b>`}</td><td class="r">${canWrite() ? '<button class="btn sm danger" type="button" data-mdel>Sil</button>' : ''}</td></tr>`; }).join('')}</tbody></table></div>` : ''}</section>`;
  const f = el.querySelector('#f-ms');
  f?.b.addEventListener('change', () => { const v = vs.find((x) => x.barcode === f.b.value); if (v) { if (v.cost != null) f.c.value = fmtIn(v.cost); if (v.sale_price) f.p.value = fmtIn(v.sale_price); if (v.vat_rate != null) f.v.value = fmtIn(v.vat_rate); } });
  f?.addEventListener('submit', async (e) => {
    e.preventDefault(); const v = vs.find((x) => x.barcode === f.b.value), qn = parseInt(f.q.value, 10), p = numIn(f.p.value), c = f.c.value.trim() ? numIn(f.c.value) : null;
    if (!qn || qn < 1 || p == null || p < 0) return toast('Adet ve fiyatı doğru gir.', true);
    if (!v && !f.n.value.trim()) return toast('Ürün seç ya da adını yaz.', true);
    const { error } = await sb.from('manual_sales').insert({ store_id: S.store.id, sold_on: f.d.value, channel: f.ch.value.trim() || 'Diğer', name: v ? vName(v) : f.n.value.trim(), barcode: v?.barcode || null, qty: qn, unit_price: p, unit_cost: c, cargo: numIn(f.g.value) || 0, fee_pct: numIn(f.f.value) || 0, vat_rate: numIn(f.v.value) ?? 20 });
    if (error) return toast('Eklenemedi: ' + error.message, true);
    toast('Satış eklendi.'); manualSales(el, per);
  });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-mdel]'); if (!b) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Emin misin?'; return; }
    const { error } = await sb.from('manual_sales').delete().eq('id', b.closest('[data-mid]').dataset.mid);
    if (error) return toast(error.message, true); b.closest('tr').remove();
  });
}

async function vStok() {
  if (needStore()) return;
  S.lead = S.lead || 7;
  view.innerHTML = head('Stok tahmini', 'Son satış hızına göre her ürünün kaç gün yeteceği ve ne zaman sipariş vermen gerektiği.') + `<div class="pn-row"><label class="pn-inl">Tedarik süresi <input id="lead" class="pn-num" inputmode="numeric" value="${S.lead}"> gün</label><a class="btn sm" href="#depo">Akıllı Stok Dağıtımı →</a><button class="btn sm" type="button" id="b-ord">Sipariş listesini indir</button><button class="btn" type="button" id="b-ordmsg">Tedarikçiye mesaj</button></div><div id="sk"><p class="pn-p">Yükleniyor…</p></div><div id="sk-slow"></div>`;
  bindSync(['products', 'orders']);
  if (!S.store.connected_at) { $('#sk').innerHTML = noConn(); return; }
  const [vs, lines, sups, sit] = await Promise.all([loadVariants(), loadLines(30), q('suppliers', 'id, name, phone, email, lead_days, note', (x) => x.order('name'), 200), q('supplier_items', 'barcode, supplier_id', undefined, 5000)]);
  const box = $('#sk'); if (!box) return;
  const supOf = new Map(sit.map((x) => [x.barcode, x.supplier_id])), supM = new Map(sups.map((x) => [x.id, x]));
  const sold = {}, sold7 = {}, wk = Date.now() - 7 * DAYMS;
  for (const l of lines) if (!CANCEL.includes(l.status)) { sold[l.barcode] = (sold[l.barcode] || 0) + l.qty; if (new Date(l.order_date) >= wk) sold7[l.barcode] = (sold7[l.barcode] || 0) + l.qty; }
  const draw = () => {
    const lead0 = Math.max(1, Math.min(120, parseInt($('#lead').value, 10) || 7)); S.lead = lead0;
    const rows = vs.filter((v) => v.on_sale !== false || (sold[v.barcode] || 0) > 0).map((v) => {
      // Son 7 günün hızı ile 30 günün hızının ortalaması: yeni hızlanan ya da yavaşlayan ürünü daha çabuk yakalar.
      const sp = supM.get(supOf.get(v.barcode)), lead = sp?.lead_days || lead0;
      const d30 = (sold[v.barcode] || 0) / 30, d7 = (sold7[v.barcode] || 0) / 7, d = (d30 + d7) / 2, left = d ? (v.stock ?? 0) / d : Infinity;
      const need = d ? Math.max(0, Math.ceil(d * (lead + 14) - (v.stock ?? 0))) : 0;
      const gap = d ? Math.max(0, lead - left) : 0, risk = gap * d * +(v.sale_price || 0);
      return { v, sp, lead, d, trend: d30 && d7 > d30 * 1.3 ? 'up' : d30 && d7 < d30 * 0.7 ? 'down' : '', left, need, risk, st: v.stock === 0 ? 'bad' : left <= lead ? 'bad' : left <= lead + 7 ? 'wait' : 'ok' };
    }).sort((a, b) => a.left - b.left);
    S.ordList = rows.filter((r) => r.need > 0);
    const slow = rows.filter((r) => (r.v.stock ?? 0) > 0 && r.left > 90).map((r) => ({ ...r, cap: (r.v.stock || 0) * (+r.v.cost || 0) })).sort((a, b) => b.cap - a.cap);
    const capSum = slow.reduce((t, r) => t + r.cap, 0);
    setTimeout(() => { const el = $('#sk-slow'); if (!el) return; el.innerHTML = slow.length ? `<section class="pn-card"><h2>Yavaş dönen stok <span class="pn-tag wait">${slow.length} ürün</span></h2><p class="pn-p">Bu hızla 90 günden uzun yetecek ya da hiç satmayan ürünler.${capSum ? ` Maliyeti girilmiş olanlarda bağlı sermaye: <b>${tl0(capSum)}</b>.` : ''} Bunları kampanyaya sokmak, paket yapmak ya da tedarik siparişini durdurmak nakit açar.</p>
      <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Stok</th><th class="r">Yeter</th><th class="r">Bağlı sermaye</th></tr></thead><tbody>${slow.slice(0, 20).map((r) => `<tr><td>${esc(vName(r.v))}</td><td class="r">${r.v.stock}</td><td class="r">${r.left === Infinity ? 'Satış yok' : Math.floor(r.left) + ' gün'}</td><td class="r">${r.cap ? tl0(r.cap) : '-'}</td></tr>`).join('')}</tbody></table></div><div class="pn-row"><a class="btn sm" href="#kampanya">Kampanya hesaplayıcıda dene</a></div></section>` : ''; });
    const risk = rows.reduce((a, r) => a + r.risk, 0), soon = rows.filter((r) => r.st === 'bad').length;
    box.innerHTML = rows.length ? `<div class="pn-kpis">${kpi('Sipariş vermen gereken', S.ordList.length + ' ürün')}${kpi('Tedarik süresinde biten', soon + ' ürün', '', soon ? 'warn' : '')}${kpi('Kaçabilecek ciro', tl0(risk), 'şimdi sipariş versen bile', risk ? 'warn' : '')}</div><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Stok</th><th class="r">Günlük satış</th><th class="r">Yeter</th><th class="r">Önerilen sipariş</th>${sups.length ? '<th>Tedarikçi</th>' : ''}</tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(vName(r.v))}</td><td class="r">${r.v.stock ?? '-'}</td><td class="r">${r.d.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}${r.trend ? ` <span class="${r.trend}" title="${r.trend === 'up' ? 'Son 7 günde hızlandı' : 'Son 7 günde yavaşladı'}">${r.trend === 'up' ? '▲' : '▼'}</span>` : ''}</td><td class="r"><span class="pn-tag ${r.st}">${r.v.stock === 0 ? 'Bitti' : r.left === Infinity ? 'Satış yok' : Math.floor(r.left) + ' gün'}</span></td><td class="r">${r.need ? `<b>${r.need} adet</b>` : '<span class="pn-sm">Gerek yok</span>'}</td>${sups.length ? `<td>${canWrite() ? `<select data-sup="${esc(r.v.barcode)}" aria-label="Tedarikçi"><option value="">-</option>${sups.map((x) => `<option value="${x.id}" ${r.sp?.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : esc(r.sp?.name || '-')}</td>` : ''}</tr>`).join('')}</tbody></table></div><p class="pn-sm">Günlük satış: son 7 gün ile son 30 günün ortalaması (▲ hızlandı, ▼ yavaşladı). Önerilen sipariş: tedarik süresi + 14 günlük satışı karşılayacak miktar. Kaçabilecek ciro: stok, yeni sipariş gelmeden biterse satılamayacak tahmini tutar.</p>` : '<div class="pn-empty"><b>Ürün yok.</b></div>';
  };
  $('#lead').addEventListener('input', draw); draw();
  box.addEventListener('change', async (e) => {
    const sel = e.target.closest('[data-sup]'); if (!sel) return; const bc = sel.dataset.sup;
    const { error } = sel.value ? await sb.from('supplier_items').upsert({ store_id: S.store.id, barcode: bc, supplier_id: sel.value }) : await sb.from('supplier_items').delete().eq('store_id', S.store.id).eq('barcode', bc);
    if (error) return toast('Kaydedilemedi: ' + error.message, true);
    if (sel.value) supOf.set(bc, sel.value); else supOf.delete(bc); toast('Tedarikçi kaydedildi.'); draw();
  });
  supBox(sups);
  $('#b-ordmsg').addEventListener('click', () => {
    if (!S.ordList?.length) return toast('Şu an sipariş vermen gereken ürün yok.');
    const groups = new Map(); for (const r of S.ordList) { const k = r.sp?.id || ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
    const box = $('#ord-msg') || Object.assign(document.createElement('section'), { id: 'ord-msg', className: 'pn-card' }); $('#sk').before(box);
    box.innerHTML = '<h2>Tedarikçi mesajları</h2>' + [...groups].map(([k, rs], i) => {
      const sp = supM.get(k), txt = `Merhaba${sp ? ' ' + sp.name : ''}, ${S.store.name} için sipariş vermek istiyorum:\n${rs.slice(0, 40).map((r) => `• ${vName(r.v)} (${r.v.barcode}): ${r.need} adet`).join('\n')}\nTeslim tarihini ve fiyatı iletebilir misiniz? Teşekkürler.`;
      const ph = waPhone(sp?.phone);
      return `<h3>${sp ? esc(sp.name) : 'Tedarikçisi seçilmemiş ürünler'}</h3><p class="pn-res pn-desc" id="om-${i}">${esc(txt)}</p><div class="pn-row"><button class="btn sm" type="button" data-copy="om-${i}">Kopyala</button><a class="btn sm pri" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(txt)}">WhatsApp'ta aç</a>${sp?.email ? `<a class="btn sm" href="mailto:${esc(sp.email)}?subject=${encodeURIComponent('Sipariş: ' + S.store.name)}&body=${encodeURIComponent(txt)}">E-postayla gönder</a>` : ''}</div>`;
    }).join('') + '<p class="pn-sm">Adetler tedarik süresi + 14 günlük satışa göre önerilir; göndermeden önce düzenle. Mesajı sen gönderirsin.</p>';
  });
  $('#b-ord').addEventListener('click', () => { if (!S.ordList?.length) return toast('Şu an sipariş vermen gereken ürün yok.'); csvDl('calfa-tedarik-siparisi.csv', [['Barkod', 'Ürün', 'Stok', 'Önerilen adet'], ...S.ordList.map((r) => [r.v.barcode, vName(r.v), r.v.stock, r.need])]); });
}

// Türkiye numarasını wa.me biçimine çevirir (0532... → 90532...). Numara yoksa boş döner, WhatsApp kişi seçtirir.
function waPhone(p) { let d = String(p || '').replace(/\D/g, ''); if (!d) return ''; if (d.startsWith('0')) d = '90' + d.slice(1); else if (d.length === 10 && d.startsWith('5')) d = '90' + d; return d; }
function supBox(sups) {
  const el = Object.assign(document.createElement('section'), { className: 'pn-card', id: 'sup' }); $('#sup')?.remove(); view.append(el);
  el.innerHTML = `<h2>Tedarikçiler</h2><p class="pn-p">Tedarikçini ve teslim süresini bir kez yaz, tablodan ürünlerine ata. Calfa o ürünlerde onun süresini kullanır ve sipariş mesajını ona göre ayırır.</p>
  ${canWrite() ? `<form class="pn-form pn-grid" id="f-sup"><label>Ad<input name="name" required minlength="2" maxlength="80" placeholder="Örnek: Ege Tekstil"></label><label>Telefon<input name="phone" inputmode="tel" maxlength="20" placeholder="Örnek: 0532 000 00 00"></label><label>E-posta<input name="email" type="email" maxlength="120"></label><label>Teslim süresi (gün)<input name="lead" inputmode="numeric" placeholder="Örnek: 10"></label><button class="btn pri" type="submit">Ekle</button></form>` : ''}
  ${sups.length ? `<ul class="pn-list">${sups.map((x) => `<li><b>${esc(x.name)}</b>${x.phone ? ' · ' + esc(x.phone) : ''}${x.email ? ' · ' + esc(x.email) : ''}${x.lead_days ? ' · ' + x.lead_days + ' gün' : ''} ${canWrite() ? `<button class="btn sm" type="button" data-sdel="${x.id}">Sil</button>` : ''}</li>`).join('')}</ul>` : '<p class="pn-sm">Henüz tedarikçi yok.</p>'}`;
  $('#f-sup')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, ld = parseInt(f.lead.value, 10);
    const row = { store_id: S.store.id, name: f.name.value.trim(), phone: f.phone.value.trim() || null, email: f.email.value.trim() || null, lead_days: ld >= 1 && ld <= 120 ? ld : null };
    const { error } = await sb.from('suppliers').insert(row);
    if (error) return toast('Kaydedilemedi: ' + (/phone/.test(error.message) ? 'telefon numarası geçersiz.' : error.message), true);
    toast('Tedarikçi eklendi.'); vStok();
  });
  el.addEventListener('click', async (e) => { const b = e.target.closest('[data-sdel]'); if (!b) return; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Emin misin? Tekrar bas'; return; } const { error } = await sb.from('suppliers').delete().eq('id', b.dataset.sdel); if (error) return toast(error.message, true); vStok(); });
}

// ---------- Fiyat alarmı (buybox)
async function sendPrices(changes, btn, isUndo = false) {
  btn.disabled = true; const t = btn.textContent; btn.textContent = 'Gönderiliyor…';
  const vs0 = await loadVariants(), prev = changes.map((c) => ({ barcode: c.barcode, price: +(vs0.find((v) => v.barcode === c.barcode)?.sale_price) })).filter((x) => x.price > 0);
  const { data, error } = await sb.functions.invoke('price-update', { body: { store_id: S.store.id, action: 'send', changes } });
  if (error || !data?.ok) {
    btn.disabled = false; btn.textContent = t;
    let msg = await fnErr(error, data); try { const b = await error?.context?.json?.(); if (b?.problems) msg += ' ' + b.problems.slice(0, 3).join(' · '); } catch (_) {}
    return toast(msg, true);
  }
  btn.textContent = 'Trendyol işliyor…'; toast(`${data.count} değişiklik Trendyol'a gönderildi. Sonuç birkaç saniye içinde gelir.`);
  for (let i = 0; i < 6; i++) {
    await new Promise((r) => setTimeout(r, 4000));
    const { data: c } = await sb.functions.invoke('price-update', { body: { store_id: S.store.id, action: 'check', job_id: data.job_id } });
    if (c?.status && c.status !== 'sent') {
      if (c.status !== 'failed') S.undo = isUndo ? null : { prev, at: Date.now(), store: S.store.id };
      toast(c.status === 'done' ? 'Trendyol değişiklikleri onayladı.' : `Bazı ürünler güncellenemedi: ${(c.failed || []).map((f) => f.barcode + ' ' + (f.reasons || []).join(', ')).join(' · ')}`, c.status !== 'done');
      await loadVariants(true); route(); return;
    }
  }
  S.undo = isUndo ? null : { prev, at: Date.now(), store: S.store.id };
  toast('Trendyol hâlâ işliyor. Birkaç dakika sonra "Trendyol\'dan güncelle" ile kontrol et.'); btn.textContent = t;
}
// Son fiyat gönderimini 30 dakika içinde tek tıkla geri al
function undoBar() {
  const u = S.undo; if (!u || u.store !== S.store.id || Date.now() - u.at > 30 * 60000 || !u.prev.length) return '';
  return `<div class="pn-row pn-tools" id="undo"><span class="pn-sm">${u.prev.length} ürünün fiyatını az önce değiştirdin.</span><button class="btn" type="button" id="b-undo">Geri al (eski fiyatlara dön)</button></div>`;
}
function bindUndo() {
  $('#b-undo')?.addEventListener('click', (e) => {
    const b = e.target; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Eski fiyatlar gönderilsin mi? Tekrar bas'; return; }
    sendPrices(S.undo.prev, b, true);
  });
}
async function vFiyat() {
  if (needStore()) return;
  view.innerHTML = head('Fiyat alarmı', 'Buybox kimde, fiyatın kaç TL farklı ve taban fiyatına göre ne kadar inebilirsin. Taban fiyatın altında hiçbir fiyat gönderilmez.', '<button class="btn" type="button" id="b-low">İndirim kaydı (CSV)</button>') + '<div id="fy"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['products', 'buybox']);
  if (!S.store.connected_at) { $('#fy').innerHTML = noConn(); return; }
  const [vs, bb, lo] = await Promise.all([loadVariants(), q('buybox', '*'), low30()]);
  const box = $('#fy'); if (!box) return;
  $('#b-low')?.addEventListener('click', () => csvDl('calfa-indirim-kaydi.csv', [['Barkod', 'Ürün', 'Şu anki fiyat', 'Son 30 günün en düşük fiyatı', 'İndirim ilanında yazılabilecek önceki fiyat', 'Not'],
    ...vs.map((v) => { const cur = +(v.sale_price || 0), lo30 = lo.has(v.barcode) ? Math.min(lo.get(v.barcode), cur || Infinity) : cur; return [v.barcode, vName(v), fmtIn(cur), fmtIn(lo30), fmtIn(lo30), lo.has(v.barcode) ? '' : 'Calfa bu ürünün fiyat geçmişini 30 günden kısa süredir tutuyor']; })]));
  if (!bb.length) { box.innerHTML = `<div class="pn-empty"><b>Buybox verisi yok.</b><span>"Trendyol'dan güncelle" ile çek. Saatte bir kendiliğinden de yenilenir.</span></div>`; return; }
  const bm = new Map(bb.map((b) => [b.barcode, b]));
  const rows = vs.filter((v) => bm.has(v.barcode)).map((v) => {
    const b = bm.get(v.barcode), floor = v.min_price != null ? +v.min_price : (v.cost != null ? priceFor(0.05, { cost: +v.cost, commission: +(v.commission ?? 0), vat: +(v.vat_rate ?? 20), cargo: +(v.cargo_cost ?? 0), other: +(v.other_cost ?? 0) }) : null);
    const target = b.buybox_order > 1 && b.buybox_price ? Math.round((+b.buybox_price - 0.1) * 100) / 100 : null;
    const can = target != null && floor != null && target >= floor;
    return { v, b, floor, target, can };
  }).sort((x, y) => (y.b.buybox_order > 1) - (x.b.buybox_order > 1));
  const lost = rows.filter((r) => r.b.buybox_order > 1).length, able = rows.filter((r) => r.can);
  box.innerHTML = `${undoBar()}${able.length > 1 ? `<div class="pn-row pn-tools"><span class="pn-sm">${able.length} üründe buybox'ı taban fiyatının üstünde kalarak geri alabilirsin.</span><button class="btn pri" type="button" id="fy-all">Hepsini uygula (${able.length})</button></div>` : ''}<div class="pn-kpis">${kpi('Buybox sende', rows.length - lost + ' ürün')}${kpi('Buybox başkasında', lost + ' ürün', '', lost ? 'warn' : '')}${kpi('Son kontrol', esc(ago(S.store.buybox_synced_at)))}</div>
  <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Senin fiyatın</th><th class="r">Buybox</th><th class="r">Sıra</th><th class="r">30 gün en düşük</th><th class="r">Taban fiyat</th><th class="r"></th></tr></thead><tbody>${rows.map((r) => `<tr data-b="${esc(r.v.barcode)}"><td>${esc(vName(r.v))}</td><td class="r">${tl(r.v.sale_price)}</td><td class="r">${tl(r.b.buybox_price)}</td><td class="r"><span class="pn-tag ${r.b.buybox_order === 1 ? 'ok' : 'bad'}">${r.b.buybox_order === 1 ? 'Sende' : r.b.buybox_order + '.'}</span></td><td class="r">${lo.has(r.v.barcode) ? tl(Math.min(lo.get(r.v.barcode), +r.v.sale_price)) : '-'}</td>
  <td class="r"><input class="pn-num" inputmode="decimal" data-min value="${fmtIn(r.v.min_price)}" placeholder="${r.floor ? fmtIn(Math.ceil(r.floor)) : 'gir'}" aria-label="${esc(vName(r.v))} taban fiyat"></td>
  <td class="r">${r.target ? (r.can ? `<button class="btn sm pri" type="button" data-to="${r.target}">${tl(r.target)} yap</button>` : `<small class="pn-sm">${r.floor == null ? 'Maliyet ya da taban fiyat gir' : 'Taban fiyatın altında kalıyor'}</small>`) : ''}</td></tr>`).join('')}</tbody></table></div>
  <p class="pn-sm">Taban fiyatı boş bırakırsan, maliyet girilmiş ürünlerde %5 marj veren fiyat taban kabul edilir. Fiyat değişikliği senin tıklamanla Trendyol'a gider. 30 gün en düşük: indirimi üstü çizili fiyatla gösterirsen, yönetmelik gereği eski fiyat olarak bu tutar esas alınır.</p>`;
  bindUndo();
  box.addEventListener('change', async (e) => {
    const inp = e.target.closest('[data-min]'); if (!inp) return;
    const tr = inp.closest('tr'), val = inp.value.trim() === '' ? null : numIn(inp.value);
    if (inp.value.trim() !== '' && (val == null || val < 0)) return toast('Geçerli bir tutar gir.', true);
    const { error } = await sb.from('variants').update({ min_price: val }).eq('store_id', S.store.id).eq('barcode', tr.dataset.b);
    if (error) return toast(error.message, true);
    vs.find((x) => x.barcode === tr.dataset.b).min_price = val; toast('Taban fiyat kaydedildi.'); vFiyat();
  });
  $('#fy-all')?.addEventListener('click', (e) => {
    const b = e.target;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = `${able.length} ürünün fiyatını değiştir, emin misin?`; return; }
    b.dataset.sure = ''; sendPrices(able.map((r) => ({ barcode: r.v.barcode, price: r.target })), b);
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-to]'); if (!b) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Emin misin? Tekrar bas'; return; }
    sendPrices([{ barcode: b.closest('tr').dataset.b, price: +b.dataset.to }], b);
  });
}

// ---------- Toplu düzenleme
// CSV okuyucu: ; ya da , ayraçlı, tırnaklı alanları destekler (Excel'in Türkçe kaydı ; kullanır)
function parseCsv(txt) {
  txt = txt.replace(/^\uFEFF/, ''); const first = txt.split(/\r?\n/)[0] || '', sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ';' : ',';
  const out = []; let row = [], cur = '', qd = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (qd) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else qd = false; } else cur += c; continue; }
    if (c === '"') qd = true; else if (c === sep) { row.push(cur.trim()); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cur.trim()); cur = ''; if (row.some((x) => x)) out.push(row); row = []; } else cur += c;
  }
  row.push(cur.trim()); if (row.some((x) => x)) out.push(row);
  return out;
}
async function vToplu() {
  if (needStore()) return;
  view.innerHTML = head('Toplu düzenleme', 'Seçtiğin ürünlerin fiyatını ya da stoğunu tek seferde değiştir. Önce önizlemeyi gör, sonra Trendyol\'a gönder.') + '<div id="tp"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['products']);
  if (!S.store.connected_at) { $('#tp').innerHTML = noConn(); return; }
  const [vs, lo, ps] = await Promise.all([loadVariants(), low30(), q('products', 'ext_id, brand, category', undefined, 5000)]); const box = $('#tp'); if (!box) return;
  const pm = new Map(ps.map((p) => [p.ext_id, p])), cat = (v) => pm.get(v.content_id)?.category || '', brd = (v) => pm.get(v.content_id)?.brand || '';
  const cats = [...new Set(vs.map(cat).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'tr')), brs = [...new Set(vs.map(brd).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'tr'));
  if (!vs.length) { box.innerHTML = '<div class="pn-empty"><b>Ürün yok.</b><span>"Trendyol\'dan güncelle" ile ürünleri çek.</span></div>'; return; }
  const sel = new Set();
  box.innerHTML = `${undoBar()}<section class="pn-card"><form class="pn-form pn-calc" id="f-tp"><div class="pn-grid">
    <label>Ne değişsin?<select name="what"><option value="pct">Fiyat, yüzde</option><option value="add">Fiyat, TL ekle/çıkar</option><option value="set">Fiyat, sabit</option><option value="stock">Stok, sabit</option></select></label>
    <label>Değer<input name="val" inputmode="decimal" placeholder="Örnek: -10"></label>
    <label>Yuvarla<select name="round"><option value="">Yuvarlama</option><option value="90">,90 ile bitsin</option><option value="int">Tam sayı</option></select></label>
    <label>Ara<input name="q" type="search" placeholder="Ürün adı ya da barkod"></label>
    <label>Göster<select name="flt"><option value="">Bütün ürünler</option><option value="loss">Zararda olanlar</option><option value="thin">Marjı %5 altında</option><option value="fat">Marjı %25 üstünde</option><option value="out">Stokta olmayanlar</option><option value="low">Stoğu 5 ve altı</option><option value="nocost">Maliyeti eksik</option></select></label>
    ${cats.length ? `<label>Kategori<select name="cat"><option value="">Hepsi</option>${cats.map((c) => `<option>${esc(c)}</option>`).join('')}</select></label>` : ''}
    ${brs.length > 1 ? `<label>Marka<select name="brd"><option value="">Hepsi</option>${brs.map((c) => `<option>${esc(c)}</option>`).join('')}</select></label>` : ''}</div></form></section>
  <section class="pn-card"><h2>Excel / CSV ile toplu değişiklik</h2><p class="pn-p">"Listeyi indir" ile ürünlerini CSV olarak al, Excel'de "Yeni fiyat" ya da "Yeni stok" sütununu doldur, CSV olarak kaydedip buraya yükle. Önce değişiklik listesini görürsün.</p>
  <div class="pn-row"><label class="btn">CSV yükle<input type="file" accept=".csv,text/csv" id="tp-imp" hidden></label></div><div id="tp-impo"></div></section>
  <div class="pn-row pn-tools"><span class="pn-sm" id="tp-n">0 ürün seçili</span><span class="pn-row"><button class="btn sm" type="button" id="tp-all">Görünenleri seç</button><button class="btn sm" type="button" id="tp-none">Seçimi temizle</button><button class="btn sm" type="button" id="tp-csv">Listeyi indir (CSV)</button><button class="btn pri" type="button" id="tp-send" disabled>Trendyol'a gönder</button></span></div>
  <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th></th><th>Ürün</th><th class="r">Şimdi</th><th class="r">Yeni</th><th class="r">Yeni birim kâr</th></tr></thead><tbody id="tp-rows"></tbody></table></div>`;
  const f = $('#f-tp');
  const calcNew = (v) => {
    const val = numIn(f.val.value); if (val == null) return null;
    if (f.what.value === 'stock') return Number.isInteger(val) && val >= 0 ? val : null;
    const p = +v.sale_price; let n = f.what.value === 'pct' ? p * (1 + val / 100) : f.what.value === 'add' ? p + val : val;
    if (f.round.value === '90') n = Math.floor(n) + 0.9 > n + 0.5 ? Math.floor(n) - 0.1 : Math.floor(n) + 0.9; else if (f.round.value === 'int') n = Math.round(n); else n = Math.round(n * 100) / 100;
    return n > 0 ? Math.round(n * 100) / 100 : null;
  };
  const FLT = { loss: (v) => vProfit(v)?.net < 0, thin: (v) => { const p = vProfit(v); return p && p.net >= 0 && p.margin < 0.05; }, fat: (v) => vProfit(v)?.margin >= 0.25, out: (v) => v.stock === 0, low: (v) => v.stock != null && v.stock <= 5, nocost: (v) => v.cost == null };
  const shown = () => { const s = (f.q.value || '').toLocaleLowerCase('tr-TR'), fl = FLT[f.flt.value]; return vs.filter((v) => (!s || vName(v).toLocaleLowerCase('tr-TR').includes(s) || v.barcode.includes(s)) && (!fl || fl(v)) && (!f.cat?.value || cat(v) === f.cat.value) && (!f.brd?.value || brd(v) === f.brd.value)); };
  const draw = () => {
    const isStock = f.what.value === 'stock';
    $('#tp-rows').innerHTML = shown().slice(0, 500).map((v) => {
      const n = sel.has(v.barcode) ? calcNew(v) : null;
      const p = !isStock && n != null && v.cost != null ? profit({ price: n, cost: +v.cost, commission: +(v.commission ?? 0), vat: +(v.vat_rate ?? 20), cargo: +(v.cargo_cost ?? 0), other: +(v.other_cost ?? 0) }) : null;
      const low = !isStock && n != null && v.min_price != null && n < +v.min_price;
      const l30 = lo.has(v.barcode) ? Math.min(lo.get(v.barcode), +v.sale_price) : null, cut = !isStock && n != null && n < +v.sale_price && l30;
      const d30 = cut ? (n < l30 ? `<small class="pn-sm" style="display:block">gerçek indirim %${Math.round((1 - n / l30) * 100)} (30 gün en düşük ${tl0(l30)})</small>` : `<small class="pn-sm" style="display:block">30 günün en düşüğü ${tl0(l30)}; indirim olarak gösterilemez</small>`) : '';
      return `<tr data-b="${esc(v.barcode)}"><td><input type="checkbox" ${sel.has(v.barcode) ? 'checked' : ''} aria-label="${esc(vName(v))} seç"></td><td>${esc(vName(v))}</td><td class="r">${isStock ? (v.stock ?? '-') : tl(v.sale_price)}</td><td class="r">${n == null ? '-' : `<b class="${low ? 'neg' : ''}">${isStock ? n : tl(n)}</b>${low ? '<small class="pn-sm" style="display:block">taban fiyatın altında</small>' : ''}${d30}`}</td><td class="r">${p ? `<span class="${p.net < 0 ? 'neg' : ''}">${tl(p.net)}</span>` : '-'}</td></tr>`;
    }).join('');
    $('#tp-n').textContent = sel.size + ' ürün seçili'; $('#tp-send').disabled = !sel.size || numIn(f.val.value) == null;
  };
  bindUndo();
  f.addEventListener('input', draw);
  $('#tp-rows').addEventListener('change', (e) => { const tr = e.target.closest('tr'); if (!tr) return; e.target.checked ? sel.add(tr.dataset.b) : sel.delete(tr.dataset.b); draw(); });
  $('#tp-all').addEventListener('click', () => { shown().forEach((v) => sel.add(v.barcode)); draw(); });
  $('#tp-none').addEventListener('click', () => { sel.clear(); draw(); });
  $('#tp-csv').addEventListener('click', () => csvDl('calfa-urunler.csv', [['Barkod', 'Ürün', 'Kategori', 'Marka', 'Fiyat', 'Stok', 'Maliyet', 'Taban fiyat', 'Birim kâr', 'Marj %', 'Yeni fiyat', 'Yeni stok'], ...shown().map((v) => { const p = vProfit(v), n = sel.has(v.barcode) ? calcNew(v) : null, st = f.what.value === 'stock'; return [v.barcode, vName(v), cat(v), brd(v), v.sale_price, v.stock, v.cost, v.min_price, p ? p.net.toFixed(2) : '', p ? (p.margin * 100).toFixed(1) : '', !st && n != null ? n : '', st && n != null ? n : '']; })]));
  $('#tp-imp').addEventListener('change', async (e) => {
    const rows = parseCsv(await e.target.files[0].text()); e.target.value = '';
    const h = (rows.shift() || []).map(trLow), col = (re) => h.findIndex((x) => re.test(x));
    const ib = col(/barkod|barcode/), ip = col(/yeni fiyat|new price/), is = col(/yeni stok|new stock/);
    if (ib < 0 || (ip < 0 && is < 0)) return toast('CSV\'de "Barkod" ve "Yeni fiyat" ya da "Yeni stok" sütunu bulunamadı.', true);
    const vm = new Map(vs.map((v) => [v.barcode, v])), ch = [], bad = [];
    for (const r of rows) {
      const v = vm.get((r[ib] || '').trim()); if (!v) { if (r[ib]) bad.push(r[ib] + ' (barkod bulunamadı)'); continue; }
      const np = ip >= 0 && r[ip] ? numIn(r[ip]) : null, ns = is >= 0 && r[is] !== undefined && r[is] !== '' ? parseInt(r[is], 10) : null;
      if (np != null && np > 0 && np !== +v.sale_price) ch.push({ v, barcode: v.barcode, price: np, low: v.min_price != null && np < +v.min_price });
      if (ns != null && ns >= 0 && ns !== v.stock) ch.push({ v, barcode: v.barcode, stock: ns });
    }
    const ok = ch.filter((c) => !c.low), out = $('#tp-impo');
    out.innerHTML = !ch.length ? '<p class="pn-sm">Dosyada değişen fiyat ya da stok bulunamadı.</p>' : `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Şimdi</th><th class="r">Yeni</th></tr></thead><tbody>${ch.slice(0, 200).map((c) => `<tr><td>${esc(vName(c.v))}</td><td class="r">${c.price != null ? tl(c.v.sale_price) : c.v.stock ?? '-'}</td><td class="r"><b class="${c.low ? 'neg' : ''}">${c.price != null ? tl(c.price) : c.stock}</b>${c.low ? '<small class="pn-sm" style="display:block">taban fiyatın altında, gönderilmez</small>' : ''}</td></tr>`).join('')}</tbody></table></div>
    ${bad.length ? `<p class="pn-sm">Atlanan: ${esc(bad.slice(0, 5).join(', '))}${bad.length > 5 ? ' ve ' + (bad.length - 5) + ' satır daha' : ''}</p>` : ''}<div class="pn-row"><button class="btn pri" type="button" id="tp-impgo" ${ok.length ? '' : 'disabled'}>${ok.length} değişikliği Trendyol'a gönder</button></div>`;
    $('#tp-impgo')?.addEventListener('click', (ev) => { const b = ev.target; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Emin misin? Tekrar bas'; return; } sendPrices(ok.map(({ barcode, price, stock }) => price != null ? { barcode, price } : { barcode, stock }), b); });
  });
  $('#tp-send').addEventListener('click', (e) => {
    const b = e.target, isStock = f.what.value === 'stock';
    const changes = vs.filter((v) => sel.has(v.barcode)).map((v) => { const n = calcNew(v); return n == null ? null : isStock ? { barcode: v.barcode, stock: n } : { barcode: v.barcode, price: n }; }).filter(Boolean);
    if (!changes.length) return toast('Geçerli bir değer gir.', true);
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = `${changes.length} ürünü Trendyol'da değiştir, emin misin?`; return; }
    b.dataset.sure = ''; sendPrices(changes, b);
  });
  draw();
}

// ---------- Kargo ve iade
async function vIade() {
  if (needStore()) return;
  view.innerHTML = head('Kargo ve iade', 'Kargoya verilmemiş ve teslimi geciken paketler, son 30 günün iade talepleri ve nedenleri. Müşteri mesajı taslağını kopyalayıp gönderirsin; iadeyi onaylama ya da reddetme Trendyol panelinden yapılır.') + '<div id="id"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['orders', 'claims']);
  if (!S.store.connected_at) { $('#id').innerHTML = noConn(); return; }
  const storeAtLoad=S.store, holder=$('#id');
  const [cl, lines, variants, products] = await Promise.all([loadClaims(30), loadLines(30),loadVariants(),q('products','ext_id, title, category',undefined,5000)]);
  const box = $('#id'); if (!box||box!==holder||S.store!==storeAtLoad) return;
  const variantsByCode=vmapOf(variants), productsById=new Map(products.map(p=>[p.ext_id,p]));
  const prevention=window.calfaReturns?.(cl.filter(c=>!['Rejected','Cancelled'].includes(c.status)).map(c=>{
    const v=c.barcode?variantsByCode.get(c.barcode):null;
    const p=v?productsById.get(v.content_id):null;
    const product=p?.title||v?.title||c.product_name||c.barcode||'Ürün bilinmiyor';
    return {product,category:p?.category||'Kategori eşleşmedi',variant:c.barcode?(v?vName(v):product)+' · '+c.barcode:product+' · Barkod yok',reason:c.reason||'Belirtilmedi',accepted:c.status==='Accepted'};
  }))||'';
  const units = lines.filter((l) => !CANCEL.includes(l.status)).reduce((a, l) => a + l.qty, 0);
  const reasons = {}; for (const c of cl) reasons[c.reason || 'Belirtilmemiş'] = (reasons[c.reason || 'Belirtilmemiş'] || 0) + 1;
  const rs = Object.entries(reasons).sort((a, b) => b[1] - a[1]), max = rs[0]?.[1] || 1;
  const open = cl.filter((c) => ['Created', 'WaitingInAction', 'InAnalysis', 'Unresolved'].includes(c.status));
  const soldBy = {}; for (const l of lines) if (!CANCEL.includes(l.status)) soldBy[l.barcode] = (soldBy[l.barcode] || 0) + l.qty;
  const pm = new Map();
  for (const c of cl) { const k = c.barcode || c.product_name || '-'; const p = pm.get(k) || { name: c.product_name || c.barcode || '-', units: soldBy[c.barcode] || 0, n: 0, rs: {} }; p.n++; p.rs[c.reason || 'Belirtilmemiş'] = (p.rs[c.reason || 'Belirtilmemiş'] || 0) + 1; pm.set(k, p); }
  const byP = [...pm.values()].map((p) => ({ ...p, rate: p.units ? p.n / p.units : 0, top: Object.entries(p.rs).sort((a, b) => b[1] - a[1])[0][0] })).sort((a, b) => b.rate - a.rate || b.n - a.n);
  const ST = { Created: 'Yeni', WaitingInAction: 'Senden işlem bekliyor', Accepted: 'Kabul edildi', Rejected: 'Reddedildi', Cancelled: 'İptal', InAnalysis: 'İnceleniyor', Unresolved: 'Çözülemedi', WaitingFraudCheck: 'Kontrol ediliyor' };
  box.innerHTML = unshipped(lines) + lateDelivery(lines) + `<div class="pn-kpis">${kpi('İade talebi', cl.length)}${kpi('İade oranı', units ? '%' + (cl.length / units * 100).toFixed(1) : '-', units ? units + ' satılan adede göre' : '')}${kpi('Açık talep', open.length, '', open.length ? 'warn' : '')}</div>
  ${prevention}
  ${rs.length ? `<section class="pn-card"><h2>İade nedenleri</h2><div class="pn-bars">${rs.slice(0, 8).map(([r, n]) => `<div class="pn-bar"><span>${esc(r)}</span><i><b style="width:${n / max * 100}%" class="wait"></b></i><small>${n}</small></div>`).join('')}</div>
  <div class="pn-row"><button class="btn pri" type="button" id="b-ai">Calfa nedenleri yorumlasın</button></div><div id="ai-out" aria-live="polite"></div></section>` : ''}
  ${byP.length ? `<section class="pn-card"><h2>Ürün bazında iade oranı</h2><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Satılan</th><th class="r">İade</th><th class="r">Oran</th><th>En sık neden</th></tr></thead><tbody>${byP.slice(0, 20).map((p) => `<tr><td>${esc(p.name)}</td><td class="r">${p.units}</td><td class="r">${p.n}</td><td class="r"><span class="pn-tag ${p.rate >= 0.15 ? 'bad' : p.rate >= 0.08 ? 'wait' : ''}">${p.units ? pct(p.rate) : '-'}</span></td><td class="pn-sm">${esc(p.top)}</td></tr>`).join('')}</tbody></table></div><p class="pn-sm">Oran, son 30 günde satılan adede göre. %15 ve üstü kırmızı.</p></section>` : ''}
  ${cl.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Tarih</th><th>Ürün</th><th>Neden</th><th>Müşteri notu</th><th>Durum</th></tr></thead><tbody>${cl.map((c) => `<tr><td class="nowrap">${new Date(c.claim_date).toLocaleDateString('tr-TR')}</td><td>${esc(c.product_name || c.barcode || '-')}</td><td>${esc(c.reason || '-')}</td><td class="pn-sm">${esc(c.customer_note || '')}</td><td><span class="pn-tag ${['Created', 'WaitingInAction'].includes(c.status) ? 'bad' : c.status === 'Accepted' ? 'ok' : ''}">${esc(ST[c.status] || c.status || '-')}</span></td></tr>`).join('')}</tbody></table></div>` : `<div class="pn-empty"><b>Son 30 günde iade yok.</b><span>${S.store.orders_synced_at ? '' : '"Trendyol\'dan güncelle" ile iadeleri çek.'}</span></div>`}`;
  $('#b-ai')?.addEventListener('click', async (e) => {
    const b = e.target; b.disabled = true; b.textContent = 'İnceleniyor… (15-20 sn)';
    const { data, error } = await sb.functions.invoke('ai-tool', { body: { store_id: S.store.id, action: 'returns' } });
    b.disabled = false; b.textContent = 'Yeniden yorumla';
    if (error || !data?.ok) return toast(await fnErr(error, data), true);
    $('#ai-out').innerHTML = `<div class="pn-res"><p>${esc(data.summary)}</p>${data.items.length ? `<ul class="pn-list">${data.items.map((i, k) => `<li><b>${esc(i.product)}</b> (${i.count} iade, en çok: ${esc(i.top_reason)}): ${esc(i.fix)} <a class="btn sm" href="#ilan" data-fix="${k}">İlanı düzelt</a></li>`).join('')}</ul>` : ''}<p class="pn-sm">AI yorumudur; kararı sen ver.</p></div>`;
    $('#ai-out').addEventListener('click', (e) => { const b = e.target.closest('[data-fix]'); if (!b) return; const it = data.items[+b.dataset.fix]; S.carry = { title: it.product, note: (`İadelerin en sık nedeni: ${it.top_reason}. Öneri: ${it.fix} Bu bilgiyi ilana doğal biçimde ekle.`).slice(0, 500) }; });
  });
}

// ---------- Haftalık rapor
async function vRapor() {
  if (needStore()) return;
  view.innerHTML = head('Haftalık rapor', 'Geçen 7 günün özeti, önceki haftayla karşılaştırmalı. Yazdırabilir ya da PDF olarak kaydedebilirsin. Her pazartesi e-postayla almak için Bildirimler sayfasından aç.', '<button class="btn" type="button" id="b-print">Yazdır / PDF</button><a class="btn" href="#rapor-arsivi">Detaylı rapor ve arşiv</a>') + '<div id="rp" class="pn-report"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['orders', 'claims']);
  $('#b-print').addEventListener('click', () => print());
  if (!S.store.connected_at) { $('#rp').innerHTML = noConn(); return; }
  const [vs, lines, cl, qs, bb] = await Promise.all([loadVariants(), loadLines(14), loadClaims(14), q('questions', 'status, asked_at, drafts(sent_at)', (x) => x.gte('asked_at', sinceISO(14))), q('buybox', 'barcode, buybox_order')]);
  const box = $('#rp'); if (!box) return;
  if (+(S.store.goal || {}).amount) loadLines(30).then((ls) => { if (!box.isConnected) return; const d = document.createElement('div'); box.after(d); goalCard(d, ls, vmapOf(vs)); });
  const now = Date.now(), inW = (d, w) => { const a = now - new Date(d); return w ? a <= 7 * DAYMS : a > 7 * DAYMS && a <= 14 * DAYMS; };
  const vm = vmapOf(vs), a = aggregate(lines.filter((l) => inW(l.order_date, 1)), vm), b = aggregate(lines.filter((l) => inW(l.order_date, 0)), vm);
  const c1 = cl.filter((c) => inW(c.claim_date, 1)).length, c0 = cl.filter((c) => inW(c.claim_date, 0)).length;
  const q1 = qs.filter((x) => inW(x.asked_at, 1)), sent = q1.filter((x) => x.status === 'sent').length;
  const low = vs.filter((v) => v.on_sale !== false && v.stock != null && v.stock <= 5);
  const fmt = (d) => new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  const job = oneJob({ a, vs, q1, sent, low, bb });
  box.innerHTML = `<section class="pn-card"><h2>${esc(S.store.name)} · ${fmt(now - 7 * DAYMS)} - ${fmt(now)}</h2>
  <div class="pn-kpis">${kpi('Ciro', tl0(a.rev), delta(a.rev, b.rev))}${kpi('Tahmini net kâr', a.netCover ? tl0(a.net) : '-', a.netCover ? delta(a.net, b.net) : 'maliyet gir')}${kpi('Sipariş', a.orders, delta(a.orders, b.orders))}${kpi('İade', c1, c0 ? (c1 <= c0 ? '▼ ' : '▲ ') + 'geçen hafta ' + c0 : '')}</div>
  <div class="pn-job"><small>Bu haftanın tek işi</small><b>${job[0]}</b>${job[1] ? `<a href="${job[1]}">Aç</a>` : ''}</div>
  <h2>En çok satan 5 ürün</h2>${a.rows.length ? `<ol class="pn-top5">${a.rows.slice(0, 5).map((r) => `<li><span>${esc(r.name)}</span><b>${r.units} adet · ${tl0(r.rev)}</b></li>`).join('')}</ol>` : '<p class="pn-p">Bu hafta satış yok.</p>'}
  <h2>Müşteri soruları</h2><p class="pn-p">${q1.length} soru geldi, ${sent} tanesi cevaplandı.${(() => { const h = q1.map((x) => { const s2 = (x.drafts || []).map((d) => d.sent_at).filter(Boolean).sort()[0]; return s2 ? hrs(x.asked_at, s2) : null; }).filter((x) => x != null); return h.length ? ` Ortalama cevap süresi ${fmtIn((h.reduce((t, x) => t + x, 0) / h.length).toFixed(1))} saat, medyan ${fmtIn(median(h).toFixed(1))} saat.` : ''; })()}</p>
  ${bb.length ? `<h2>Buybox</h2><p class="pn-p">Buybox ${bb.filter((x) => x.buybox_order === 1).length} / ${bb.length} üründe sende.${bb.some((x) => x.buybox_order > 1) ? ' <a href="#fiyat">Kaybedilenleri gör</a>.' : ''}</p>` : ''}
  ${(() => { const sold = new Set(lines.filter((l) => inW(l.order_date, 1)).map((l) => l.barcode)), idle = vs.filter((v) => v.on_sale !== false && (v.stock ?? 0) > 0 && !sold.has(v.barcode)); const bottom = a.rows.slice(-3).reverse().filter((r) => a.rows.length > 5); return `<h2>En az satanlar</h2><p class="pn-p">${idle.length ? `Stokta olup bu hafta hiç satmayan ${idle.length} ürün var${idle.length ? ': ' + idle.slice(0, 5).map((v) => esc(vName(v))).join(', ') + (idle.length > 5 ? '…' : '') : ''}.` : 'Stoktaki her ürün bu hafta en az bir kez sattı.'}${bottom.length ? ` Satanlar arasında en az: ${bottom.map((r) => esc(r.name) + ' (' + r.units + ')').join(', ')}.` : ''}</p>`; })()}
  <h2>Dikkat</h2><ul class="pn-list">${low.length ? `<li>${low.length} ürünün stoğu 5 ya da altında: ${low.slice(0, 5).map((v) => esc(vName(v))).join(', ')}${low.length > 5 ? '…' : ''}</li>` : ''}${a.rows.filter((r) => r.known && r.net < 0).map((r) => `<li>${esc(r.name)} bu hafta zararına satıldı (${tl(r.net)}).</li>`).join('')}${vs.filter((v) => v.cost == null).length ? `<li>${vs.filter((v) => v.cost == null).length} ürünün maliyeti girilmemiş; kâr eksik hesaplanıyor.</li>` : ''}<li>Rapor ${new Date().toLocaleString('tr-TR')} tarihinde hazırlandı.</li></ul></section>`;
}

// En çok fark yaratacak tek iş: para kaybı > müşteri > stok > buybox > veri eksikliği.
function oneJob({ a, vs, q1, sent, low, bb }) {
  const loss = a.rows.filter((r) => r.known && r.net < 0).sort((x, y) => x.net - y.net)[0];
  if (loss) { const v = vs.find((x) => x.barcode === loss.barcode), be = v && vProfit(v)?.breakeven; return [`${esc(loss.name)} bu hafta ${tl(-loss.net)} zarar ettirdi. Fiyatını ${be ? 'en az ' + tl(be) + ' (başabaş) üstüne' : 'başabaş fiyatın üstüne'} çek ya da kampanyadan çıkar.`, '#kar']; }
  if (q1.length - sent > 0) return [`${q1.length - sent} müşteri sorusu cevapsız. Bugün cevapla; geciken cevap satıcı puanını düşürür.`, '#sorular'];
  const out = low.filter((v) => v.stock === 0)[0] || low[0];
  if (out) return [`${esc(vName(out))} ${out.stock === 0 ? 'stokta yok' : 'stoğu ' + out.stock + ' adede düştü'}. Tedarik siparişini şimdi ver.`, '#stok'];
  const lost = bb.filter((b) => b.buybox_order > 1).length;
  if (lost) return [`${lost} üründe buybox başkasında. Fiyat alarmında taban fiyatının üstünde geri alınabilenlere bak.`, '#fiyat'];
  const nc = vs.filter((v) => v.cost == null).length;
  if (nc) return [`${nc} ürünün maliyetini gir; kâr ve kampanya önerileri ancak o zaman doğru olur.`, '#urunler'];
  const top = a.rows[0];
  return top ? [`${esc(top.name)} en çok satanın. Sezon takvimine bakıp önümüzdeki kampanya için stoğunu ve fiyatını hazırla.`, '#takvim'] : ['Bu hafta için acil bir iş görünmüyor.', ''];
}

// ---------- Otomatik kurallar
const RK = {
  stock_low: ['Stok azalınca uyar', 'Satıştaki bir ürünün stoğu şu sayıya ya da altına düşünce', 'below', 5, 'adet'],
  buybox_lost: ['Buybox kaybedilince uyar', 'Bir üründe buybox başka satıcıya geçince', null],
  loss: ['Zararına satışta uyar', 'Bir ürünün birim kârı sıfırın altına düşünce (maliyet girilmiş ürünler)', null],
  return_spike: ['İade artınca uyar', 'Son 7 günde en az 5 satılan bir üründe iade oranı şu yüzdeyi geçince', 'pct', 20, '%'],
  stock_days: ['Stok bitmeden uyar', 'Son 7 günün satış hızına göre stoğu şu kadar gün ya da daha kısa sürede bitecek ürünler (tedarik süreni yaz)', 'days', 7, 'gün'],
  question_wait: ['Bekleyen soru uyarısı', 'Bir müşteri sorusu şu kadar saattir cevapsız kalınca', 'hours', 12, 'saat'],
};
const RP = [['step', 'Buybox fiyatının kaç TL altına insin', 1, 'TL', 0.01, 1000], ['min_profit', 'Birim kâr en az', 0, 'TL', -1e6, 1e6], ['max_drop', 'Bir seferde en fazla indirim', 10, '%', 1, 30], ['daily', 'Günde en fazla değişiklik', 10, 'ürün', 1, 50]];
async function vKurallar() {
  if (needStore()) return;
  view.innerHTML = head('Otomatik kurallar', 'Calfa verilerini 5 dakikada bir kontrol eder; kural tutunca Özet sayfasında uyarı ve açtıysan anlık bildirim görürsün.') + '<div id="ku"><p class="pn-p">Yükleniyor…</p></div>';
  const [rules, ev] = await Promise.all([q('rules', '*', (x) => x.order('created_at')), q('events', 'detail, created_at', (x) => x.eq('kind', 'auto_reprice').order('created_at', { ascending: false }), 20)]);
  const box = $('#ku'); if (!box) return;
  const by = Object.fromEntries(rules.map((r) => [r.kind, r])), rp = by.buybox_reprice, pp = rp?.params || {}, w = canWrite();
  box.innerHTML = `<div class="pn-rules">${Object.entries(RK).map(([k, [t, d, p, def, unit]]) => { const r = by[k]; return `<div class="pn-rule" data-k="${k}"><label class="pn-sw"><input type="checkbox" ${r?.on ? 'checked' : ''} ${w ? '' : 'disabled'}><span class="sr">${t}</span></label><div><b>${t}</b><small>${d}${p ? `: <input class="pn-num" inputmode="numeric" value="${r?.params?.[p] ?? def}" aria-label="${t} değeri" ${w ? '' : 'disabled'}> ${unit}` : ''}</small></div></div>`; }).join('')}</div>
  <section class="pn-card" id="rp"><h2>Buybox'ı otomatik geri al ${rp?.on ? '<span class="pn-tag ok">Açık</span>' : ''}</h2>
  <p class="pn-p">Buybox başka satıcıya geçince Calfa fiyatını buybox fiyatının biraz altına kendisi indirir. Şu üç sınırdan biri tutmazsa hiç dokunmaz: <b>taban fiyatın</b> (<a href="#fiyat">Fiyat alarmı</a>'nda girdiğin), <b>en az birim kârın</b> ve <b>tek seferde en fazla indirim</b>. Maliyeti ve komisyonu girilmemiş ürünlere dokunmaz. Aynı ürüne 90 dakikada bir kereden fazla dokunmaz, fiyatı asla yükseltmez.</p>
  <form class="pn-form pn-calc" id="f-rp"><label class="pn-sw"><input type="checkbox" name="on" ${rp?.on ? 'checked' : ''} ${isOwner() ? '' : 'disabled'}> Otomatik fiyat kuralını aç</label>
  <div class="pn-grid">${RP.map(([k, t, def, u]) => `<label>${t} (${u})<input name="${k}" inputmode="decimal" value="${fmtIn(pp[k] ?? def)}" ${isOwner() ? '' : 'disabled'}></label>`).join('')}</div>
  ${isOwner() ? '<div class="pn-row"><button class="btn pri" type="submit">Kaydet</button></div>' : '<p class="pn-sm">Bu kuralı yalnızca mağaza sahibi açıp kapatabilir.</p>'}</form>
  ${ev.length ? `<h2>Son otomatik değişiklikler</h2><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Zaman</th><th>Barkod</th><th class="r">Eski</th><th class="r">Yeni</th><th class="r">Birim kâr</th></tr></thead><tbody>${ev.map((e) => `<tr><td class="nowrap">${new Date(e.created_at).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(e.detail.barcode)}</td><td class="r">${tl(e.detail.from)}</td><td class="r">${tl(e.detail.to)}</td><td class="r">${tl(e.detail.net)}</td></tr>`).join('')}</tbody></table></div><p class="pn-sm">Bir değişikliği geri almak için <a href="#fiyat">Fiyat alarmı</a>'ndan ya da Trendyol panelinden fiyatı düzelt.</p>` : '<p class="pn-sm">Henüz otomatik değişiklik yok.</p>'}</section>
  <p class="pn-sm">Bildirim ayarları için <a href="#bildirim">Bildirimler</a>.</p>`;
  const save = async (el) => {
    const k = el.dataset.k, [, , p, def] = RK[k], on = el.querySelector('[type=checkbox]').checked, inp = el.querySelector('.pn-num');
    const val = inp ? Math.max(0, parseInt(inp.value, 10) || def) : null, params = p ? { [p]: val } : {};
    const r = by[k];
    const { data, error } = r ? await sb.from('rules').update({ on, params }).eq('id', r.id).select().single() : await sb.from('rules').insert({ store_id: S.store.id, kind: k, on, params }).select().single();
    if (error) return toast(error.message, true);
    by[k] = data; toast(on ? 'Kural açık.' : 'Kural kapalı.');
  };
  box.querySelector('.pn-rules').addEventListener('change', (e) => { const el = e.target.closest('.pn-rule'); if (el) save(el); });
  $('#f-rp')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, params = {};
    for (const [k, t, def, , lo, hi] of RP) { const v = numIn(f[k].value); if (v == null || v < lo || v > hi) return toast(`${t}: ${lo === -1e6 ? '' : lo + ' ile ' + hi + ' arası '}geçerli bir sayı gir.`, true); params[k] = k === 'daily' || k === 'max_drop' ? Math.round(v) : v; }
    if (f.on.checked && !rp?.on && f.dataset.sure !== '1') { f.dataset.sure = '1'; f.querySelector('[type=submit]').textContent = 'Fiyatlarım otomatik değişebilir, onaylıyorum'; return; }
    const { error } = rp ? await sb.from('rules').update({ on: f.on.checked, params }).eq('id', rp.id) : await sb.from('rules').insert({ store_id: S.store.id, kind: 'buybox_reprice', on: f.on.checked, params });
    if (error) return toast(error.message, true);
    toast(f.on.checked ? 'Otomatik fiyat kuralı açık. İlk kontrol 5 dakika içinde.' : 'Otomatik fiyat kuralı kapalı.'); vKurallar();
  });
}

// ---------- Sezon takvimi (2027; dini bayram tarihleri yaklaşık)
const SEZ = [
  ['2027-01-01', 'Yılbaşı', 'Ev tekstili, hediye ve dekorasyon', 21], ['2027-02-14', 'Sevgililer Günü', 'Hediye, takı, kozmetik, çift ürünleri', 21],
  ['2027-03-08', 'Dünya Kadınlar Günü', 'Kozmetik, aksesuar, hediye', 14], ['2027-03-09', 'Ramazan Bayramı (yaklaşık)', 'Bayramlık giyim, ev tekstili, şeker-çikolata', 30],
  ['2027-05-09', 'Anneler Günü', 'Hediye, ev tekstili, kozmetik, takı', 21], ['2027-05-16', 'Kurban Bayramı (yaklaşık)', 'Bayramlık giyim, mutfak ve ev ürünleri', 30],
  ['2027-06-01', 'Yaz sezonu açılışı', 'Plaj, keten giyim, havlu, bahçe', 30], ['2027-06-20', 'Babalar Günü', 'Erkek giyim, aksesuar, elektronik', 21],
  ['2027-08-25', 'Okula dönüş', 'Kırtasiye, çanta, okul kıyafeti', 30], ['2027-10-01', 'Kış sezonu açılışı', 'Battaniye, kalın nevresim, mont', 30],
  ['2027-11-11', '11.11 indirimleri', 'Tüm kategoriler; kampanya fiyatını önceden hesapla', 21], ['2027-11-26', 'Black Friday / Efsane Kasım', 'Tüm kategoriler; stok ve kampanya hazırlığı', 30],
  ['2027-12-31', 'Yılbaşı', 'Ev tekstili, hediye ve dekorasyon', 21],
];
function vTakvim() {
  if (needStore()) return;
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const list = SEZ.map(([d, n, c, prep]) => { const dt = new Date(d + 'T00:00:00'); return { dt, n, c, prep, left: Math.round((dt - now) / DAYMS) }; }).filter((x) => x.left >= -3).slice(0, 10);
  view.innerHTML = `<h1 class="pn-h">Sezon takvimi</h1><p class="pn-p">Önümüzdeki özel günler ve hazırlığa başlaman gereken tarih. Stok siparişini tedarik süresine göre <a href="#stok">Stok tahmini</a>'nden, kampanya fiyatını <a href="#kampanya">Kampanya hesaplayıcı</a>'dan kontrol et.</p>
  <div class="pn-sez">${list.map((x) => { const st = x.left - x.prep; return `<div class="pn-sz ${st <= 0 ? 'now' : ''}"><div class="pn-date"><b>${x.dt.getDate()}</b><span>${x.dt.toLocaleDateString('tr-TR', { month: 'short' })}</span></div><div><b>${esc(x.n)}</b><small>${esc(x.c)}</small><span class="pn-tag ${st <= 0 ? 'bad' : st <= 14 ? 'wait' : ''}">${x.left <= 0 ? 'Bugün / geçti' : st <= 0 ? `Hazırlık zamanı, ${x.left} gün kaldı` : `${x.left} gün kaldı · hazırlık ${st} gün sonra`}</span></div></div>`; }).join('')}</div>
  <p class="pn-sm">Bayram tarihleri yaklaşıktır; Diyanet takvimi kesinleşince güncellenecek.</p><div id="tk-rm"></div>`;
  const nx = list.find((x) => x.left - x.prep > 0);
  remindBox($('#tk-rm'), { kind: 'sezon', h: 'Hazırlık hatırlatması', p: 'Bir dönem için hazırlık günü geldiğinde stok ve kampanya hazırlığını hatırlatırım.', title: nx ? nx.n + ' hazırlığı: stok ve kampanya fiyatı' : '', url: '/panel.html#stok', due: nx ? nx.dt - nx.prep * DAYMS + 9 * 3600000 : Date.now() + DAYMS });
}

// ---------- E-ihracat çevirisi
async function vIhracat() {
  if (needStore()) return;
  view.innerHTML = `<h1 class="pn-h">E-ihracat</h1><p class="pn-p">Yurt dışı fiyatını güncel TCMB kuruyla hesapla, ilanını hedef dile çevir, beden tablosunu dönüştür.</p><div id="ih-fx"></div><div id="ih"></div><div id="ih-sz"></div>`;
  fxCalc(); sizeTable();
  if (!S.store.connected_at) { $('#ih').innerHTML = noConn(); return; }
  const ps = await q('products', 'ext_id, title', (x) => x.order('title'), 1000);
  const box = $('#ih'); if (!box) return;
  if (!ps.length) { box.innerHTML = '<div class="pn-empty"><b>Ürün yok.</b><span><a href="#urunler">Ürünler</a> sayfasından Trendyol\'dan güncelle.</span></div>'; return; }
  box.innerHTML = `<section class="pn-card"><h2>İlan çevirisi</h2><form class="pn-form" id="f-ih"><label>Ürün<select name="p">${ps.map((p) => `<option value="${esc(p.ext_id)}">${esc(p.title)}</option>`).join('')}</select></label>
  <label>Dil<select name="lang"><option value="en">İngilizce</option><option value="de">Almanca</option><option value="ar">Arapça</option><option value="az">Azerbaycan Türkçesi</option><option value="ru">Rusça</option><option value="ro">Rumence</option></select></label>
  <button class="btn pri" type="submit">Çevir</button></form></section><div id="ih-out" aria-live="polite"></div>`;
  if (S.carryIh && ps.some((x) => x.ext_id === S.carryIh)) $('#f-ih').p.value = S.carryIh; S.carryIh = null;
  $('#f-ih').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Çevriliyor…';
    const { data, error } = await sb.functions.invoke('ai-tool', { body: { store_id: S.store.id, action: 'translate', product: f.p.value, lang: f.lang.value } });
    b.disabled = false; b.textContent = 'Çevir';
    if (error || !data?.ok) return toast(await fnErr(error, data), true);
    const rtl = f.lang.value === 'ar' ? ' dir="rtl"' : '';
    $('#ih-out').innerHTML = `<section class="pn-card"><h2>Başlık</h2><p class="pn-res" id="t-t"${rtl}>${esc(data.title)}</p><div class="pn-row"><button class="btn sm" type="button" data-copy="t-t">Kopyala</button></div>
    <h2>Açıklama</h2><p class="pn-res pn-desc" id="t-d"${rtl}>${esc(data.description)}</p><div class="pn-row"><button class="btn sm" type="button" data-copy="t-d">Kopyala</button></div>
    ${data.notes.length ? `<h2>Bu pazar için notlar</h2><ul class="pn-list warn">${data.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}<p class="pn-sm">AI çevirisidir; yayınlamadan önce kontrol ettir.</p></section>`;
  });
}

// Yurt dışı fiyat hesabı: TCMB döviz satış kuru (sayfa açılınca çekilir, elle değiştirilebilir)
const FXC = [['USD', 'ABD doları'], ['EUR', 'Euro'], ['GBP', 'İngiliz sterlini'], ['SAR', 'Suudi riyali'], ['RON', 'Rumen leyi'], ['RUB', 'Rus rublesi']];
async function fxCalc() {
  const box = $('#ih-fx'); if (!box) return;
  box.innerHTML = `<section class="pn-card"><h2>Yurt dışı satış fiyatı</h2><form class="pn-form pn-calc" id="f-fx"><div class="pn-grid">
  <label>Ürün maliyeti (TL)<input name="cost" inputmode="decimal" placeholder="Örnek: 250"></label>
  <label>Yurt dışı kargo (TL)<input name="ship" inputmode="decimal" placeholder="Örnek: 180"></label>
  <label>Paketleme ve diğer (TL)<input name="oth" inputmode="decimal" value="0"></label>
  <label>Pazaryeri komisyonu (%)<input name="kom" inputmode="decimal" value="15"></label>
  <label>Hedef kâr marjı (%)<input name="mar" inputmode="decimal" value="20"></label>
  <label>Para birimi<select name="cur">${FXC.map(([c, n]) => `<option value="${c}">${c} · ${n}</option>`).join('')}</select></label>
  <label>Kur (1 birim = TL)<input name="rate" inputmode="decimal" placeholder="Yükleniyor…"></label></div></form>
  <div id="fx-out" class="pn-kpis" aria-live="polite"></div><p class="pn-sm" id="fx-src">Kur TCMB'den alınıyor…</p>
  <p class="pn-sm">Formül: (maliyet + kargo + diğer) ÷ (1 − komisyon − marj) ÷ kur. Mikro ihracatta (ETGB) KDV ve gümrük kuralları ürüne göre değişir; kesin hesap için mali müşavirine danış.</p></section>`;
  const f = $('#f-fx'); let rates = {};
  const draw = () => {
    const c = numIn(f.cost.value), sh = numIn(f.ship.value) || 0, o = numIn(f.oth.value) || 0, k = (numIn(f.kom.value) || 0) / 100, m = (numIn(f.mar.value) || 0) / 100, r = numIn(f.rate.value);
    const out = $('#fx-out'); if (!out) return;
    if (c == null || !r || k + m >= 1) { out.innerHTML = `<p class="pn-sm">${k + m >= 1 ? 'Komisyon ve marj toplamı %100\'ün altında olmalı.' : 'Maliyeti gir, fiyat burada çıkar.'}</p>`; return; }
    const tlPrice = (c + sh + o) / (1 - k - m), fp = tlPrice / r, net = tlPrice * (1 - k) - c - sh - o, cur = f.cur.value;
    const nice = Math.ceil(fp) - 0.01;
    out.innerHTML = `${kpi('Satış fiyatı', fp.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' ' + cur, 'Yuvarlanmış: ' + nice.toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' ' + cur)}${kpi('TL karşılığı', tl(tlPrice))}${kpi('Birim kâr', tl(net), '%' + (m * 100).toFixed(0) + ' marj')}`;
  };
  f.addEventListener('input', (e) => { if (e.target.name === 'cur' && rates[f.cur.value]) f.rate.value = fmtIn(rates[f.cur.value]); draw(); });
  f.cur.addEventListener('change', () => { if (rates[f.cur.value]) f.rate.value = fmtIn(rates[f.cur.value]); draw(); });
  draw();
  try {
    const r = await fetch('/api/fx'), d = await r.json(); if (!r.ok || !d.rates) throw 0;
    for (const [c] of FXC) if (d.rates[c]?.sell) rates[c] = Math.round(d.rates[c].sell * 10000) / 10000;
    if (!$('#f-fx')) return;
    if (!f.rate.value && rates[f.cur.value]) f.rate.value = fmtIn(rates[f.cur.value]);
    f.rate.placeholder = 'Kur gir'; $('#fx-src').textContent = `Kur: TCMB döviz satış, ${d.date || 'bugün'}. İstersen elle değiştir.`; draw();
  } catch (_) { if ($('#fx-src')) { f.rate.placeholder = 'Kur gir'; $('#fx-src').textContent = 'TCMB kuru şu an alınamadı; kuru elle gir.'; } }
}
// Beden dönüşümü (yaklaşık; markaya göre değişebilir)
const SZ = {
  'Kadın giyim': [['TR/AB', 'Harf', 'UK', 'ABD'], [34, 'XS', 6, 2], [36, 'S', 8, 4], [38, 'M', 10, 6], [40, 'L', 12, 8], [42, 'XL', 14, 10], [44, 'XXL', 16, 12]],
  'Erkek giyim': [['TR/AB', 'Harf', 'UK/ABD göğüs (inç)'], [46, 'S', 36], [48, 'M', 38], [50, 'L', 40], [52, 'XL', 42], [54, 'XXL', 44], [56, '3XL', 46]],
  'Kadın ayakkabı': [['TR/AB', 'UK', 'ABD'], [36, 3.5, 5.5], [37, 4, 6.5], [38, 5, 7.5], [39, 6, 8.5], [40, 6.5, 9], [41, 7.5, 10]],
  'Erkek ayakkabı': [['TR/AB', 'UK', 'ABD'], [40, 6.5, 7.5], [41, 7.5, 8.5], [42, 8, 9], [43, 9, 10], [44, 9.5, 10.5], [45, 10.5, 11.5]],
};
function sizeTable() {
  const box = $('#ih-sz'); if (!box) return;
  box.innerHTML = `<section class="pn-card"><h2>Beden dönüşüm tablosu</h2><div class="pn-row">${Object.keys(SZ).map((k, i) => `<button class="btn sm ${i ? '' : 'pri'}" type="button" data-sz="${esc(k)}">${esc(k)}</button>`).join('')}</div><div id="sz-t"></div>
  <p class="pn-sm">Yaklaşık değerlerdir; kalıba göre değişir. İlanına kendi ölçü tablonu (cm) eklemek iadeyi en çok azaltan adımdır.</p></section>`;
  const draw = (k) => { const [h, ...rows] = SZ[k]; $('#sz-t').innerHTML = `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr>${h.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${esc(String(x).replace('.', ','))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    box.querySelectorAll('[data-sz]').forEach((b) => b.classList.toggle('pri', b.dataset.sz === k)); };
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-sz]'); if (b) draw(b.dataset.sz); });
  draw(Object.keys(SZ)[0]);
}

// ================= Faz 3: puan koçu, yorum, rakip, anahtar kelime, muhasebe, stüdyo, video, pazar araştırması, reklam, ekip, bildirim, mobil =================
const trLow = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');
const hrs = (a, b) => (new Date(b) - new Date(a)) / 3600000;
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const quant = (s, p) => { const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const canWrite = () => !S.store?.role || S.store.role === 'yonetici';
const isOwner = () => !!S.store && !S.store.role;
const canAnswer = () => !S.store?.role || ['yonetici', 'destek'].includes(S.store.role);
const roOnly = () => `<div class="pn-empty"><b>Bu sayfa için yetkin yeterli değil.</b><span>Mağaza sahibinden yönetici yetkisi isteyebilirsin.</span></div>`;
const OPEN_SHIP = ['Created', 'Picking', 'Invoiced'];

// ---------- Mağaza puanı koçu
// Trendyol'un resmi puanı API'de yok. Puanı etkileyen davranışları kendi verinden ölçer ve sıradaki işi söyler.
async function vPuan() {
  if (needStore()) return;
  view.innerHTML = head('Mağaza puanı koçu', 'Mağaza puanını etkileyen dört davranışı son 30 günün verinden ölçer: soruya cevap süresi, zamanında kargo, tedarik edememe ve iade. En çok puan kaybettiren işi en üste koyar.') + '<div id="pu"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['orders', 'claims']);
  if (!S.store.connected_at) { $('#pu').innerHTML = noConn(); return; }
  const [qs, lines, cl] = await Promise.all([q('questions', 'id, asked_at, status, drafts(sent_at)', (x) => x.gte('asked_at', sinceISO(30))), loadLines(30), loadClaims(30)]);
  const box = $('#pu'); if (!box) return;
  const now = Date.now();
  // Soru cevap süresi
  const ans = qs.map((x) => { const s = (x.drafts || []).map((d) => d.sent_at).filter(Boolean).sort()[0]; return s ? hrs(x.asked_at, s) : null; });
  const done = ans.filter((h) => h != null), waiting = qs.filter((x) => ['new', 'drafted', 'needs_review', 'failed'].includes(x.status));
  const late = waiting.filter((x) => hrs(x.asked_at, now) > 12).length;
  const in1 = done.filter((h) => h <= 1).length, in12 = done.filter((h) => h <= 12).length;
  // Siparişler (paket bazında)
  const pk = new Map(); for (const l of lines) { const k = l.package_id || l.order_number; const p = pk.get(k) || { k, order: l.order_number, date: l.order_date, status: l.status, items: [] }; p.items.push(l); pk.set(k, p); }
  const pkgs = [...pk.values()], tot = pkgs.length;
  const uns = pkgs.filter((p) => p.status === 'UnSupplied'), canc = pkgs.filter((p) => p.status === 'Cancelled');
  const openPk = pkgs.filter((p) => OPEN_SHIP.includes(p.status)), lateShip = openPk.filter((p) => hrs(p.date, now) > 48);
  // İade
  const units = lines.filter((l) => !CANCEL.includes(l.status)).reduce((a, l) => a + l.qty, 0);
  const bad = cl.filter((c) => /kusur|hasar|bozuk|yanlış|eksik|defo|kırık|farklı ürün/i.test(c.reason || ''));
  const rr = units ? cl.length / units : 0;
  const M = [
    { n: 'Soruya cevap süresi', v: done.length ? '%' + Math.round(in12 / done.length * 100) : '-', d: done.length ? `${done.length} cevabın ${in1} tanesi 1 saatte, ${in12} tanesi 12 saatte gitti. Medyan ${median(done).toFixed(1)} saat.` : 'Son 30 günde Calfa üzerinden cevap yok.', s: done.length ? in12 / done.length * 100 : 100, w: 25,
      job: late ? [`${late} soru 12 saatten uzun süredir cevapsız. Hemen cevapla.`, '#sorular', late * 3] : waiting.length ? [`${waiting.length} soru cevap bekliyor.`, '#sorular', waiting.length] : null },
    { n: 'Zamanında kargo', v: tot ? '%' + Math.round((1 - lateShip.length / tot) * 100) : '-', d: openPk.length ? `${openPk.length} paket henüz kargoya verilmedi, ${lateShip.length} tanesi 48 saati geçti.` : 'Kargoya verilmeyi bekleyen paket yok.', s: tot ? 100 - lateShip.length / tot * 400 : 100, w: 30,
      job: lateShip.length ? [`${lateShip.length} paket 48 saatten uzun süredir kargoya verilmedi. Bugün kargola.`, '#iade', lateShip.length * 4] : openPk.length ? [`${openPk.length} paket kargoya verilmeyi bekliyor.`, '#iade', 1] : null },
    { n: 'Tedarik edememe', v: tot ? pct(uns.length / tot) : '-', d: `${uns.length} paket tedarik edilemedi, ${canc.length} paket iptal oldu (son 30 gün, ${tot} paket).`, s: tot ? 100 - uns.length / tot * 1000 : 100, w: 25,
      job: uns.length ? [`${uns.length} siparişi tedarik edemedin. Stoğu Trendyol'da gerçek stokla eşitle; bitmek üzere olanları Stok tahmininden kontrol et.`, '#stok', uns.length * 5] : null },
    { n: 'İade ve kusurlu ürün', v: units ? pct(rr) : '-', d: units ? `${cl.length} iade talebi, ${units} satılan adet. ${bad.length} tanesi kusurlu, hasarlı ya da yanlış ürün nedeniyle.` : 'Satış verisi yok.', s: units ? 100 - rr * 400 - (bad.length / Math.max(1, units)) * 600 : 100, w: 20,
      job: bad.length ? [`${bad.length} iade kusur, hasar ya da yanlış ürün yüzünden. Paketlemeyi ve gönderim öncesi kontrolü sıkılaştır.`, '#iade', bad.length * 3] : rr > 0.08 ? ['İade oranın %8\'in üstünde. En çok iade alan ürünlerin ilanını düzelt.', '#yorum', 2] : null },
  ].map((m) => ({ ...m, s: Math.max(0, Math.min(100, Math.round(m.s))) }));
  const total = Math.round(M.reduce((a, m) => a + m.s * m.w, 0) / M.reduce((a, m) => a + m.w, 0));
  const jobs = M.filter((m) => m.job).sort((a, b) => b.job[2] * (100 - b.s) - a.job[2] * (100 - a.s));
  // Haftalık karşılaştırma: son 7 gün ve önceki 7 gün
  const wk = (a, b) => { const lo = now - a * DAYMS, hi = now - b * DAYMS, inW = (d) => { const t = +new Date(d); return t >= lo && t < hi; };
    const qa = qs.filter((x) => inW(x.asked_at)).map((x) => { const s2 = (x.drafts || []).map((d) => d.sent_at).filter(Boolean).sort()[0]; return s2 ? hrs(x.asked_at, s2) : null; }).filter((h) => h != null);
    const pw = pkgs.filter((p) => inW(p.date)), lw = lines.filter((l) => inW(l.order_date) && !CANCEL.includes(l.status)).reduce((t, l) => t + l.qty, 0), cw = cl.filter((c) => inW(c.claim_date)).length;
    return { q: qa.length ? qa.filter((h) => h <= 12).length / qa.length : null, qn: qa.length, uns: pw.filter((p) => p.status === 'UnSupplied').length, can: pw.filter((p) => p.status === 'Cancelled').length, pk: pw.length, ret: lw ? cw / lw : null }; };
  const W1 = wk(7, 0), W0 = wk(14, 7);
  const arrow = (a, b, better) => a == null || b == null || a === b ? '' : (better === 'up' ? a > b : a < b) ? ' <span class="up">▲ iyileşti</span>' : ' <span class="down">▼ kötüleşti</span>';
  const fmtP = (x) => x == null ? '-' : pct(x);
  const weekHtml = `<section class="pn-card"><h2>Bu hafta ve geçen hafta</h2><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ölçüt</th><th class="r">Son 7 gün</th><th class="r">Önceki 7 gün</th></tr></thead><tbody>
  <tr><td>12 saatte cevaplanan soru</td><td class="r">${fmtP(W1.q)}${arrow(W1.q, W0.q, 'up')}</td><td class="r">${fmtP(W0.q)}</td></tr>
  <tr><td>Tedarik edilemeyen paket</td><td class="r">${W1.uns}${arrow(W1.uns, W0.uns, 'down')}</td><td class="r">${W0.uns}</td></tr>
  <tr><td>İptal edilen paket</td><td class="r">${W1.can}${arrow(W1.can, W0.can, 'down')}</td><td class="r">${W0.can}</td></tr>
  <tr><td>İade oranı</td><td class="r">${fmtP(W1.ret)}${arrow(W1.ret, W0.ret, 'down')}</td><td class="r">${fmtP(W0.ret)}</td></tr>
  <tr><td>Paket sayısı</td><td class="r">${W1.pk}</td><td class="r">${W0.pk}</td></tr></tbody></table></div></section>`;
  box.innerHTML = `<div class="pn-kpis">${kpi('Calfa davranış puanı', total + '/100', 'son 30 gün', total < 70 ? 'warn' : '')}${kpi('Cevapsız soru', waiting.length, late ? late + ' tanesi 12 saati geçti' : '', late ? 'warn' : '')}${kpi('Kargolanmayı bekleyen', openPk.length, lateShip.length ? lateShip.length + ' paket gecikmede' : '', lateShip.length ? 'warn' : '')}${kpi('Tedarik edilemeyen', uns.length, '', uns.length ? 'warn' : '')}</div>
  ${weekHtml}<section class="pn-card"><h2>Sıradaki işler</h2>${jobs.length ? `<ol class="pn-jobs">${jobs.map((m) => `<li><div><b>${esc(m.job[0])}</b><small>${esc(m.n)}</small></div><a class="btn sm" href="${m.job[1]}">Aç</a></li>`).join('')}</ol>` : '<p class="pn-p">Puanını düşüren açık bir iş görünmüyor. Böyle devam.</p>'}</section>
  <section class="pn-card"><h2>Ölçümler</h2><div class="pn-bars">${M.map((m) => `<div class="pn-bar"><span>${m.n} <b>${m.v}</b></span><i><b style="width:${m.s}%" class="${m.s >= 80 ? 'ok' : m.s >= 60 ? 'wait' : 'bad'}"></b></i><small>${esc(m.d)}</small></div>`).join('')}</div>
  <p class="pn-sm">Bu puan Calfa'nın kendi hesabıdır. Trendyol'un resmi mağaza puanını satıcı panelinde görürsün; API'de paylaşılmıyor. Ağırlıklar: kargo %30, soru %25, tedarik %25, iade %20.</p></section>`;
}

// ---------- Yorum analizi
async function vYorum() {
  if (needStore()) return;
  view.innerHTML = headNo('Yorum ve iade analizi', 'Ürün yorumlarını yapıştır; Calfa şikâyetleri temalara ayırır, her biri için ilana ya da pakete dönük bir düzeltme önerir. Aynı ürünün iade nedenlerini de yanına koyar.') + '<div id="yo"></div>';
  if (!S.store.connected_at) { $('#yo').innerHTML = noConn(); return; }
  const [vs, cl] = await Promise.all([loadVariants(), loadClaims(30)]);
  const box = $('#yo'); if (!box) return;
  box.innerHTML = `<section class="pn-card"><form class="pn-form" id="f-yo">
  <label>Ürün (isteğe bağlı)<select name="b"><option value="">Seçme</option>${vs.map((v) => `<option value="${esc(v.barcode)}">${esc(vName(v))}</option>`).join('')}</select></label>
  <div id="yo-cl"></div>
  <label>Yorumlar<textarea name="t" rows="8" maxlength="20000" required placeholder="Trendyol'da ürün sayfasındaki yorumları kopyalayıp buraya yapıştır. Her yorum ayrı satırda olabilir."></textarea><small>Trendyol yorumları API'de paylaşmıyor; bu yüzden yapıştırman gerekiyor. Müşteri adlarını silmene gerek yok, Calfa kullanmaz.</small></label>
  <button class="btn pri" type="submit">Yorumları analiz et</button></form></section><div id="yo-out" aria-live="polite"></div><div id="yo-rm"></div>`;
  remindBox($('#yo-rm'), { kind: 'sikayet', h: 'Şikâyet cevap hatırlatması', p: 'Şikâyet platformlarına ya da Trendyol\'a gelen bir şikâyeti ekle; 48 saat dolmadan cevap vermeni hatırlatırım.', ph: 'Örnek: Kargo hasarı şikâyeti, sipariş 1234', url: '/panel.html#yorum', due: Date.now() + 40 * 3600000 });
  const f = $('#f-yo');
  const showCl = () => {
    const my = cl.filter((c) => c.barcode === f.b.value); const r = {}; for (const c of my) r[c.reason || 'Belirtilmemiş'] = (r[c.reason || 'Belirtilmemiş'] || 0) + 1;
    $('#yo-cl').innerHTML = f.b.value ? (my.length ? `<div class="pn-cur"><b>Bu ürünün son 30 gün iade nedenleri</b><p>${Object.entries(r).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)} (${n})`).join(', ')}</p></div>` : '<p class="pn-sm">Bu ürüne son 30 günde iade gelmemiş.</p>') : '';
  };
  f.b.addEventListener('change', showCl);
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'İnceleniyor… (15-20 sn)';
    const my = cl.filter((c) => c.barcode === f.b.value).map((c) => `[İADE NEDENİ] ${c.reason || ''} ${c.customer_note || ''}`).join('\n');
    const { data, error } = await sb.functions.invoke('ai-extra', { body: { store_id: S.store.id, action: 'reviews', text: f.t.value + (my ? '\n' + my : '') } });
    b.disabled = false; b.textContent = 'Yeniden analiz et';
    if (error || !data?.ok) return toast(await fnErr(error, data), true);
    const r = data.result, mx = Math.max(1, ...r.themes.map((t) => t.count));
    $('#yo-out').innerHTML = `<section class="pn-card"><h2>Özet</h2><p class="pn-p">${esc(r.summary)}</p>
    ${r.themes.length ? `<h2>Şikâyet temaları</h2><div class="pn-themes">${r.themes.map((t) => `<div class="pn-theme"><div class="pn-bar"><span>${esc(t.theme)}</span><i><b style="width:${t.count / mx * 100}%" class="wait"></b></i><small>${t.count}</small></div><p class="pn-sm">"${esc(t.example)}"</p><p><b>Öneri:</b> ${esc(t.fix)}</p></div>`).join('')}</div>` : ''}
    ${r.praise.length ? `<h2>Müşterilerin sevdiği</h2><ul class="pn-list">${r.praise.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="pn-sm">Bunları ilan başlığında ve ilk görselde öne çıkar.</p>` : ''}
    ${r.reply_tips.length ? `<h2>Olumsuz yoruma örnek cevap</h2>${r.reply_tips.map((x, i) => `<p class="pn-res" id="yo-r${i}">${esc(x)}</p><div class="pn-row"><button class="btn sm" type="button" data-copy="yo-r${i}">Kopyala</button></div>`).join('')}` : ''}
    <p class="pn-sm">AI analizidir; sayılar yapıştırdığın metne göredir.</p></section>`;
  });
}

// ---------- Rakip takibi (buybox geçmişi)
const spark = (pts, w = 160, h = 36) => {
  if (pts.length < 2) return '';
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const X = (x) => x1 === x0 ? w : (x - x0) / (x1 - x0) * (w - 4) + 2, Y = (y) => y1 === y0 ? h / 2 : h - 3 - (y - y0) / (y1 - y0) * (h - 6);
  return `<svg class="pn-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path d="${pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('')}"/></svg>`;
};
async function vRakip() {
  if (needStore()) return;
  view.innerHTML = head('Rakip takibi', 'Ürünlerindeki en iyi rakip fiyatının ve buybox sıranın son 30 gündeki hareketi. Calfa buybox\'ı saatte bir kontrol eder; her değişiklik buraya yazılır.') + '<div id="rk"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['buybox']);
  if (!S.store.connected_at) { $('#rk').innerHTML = noConn(); return; }
  const [vs, hist, bb] = await Promise.all([loadVariants(), q('buybox_history', '*', (x) => x.gte('at', sinceISO(30)).order('at'), 20000), q('buybox', '*')]);
  const box = $('#rk'); if (!box) return;
  if (!bb.length) { box.innerHTML = `<div class="pn-empty"><b>Buybox verisi yok.</b><span>"Trendyol'dan güncelle" ile çek; birkaç gün sonra hareketler görünmeye başlar.</span></div>`; return; }
  const vm = vmapOf(vs), by = new Map();
  for (const h of hist) { const a = by.get(h.barcode) || []; a.push(h); by.set(h.barcode, a); }
  const wk = Date.now() - 7 * DAYMS;
  const rows = bb.map((b) => {
    const h = by.get(b.barcode) || [], prices = h.map((x) => +x.buybox_price).filter((x) => x > 0);
    const old = [...h].reverse().find((x) => +new Date(x.at) <= wk) || h[0];
    const flips = h.reduce((a, x, i) => a + (i && (h[i - 1].buybox_order === 1) !== (x.buybox_order === 1) ? 1 : 0), 0);
    const chg = old && +old.buybox_price ? (+b.buybox_price - +old.buybox_price) / +old.buybox_price : 0;
    return { b, v: vm.get(b.barcode), h, min: prices.length ? Math.min(...prices) : null, max: prices.length ? Math.max(...prices) : null, chg, flips, last: h.length ? h[h.length - 1].at : b.checked_at };
  }).sort((x, y) => (y.b.buybox_order > 1) - (x.b.buybox_order > 1) || Math.abs(y.chg) - Math.abs(x.chg));
  const moved = rows.filter((r) => Math.abs(r.chg) >= 0.03).length, down = rows.filter((r) => r.chg <= -0.03).length;
  box.innerHTML = `<div class="pn-kpis">${kpi('Takip edilen ürün', rows.length)}${kpi('7 günde fiyatı oynayan', moved + ' ürün', '%3 ve üstü')}${kpi('Rakip fiyat kırdı', down + ' ürün', '', down ? 'warn' : '')}${kpi('Buybox başkasında', rows.filter((r) => r.b.buybox_order > 1).length + ' ürün')}</div>
  <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Senin fiyatın</th><th class="r">Buybox fiyatı</th><th class="r">7 gün</th><th class="r">30 gün aralığı</th><th>Hareket</th><th class="r">Sıran</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(r.v ? vName(r.v) : r.b.barcode)}<small class="pn-sm" style="display:block">${r.flips ? r.flips + ' kez el değiştirdi · ' : ''}son değişiklik ${esc(ago(r.last))}</small></td><td class="r">${tl(r.v?.sale_price)}</td><td class="r"><b>${tl(r.b.buybox_price)}</b></td><td class="r">${r.chg ? `<span class="${r.chg < 0 ? 'down' : 'up'}">${r.chg < 0 ? '▼' : '▲'} %${Math.abs(r.chg * 100).toFixed(1)}</span>` : '<span class="pn-sm">sabit</span>'}</td><td class="r nowrap">${r.min != null ? tl0(r.min) + ' - ' + tl0(r.max) : '-'}</td><td>${spark(r.h.filter((x) => +x.buybox_price > 0).map((x) => [+new Date(x.at), +x.buybox_price]))}</td><td class="r"><span class="pn-tag ${r.b.buybox_order === 1 ? 'ok' : 'bad'}">${r.b.buybox_order === 1 ? 'Sende' : (r.b.buybox_order || '-') + '.'}</span></td></tr>`).join('')}</tbody></table></div>
  <p class="pn-sm">Trendyol rakip mağazanın adını API'de paylaşmıyor; Calfa yalnızca aynı üründeki en iyi fiyatı ve senin sıranı görür. Fiyatı geri almak için <a href="#fiyat">Fiyat alarmı</a>'na git. Takip, bu özelliğin açıldığı günden itibaren birikir.</p>`;
}

// ---------- Anahtar kelime
async function vKelime() {
  if (needStore()) return;
  view.innerHTML = headNo('Anahtar kelime', 'Bir ürün seç; Calfa alıcının arama kutusuna yazacağı ifadeleri önerir ve hangilerinin başlığında ya da açıklamanda zaten geçtiğini işaretler.') + '<div id="kw"></div>';
  if (!S.store.connected_at) { $('#kw').innerHTML = noConn(); return; }
  const ps = await q('products', 'ext_id, title, description', (x) => x.order('title'), 1000);
  const box = $('#kw'); if (!box) return;
  if (!ps.length) { box.innerHTML = '<div class="pn-empty"><b>Ürün yok.</b><span><a href="#urunler">Ürünler</a> sayfasından Trendyol\'dan güncelle.</span></div>'; return; }
  box.innerHTML = `<section class="pn-card"><form class="pn-form" id="f-kw"><label>Ürün<select name="p">${ps.map((p) => `<option value="${esc(p.ext_id)}">${esc(p.title)}</option>`).join('')}</select></label><div id="kw-cur"></div><button class="btn pri" type="submit">İfadeleri bul</button></form></section><div id="kw-out" aria-live="polite"></div>`;
  const f = $('#f-kw'), cur = () => ps.find((p) => p.ext_id === f.p.value);
  const check = () => { // ücretsiz başlık kontrolü
    const p = cur(), t = p.title || '', words = trLow(t).split(/[^a-zçğıöşü0-9]+/i).filter((w) => w.length > 2), dup = [...new Set(words.filter((w, i) => words.indexOf(w) !== i))];
    const tips = [];
    if (t.length < 40) tips.push(`Başlık kısa (${t.length} karakter). Ürün türü, malzeme, renk ve kullanım alanını ekle.`);
    if (t.length > 100) tips.push(`Başlık uzun (${t.length} karakter); Trendyol 100 karakterden sonrasını kesebilir.`);
    if (dup.length) tips.push(`Tekrar eden kelime: ${dup.join(', ')}. Tekrar sıralamaya katkı vermez, yer kaplar.`);
    if (/[A-ZÇĞİÖŞÜ]{6,}/.test(t)) tips.push('Başlıkta tamamı büyük harf kelime var; okunurluğu düşürür.');
    if (/(en ucuz|indirim|kampanya|orijinal|%\d)/i.test(t)) tips.push('Başlıkta "indirim, en ucuz, orijinal" gibi ifadeler var; pazaryeri kurallarına takılabilir.');
    if (!(p.description || '').trim()) tips.push('Açıklama boş. Arama ifadelerinin bir kısmı açıklamada da geçmeli.');
    $('#kw-cur').innerHTML = `<div class="pn-cur"><b>Başlık</b><p>${esc(t)} <span class="pn-sm">(${t.length} karakter)</span></p>${tips.length ? `<b>Hızlı kontrol</b><ul class="pn-list warn">${tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="pn-sm">Hızlı kontrolde sorun görünmüyor.</p>'}</div>`;
  };
  f.p.addEventListener('change', () => { check(); $('#kw-out').innerHTML = ''; }); check();
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Hazırlanıyor… (15-20 sn)';
    const { data, error } = await sb.functions.invoke('ai-extra', { body: { store_id: S.store.id, action: 'keywords', product: f.p.value } });
    b.disabled = false; b.textContent = 'Yeniden bul';
    if (error || !data?.ok) return toast(await fnErr(error, data), true);
    const p = cur(), T = trLow(p.title), D = trLow(p.description), imp = { yuksek: 'Yüksek', orta: 'Orta', dusuk: 'Düşük' };
    const ks = data.result.keywords.map((k) => ({ ...k, inT: T.includes(trLow(k.term)), inD: D.includes(trLow(k.term)) })).sort((a, b) => ['yuksek', 'orta', 'dusuk'].indexOf(a.importance) - ['yuksek', 'orta', 'dusuk'].indexOf(b.importance));
    const miss = ks.filter((k) => k.where === 'baslik' && k.importance === 'yuksek' && !k.inT);
    $('#kw-out').innerHTML = `<section class="pn-card">${miss.length ? `<div class="pn-job"><small>Başlığa ekle</small><b>${miss.map((k) => esc(k.term)).join(', ')}</b></div>` : ''}
    <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>İfade</th><th>Önem</th><th>Nereye</th><th>Şu an</th></tr></thead><tbody>${ks.map((k) => `<tr><td><b>${esc(k.term)}</b></td><td><span class="pn-tag ${k.importance === 'yuksek' ? 'ok' : ''}">${imp[k.importance]}</span></td><td>${k.where === 'baslik' ? 'Başlık' : 'Açıklama'}</td><td>${k.inT ? '<span class="pn-tag ok">Başlıkta var</span>' : k.inD ? '<span class="pn-tag">Açıklamada var</span>' : '<span class="pn-tag bad">Yok</span>'}</td></tr>`).join('')}</tbody></table></div>
    ${data.result.avoid.length ? `<h2>Kullanma</h2><ul class="pn-list warn">${data.result.avoid.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    <p class="pn-res" id="kw-all" hidden>${esc(ks.map((k) => k.term).join(', '))}</p><div class="pn-row"><button class="btn sm" type="button" data-copy="kw-all">Hepsini kopyala</button><a class="btn sm pri" href="#ilan" id="kw-go">İlan yazarına aktar</a></div>
    <p class="pn-sm">Önem, AI'ın tahminidir; Trendyol arama hacmini paylaşmıyor. Ürününde olmayan bir özelliği ifade olarak kullanma.</p></section>`;
    $('#kw-go').addEventListener('click', () => { const use = [...miss, ...ks.filter((k) => !k.inT && !k.inD && !miss.includes(k))].map((k) => k.term); S.carry = { product: f.p.value, note: ('Ürüne uyuyorsa şu arama ifadelerini doğal biçimde kullan: ' + use.join(', ')).slice(0, 500) }; });
  });
}

// ---------- Muhasebe ve e-fatura
async function vMuhasebe() {
  if (needStore()) return;
  S.mper = S.mper || 'ay';
  view.innerHTML = head('Muhasebe', 'Muhasebecine vereceğin özet: satışlar ve KDV, Trendyol komisyonu, kesinti faturaları ve net hakediş. Tutarlar KDV dahil.') +
    `<div class="pn-tabs" role="tablist">${[['ay', 'Bu ay'], ['30', 'Son 30 gün']].map(([k, t]) => `<button role="tab" type="button" data-mp="${k}" aria-selected="${S.mper === k}">${t}</button>`).join('')}</div><div id="mu"><p class="pn-p">Yükleniyor…</p></div>`;
  bindSync(['orders']);
  for (const b of view.querySelectorAll('[data-mp]')) b.addEventListener('click', () => { S.mper = b.dataset.mp; vMuhasebe(); });
  if (!S.store.connected_at) { $('#mu').innerHTML = noConn(); return; }
  const from = S.mper === 'ay' ? (() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d; })() : new Date(Date.now() - 30 * DAYMS);
  const [lines0, st0] = await Promise.all([loadLines(31), q('settlements', '*', (x) => x.gte('tx_date', sinceISO(31)), 10000)]);
  const box = $('#mu'); if (!box) return;
  const lines = lines0.filter((l) => new Date(l.order_date) >= from && !CANCEL.includes(l.status)), st = st0.filter((r) => new Date(r.tx_date) >= from);
  const vat = {}; let rev = 0;
  for (const l of lines) { const r = +(l.vat_rate ?? 20), k = '%' + r; vat[k] = vat[k] || { base: 0, tax: 0, gross: 0 }; vat[k].gross += +l.revenue; vat[k].tax += +l.revenue * r / (100 + r); vat[k].base += +l.revenue * 100 / (100 + r); rev += +l.revenue; }
  const sale = st.filter((r) => r.kind === 'settlement' && r.tx_type === 'Sale'), ret = st.filter((r) => r.kind === 'settlement' && r.tx_type === 'Return');
  const com = sale.reduce((a, r) => a + absN(r.commission_amount), 0) - ret.reduce((a, r) => a + absN(r.commission_amount), 0);
  const ded = st.filter((r) => r.tx_type === 'DeductionInvoices'), dedAmt = ded.reduce((a, r) => a + absN((+r.debt || 0) - (+r.credit || 0)), 0);
  const inVat = (com + dedAmt) * 20 / 120, outVat = Object.values(vat).reduce((a, x) => a + x.tax, 0);
  const net = st.filter((r) => r.kind === 'settlement').reduce((a, r) => a + finSigned(r), 0) - dedAmt;
  const label = S.mper === 'ay' ? from.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }) : 'son 30 gün';
  box.innerHTML = `<div class="pn-kpis">${kpi('Satış (KDV dahil)', tl0(rev), lines.length + ' satır')}${kpi('Hesaplanan KDV', tl0(outVat), 'satışlardan')}${kpi('Komisyon + kesinti', tl0(com + dedAmt), 'içindeki KDV ' + tl0(inVat))}${kpi('Net hakediş', st.length ? tl0(net) : '-', st.length ? 'ekstreye göre' : 'Hakediş sayfasından güncelle')}</div>
  <div class="pn-cols"><section class="pn-card"><h2>KDV özeti (${esc(label)})</h2>${Object.keys(vat).length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Oran</th><th class="r">Matrah</th><th class="r">KDV</th><th class="r">Toplam</th></tr></thead><tbody>${Object.entries(vat).sort().map(([k, x]) => `<tr><td>${k}</td><td class="r">${tl(x.base)}</td><td class="r">${tl(x.tax)}</td><td class="r">${tl(x.gross)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="pn-p">Bu dönemde satış yok.</p>'}
  <p class="pn-sm">Tahmini ödenecek KDV farkı: <b>${tl(outVat - inVat)}</b> (alış faturalarının KDV'si hariç; onu muhasebecin ekler).</p></section>
  <section class="pn-card"><h2>Trendyol'dan gelecek faturalar</h2><ul class="pn-pay"><li><span>Komisyon faturası</span><b>${tl(com)}</b></li>${ded.length ? Object.entries(ded.reduce((a, r) => { const k = (r.description || 'Kesinti').replace(/\s*[A-Z]{2,}\d[\w./-]*\s*$/, '').slice(0, 50); a[k] = (a[k] || 0) + absN((+r.debt || 0) - (+r.credit || 0)); return a; }, {})).map(([k, v]) => `<li><span>${esc(k)}</span><b>${tl(v)}</b></li>`).join('') : ''}</ul><p class="pn-sm">Bu faturalar gider olarak işlenir; KDV'leri indirilebilir.</p></section></div>
  <section class="pn-card"><h2>Dosyalar</h2><div class="pn-row"><button class="btn" type="button" id="mu-s">Satış listesi (CSV)</button><button class="btn" type="button" id="mu-k">Komisyon ve kesintiler (CSV)</button><button class="btn" type="button" id="mu-v">KDV özeti (CSV)</button><button class="btn" type="button" id="mu-p">Yazdır / PDF</button></div>
  <p class="pn-sm">Satış listesi e-fatura ya da e-arşiv fatura kesmek için gereken sipariş, ürün, adet, tutar ve KDV oranını içerir. Calfa fatura kesmez; e-fatura için bir özel entegratör (genelde ücretli) ya da GİB e-Arşiv portalı gerekir. Listeyi entegratörüne ya da muhasebecine ver.</p></section>`;
  const day = new Date().toISOString().slice(0, 10);
  $('#mu-s').addEventListener('click', () => csvDl(`calfa-satislar-${day}.csv`, [['Tarih', 'Sipariş no', 'Paket', 'Barkod', 'Ürün', 'Adet', 'Tutar (KDV dahil)', 'KDV %', 'Matrah', 'KDV', 'Durum'], ...lines.map((l) => { const r = +(l.vat_rate ?? 20); return [new Date(l.order_date).toLocaleDateString('tr-TR'), l.order_number, l.package_id, l.barcode, l.product_name, l.qty, (+l.revenue).toFixed(2), r, (+l.revenue * 100 / (100 + r)).toFixed(2), (+l.revenue * r / (100 + r)).toFixed(2), l.status]; })]));
  $('#mu-k').addEventListener('click', () => csvDl(`calfa-komisyon-kesinti-${day}.csv`, [['Tarih', 'Tür', 'Sipariş no', 'Barkod', 'Açıklama', 'Komisyon %', 'Komisyon', 'Borç', 'Alacak'], ...st.map((r) => [new Date(r.tx_date).toLocaleDateString('tr-TR'), r.tx_type, r.order_number, r.barcode, r.description, r.commission_rate, r.commission_amount, r.debt, r.credit])]));
  $('#mu-v').addEventListener('click', () => csvDl(`calfa-kdv-${day}.csv`, [['Oran', 'Matrah', 'KDV', 'Toplam'], ...Object.entries(vat).map(([k, x]) => [k, x.base.toFixed(2), x.tax.toFixed(2), x.gross.toFixed(2)]), ['Komisyon+kesinti KDV', '', inVat.toFixed(2), (com + dedAmt).toFixed(2)]]));
  $('#mu-p').addEventListener('click', () => print());
}

// ---------- Stüdyo: tarayıcıda çalışan ürün fotoğrafı düzenleyici (ücretsiz, fotoğraf sunucuya gitmez)
const ST_SIZES = { '1200x1800': [1200, 1800], '1200x1200': [1200, 1200], '1080x1350': [1080, 1350], '1080x1080': [1080, 1080], '1080x1920': [1080, 1920] };
// Hazır modlar: formu tek seçimle doldurur. AI sahne gerektirenler sahne üretimini de başlatır.
const ST_MODES = {
  beyaz: ['Beyaz fon (ana görsel)', { size: '1200x1800', bg: 'white', shadow: true, dims: false, text: '' }],
  studyo: ['Stüdyo ışığı', { bg: 'grad', shadow: true, light: 108, contrast: 104 }],
  yasam: ['Yaşam alanı (AI salon)', { bg: 'scene', scene: 'salon', ai: 1 }],
  mutfak: ['Mutfak (AI)', { bg: 'scene', scene: 'mutfak', ai: 1 }],
  olcu: ['Ölçü görseli', { bg: 'white', dims: true, shadow: false }],
  ozellik: ['Özellik kartı (alt yazılı)', { bg: 'color', color: '#f3efe6', text: 'Örnek: %100 pamuk · Makinede yıkanır' }],
  mevsim: ['Mevsim sahnesi (AI kış)', { bg: 'scene', scene: 'kis', ai: 1 }],
  hediye: ['Hediye paketi', { bg: 'color', color: '#fdecef', text: 'Hediye paketiyle gönderilir' }],
  story: ['Kampanya / Story (9:16)', { size: '1080x1920', bg: 'color', color: '#14532d', text: 'Kampanya: Sepette %20 indirim' }],
  post: ['Sosyal medya gönderisi (1:1)', { size: '1080x1080', bg: 'grad', shadow: true }],
};
const loadImg = (file) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); });
// Kenarlardan taşma dolgusu: kenar rengine yakın ve kenara bağlı pikselleri arka plan sayar.
function cutBg(img, tol) {
  const W = Math.min(img.naturalWidth, 1600), H = Math.round(img.naturalHeight * W / img.naturalWidth);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), p = d.data, seen = new Uint8Array(W * H), st = [];
  const edge = []; for (let i = 0; i < W; i += 4) edge.push(i, (H - 1) * W + i); for (let j = 0; j < H; j += 4) edge.push(j * W, j * W + W - 1);
  const med = (k) => median(edge.map((i) => p[i * 4 + k]));
  const R = med(0), G = med(1), B = med(2), T = tol * tol * 3;
  const near = (i) => { const r = p[i * 4] - R, g = p[i * 4 + 1] - G, b = p[i * 4 + 2] - B; return r * r + g * g + b * b <= T; };
  for (const i of edge) if (!seen[i] && near(i)) { seen[i] = 1; st.push(i); }
  while (st.length) { const i = st.pop(), cx = i % W, cy = (i - cx) / W; for (const n of [cx > 0 ? i - 1 : -1, cx < W - 1 ? i + 1 : -1, cy > 0 ? i - W : -1, cy < H - 1 ? i + W : -1]) if (n >= 0 && !seen[n] && near(n)) { seen[n] = 1; st.push(n); } }
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let i = 0; i < W * H; i++) {
    if (seen[i]) { const cx = i % W, cy = (i - cx) / W, nb = (cx > 0 && !seen[i - 1]) || (cx < W - 1 && !seen[i + 1]) || (cy > 0 && !seen[i - W]) || (cy < H - 1 && !seen[i + W]); p[i * 4 + 3] = nb ? 110 : 0; }
    else { const cx = i % W, cy = (i - cx) / W; if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy; }
  }
  x.putImageData(d, 0, 0);
  const share = 1 - seen.reduce((a, v) => a + v, 0) / (W * H);
  return { c, box: x1 > x0 ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1] : [0, 0, W, H], share };
}
const SCN = { salon: 'Salon', mutfak: 'Mutfak tezgâhı', yatak: 'Yatak odası', doga: 'Bahçe', plaj: 'Plaj', ahsap: 'Ahşap masa', studyo: 'Pastel stüdyo', kis: 'Kış evi' };
function compose(src, o) {
  const [W, H] = ST_SIZES[o.size], out = document.createElement('canvas'); out.width = W; out.height = H; const x = out.getContext('2d');
  if (o.bg === 'scene' && o.scene) { const im = o.scene, k = Math.max(W / im.naturalWidth, H / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k; x.drawImage(im, (W - iw) / 2, (H - ih) / 2, iw, ih); }
  else if (o.bg === 'grad') { const g = x.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.max(W, H) * 0.75); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e6e8e6'); x.fillStyle = g; }
  else x.fillStyle = o.bg === 'color' ? o.color : '#ffffff';
  if (!(o.bg === 'scene' && o.scene)) x.fillRect(0, 0, W, H);
  const [bx, by, bw, bh] = src.box, pad = o.pad / 100, room = o.dims ? 0.16 : 0;
  const s = Math.min(W * (1 - 2 * pad - room) / bw, H * (1 - 2 * pad - room) / bh), dw = bw * s, dh = bh * s;
  const dx = (W - dw) / 2 + (o.dims ? W * room / 4 : 0), dy = (H - dh) / 2 - (o.dims ? H * room / 4 : 0) + (o.bg === 'scene' && o.scene ? (H - dh) * 0.3 : 0);
  if (o.shadow) { x.save(); x.fillStyle = 'rgba(0,0,0,.16)'; x.filter = 'blur(18px)'; x.beginPath(); x.ellipse(dx + dw / 2, dy + dh - 4, dw * 0.42, Math.max(8, dh * 0.035), 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  x.filter = `brightness(${o.light}%) contrast(${o.contrast}%)`; x.drawImage(src.c, bx, by, bw, bh, dx, dy, dw, dh); x.filter = 'none';
  if (o.dims && (o.w || o.h)) {
    x.strokeStyle = '#14532d'; x.fillStyle = '#14532d'; x.lineWidth = 5; x.font = `700 ${Math.round(W / 22)}px Figtree, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const arrow = (x0, y0, x1, y1) => { x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); for (const [ax, ay, bx2, by2] of [[x0, y0, x1, y1], [x1, y1, x0, y0]]) { const a = Math.atan2(by2 - ay, bx2 - ax); x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + 16 * Math.cos(a + 0.45), ay + 16 * Math.sin(a + 0.45)); x.lineTo(ax + 16 * Math.cos(a - 0.45), ay + 16 * Math.sin(a - 0.45)); x.closePath(); x.fill(); } };
    if (o.w) { const yy = dy + dh + H * 0.05; arrow(dx, yy, dx + dw, yy); x.fillText(o.w + ' cm', dx + dw / 2, yy + W / 20); }
    if (o.h) { const xx = dx - W * 0.05; arrow(xx, dy, xx, dy + dh); x.save(); x.translate(xx - W / 20, dy + dh / 2); x.rotate(-Math.PI / 2); x.fillText(o.h + ' cm', 0, 0); x.restore(); }
  }
  if (o.text) { x.fillStyle = 'rgba(20,83,45,.92)'; const th = Math.round(H * 0.07); x.fillRect(0, H - th, W, th); x.fillStyle = '#fff'; x.font = `600 ${Math.round(th * 0.42)}px Figtree, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.text.slice(0, 48), W / 2, H - th / 2); }
  return out;
}
function vStudyo() {
  if (needStore()) return;
  S.stImgs = S.stImgs || [];
  view.innerHTML = headNo('Stüdyo', 'Ürün fotoğrafının arka planını beyaza çevir, Trendyol ölçüsüne getir, gölge ve ölçü oku ekle. Fotoğrafların bilgisayarından çıkmaz; her şey tarayıcında yapılır.') + `
  <section class="pn-card"><form class="pn-form pn-calc" id="f-st"><label class="pn-drop">Fotoğraf seç (birden fazla olabilir)<input type="file" name="f" accept="image/jpeg,image/png,image/webp" multiple></label>
  <label>Hazır mod<select name="mode"><option value="">Seç (isteğe bağlı)</option>${Object.entries(ST_MODES).map(([k, [t]]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
  <div class="pn-grid">
    <label>Ölçü<select name="size"><option value="1200x1800">1200 × 1800 (Trendyol önerisi)</option><option value="1200x1200">1200 × 1200 kare</option><option value="1080x1350">1080 × 1350 (sosyal medya)</option><option value="1080x1080">1080 × 1080 gönderi</option><option value="1080x1920">1080 × 1920 story</option></select></label>
    <label>Arka plan<select name="bg"><option value="white">Beyaz</option><option value="grad">Stüdyo (yumuşak gri)</option><option value="color">Renkli</option><option value="scene">AI sahne</option></select></label>
    <label>Renk<input type="color" name="color" value="#f3efe6"></label>
    <label>AI sahne<span class="pn-row"><select name="scene">${Object.entries(SCN).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select><button class="btn sm" type="button" id="st-gen">Sahne üret</button></span></label>
    <label>Sahneye not (isteğe bağlı)<input name="note" maxlength="120" placeholder="Örnek: ahşap raf, sabah ışığı"></label>
    <label>Arka planı temizle<select name="cut"><option value="1">Evet, düz zeminli fotoğraf</option><option value="0">Hayır, sadece ölçüye getir</option></select></label>
    <label>Temizleme hassasiyeti<input type="range" name="tol" min="8" max="80" value="34"></label>
    <label>Kenar boşluğu<input type="range" name="pad" min="2" max="20" value="7"></label>
    <label>Parlaklık<input type="range" name="light" min="80" max="130" value="104"></label>
    <label>Kontrast<input type="range" name="contrast" min="85" max="125" value="102"></label>
    <label class="pn-sw"><input type="checkbox" name="shadow" checked> Gölge</label>
    <label class="pn-sw"><input type="checkbox" name="dims"> Ölçü okları</label>
    <label>Genişlik (cm)<input name="w" inputmode="decimal" placeholder="Örnek: 50"></label>
    <label>Yükseklik (cm)<input name="h" inputmode="decimal" placeholder="Örnek: 70"></label>
    <label>Alt yazı (isteğe bağlı)<input name="text" maxlength="48" placeholder="Örnek: %100 pamuk"></label>
  </div></form></section>
  <div class="pn-row pn-tools"><span class="pn-sm" id="st-n"></span><span class="pn-row"><a class="btn sm" href="#video">Bu fotoğraflarla video yap</a><button class="btn pri" type="button" id="st-dl" disabled>Hepsini indir (JPG)</button></span></div>
  <div class="pn-shots" id="st-out"></div>
  <p class="pn-sm">Arka plan temizleme düz ya da açık renkli zeminde çekilmiş fotoğraflarda iyi çalışır. Ürün zemine çok yakın renkteyse hassasiyeti düşür. Trendyol ana görselde beyaz zemin ister; ikinci ve sonraki görsellerde stüdyo, renkli zemin ya da AI sahne kullanabilirsin. AI sahne yalnızca arka planı üretir, ürünün kendisi senin fotoğrafındır; günde 10 sahne hakkın var.</p>`;
  const f = $('#f-st');
  const opts = () => ({ scene: S.stScene || null, size: f.size.value, bg: f.bg.value, color: f.color.value, pad: +f.pad.value, light: +f.light.value, contrast: +f.contrast.value, shadow: f.shadow.checked, dims: f.dims.checked, w: f.w.value.trim(), h: f.h.value.trim(), text: f.text.value.trim() });
  let cuts = [];
  const prep = () => { cuts = S.stImgs.map(({ img, name }) => { if (f.cut.value === '1') return { ...cutBg(img, +f.tol.value), name }; const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); return { c, box: [0, 0, c.width, c.height], share: 1, name }; }); };
  const draw = () => {
    const o = opts(); S.stOut = cuts.map((s) => ({ c: compose(s, o), name: s.name, share: s.share }));
    $('#st-out').innerHTML = S.stOut.map((r, i) => `<figure><img alt="${esc(r.name)} düzenlenmiş" src="${r.c.toDataURL('image/jpeg', 0.8)}"><figcaption>${esc(r.name)}${r.share > 0.97 && f.cut.value === '1' ? ' · <span class="neg">zemin bulunamadı, hassasiyeti artır</span>' : ''}<button class="btn sm" type="button" data-dl="${i}">İndir</button></figcaption></figure>`).join('');
    $('#st-n').textContent = S.stOut.length ? S.stOut.length + ' fotoğraf' : 'Fotoğraf seçilmedi'; $('#st-dl').disabled = !S.stOut.length;
  };
  const dl = (r) => { const a = document.createElement('a'); a.download = 'calfa-' + r.name.replace(/\.[^.]+$/, '') + '.jpg'; a.href = r.c.toDataURL('image/jpeg', 0.92); document.body.append(a); a.click(); a.remove(); };
  f.f.addEventListener('change', async () => {
    const files = [...f.f.files].slice(0, 12);
    S.stImgs = []; for (const file of files) { try { S.stImgs.push({ img: await loadImg(file), name: file.name }); } catch (_) { toast(file.name + ' açılamadı.', true); } }
    prep(); draw();
  });
  if (S.stFiles?.length) { try { const dt = new DataTransfer(); S.stFiles.forEach((x) => dt.items.add(x)); f.f.files = dt.files; f.f.dispatchEvent(new Event('change')); } catch (_) {} S.stFiles = null; }
  f.mode.addEventListener('change', () => {
    const m = ST_MODES[f.mode.value]; if (!m) return; const o = m[1];
    for (const k of ['size', 'bg', 'color', 'light', 'contrast', 'scene', 'text']) if (o[k] !== undefined) f[k].value = o[k];
    for (const k of ['shadow', 'dims']) if (o[k] !== undefined) f[k].checked = o[k];
    if (o.dims) toast('Genişlik ve yüksekliği cm olarak yaz.');
    if (o.ai && !S.stScene) toast('Bu mod için "Sahne üret" düğmesine bas.');
    draw();
  });
  let t; f.addEventListener('input', (e) => { if (['f', 'mode', 'note'].includes(e.target.name)) return; clearTimeout(t); t = setTimeout(() => { if (['tol', 'cut'].includes(e.target.name)) prep(); draw(); }, 160); });
  $('#st-out').addEventListener('click', (e) => { const b = e.target.closest('[data-dl]'); if (b) dl(S.stOut[+b.dataset.dl]); });
  $('#st-dl').addEventListener('click', () => S.stOut.forEach((r, i) => setTimeout(() => dl(r), i * 300)));
  $('#st-gen').addEventListener('click', async (e) => {
    const b = e.target; b.disabled = true; b.textContent = 'Üretiliyor…';
    try {
      const { data: { session } } = await sb.auth.getSession();
      const r = await fetch('/api/scene', { method: 'POST', headers: { authorization: 'Bearer ' + (session?.access_token || ''), 'content-type': 'application/json' }, body: JSON.stringify({ scene: f.scene.value, note: f.note.value.trim() }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.image) throw new Error(r.status === 429 ? 'Bugünkü sahne hakkın doldu (günde 10). Yarın yenilenir.' : r.status === 401 ? 'Oturumun düşmüş; sayfayı yenile.' : 'Sahne üretilemedi, birazdan tekrar dene.');
      S.stScene = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = d.image; });
      f.bg.value = 'scene'; draw(); toast('Sahne hazır. Beğenmezsen tekrar üret.');
    } catch (x) { toast(x.message || 'Sahne üretilemedi.', true); }
    b.disabled = false; b.textContent = 'Sahne üret';
  });
  if (S.stImgs.length) { prep(); draw(); } else $('#st-n').textContent = 'Fotoğraf seçilmedi';
}

// ---------- Stüdyo video: fotoğraflardan kısa ürün videosu (tarayıcıda kaydedilir)
function vVideo() {
  if (needStore()) return;
  const fromSt = (S.stOut || []).length;
  view.innerHTML = headNo('Stüdyo video', 'Ürün fotoğraflarından yavaş yakınlaşan, geçişli kısa bir video yap. Video tarayıcında hazırlanır; ses eklenmez.') + `
  <section class="pn-card"><form class="pn-form pn-calc" id="f-vd"><label class="pn-drop">Fotoğraf seç (2-8 adet)<input type="file" name="f" accept="image/*" multiple></label>
  ${fromSt ? `<label class="pn-sw"><input type="checkbox" name="st" checked> Stüdyo'da düzenlediğim ${fromSt} fotoğrafı kullan</label>` : ''}
  <div class="pn-grid"><label>Format<select name="fmt"><option value="1080x1920">Dikey 9:16 (Reels, ürün videosu)</option><option value="1080x1080">Kare 1:1</option><option value="1080x1350">4:5</option></select></label>
  <label>Fotoğraf başına süre<select name="dur"><option value="2">2 sn</option><option value="2.5" selected>2,5 sn</option><option value="3.5">3,5 sn</option><option value="t10">Toplam 10 sn</option><option value="t15">Toplam 15 sn</option></select></label>
  <label>Üst yazı<input name="t1" maxlength="40" placeholder="Örnek: Keten gömlek"></label><label>Alt yazı<input name="t2" maxlength="40" placeholder="Örnek: 549 TL · Ücretsiz kargo"></label></div>
  <button class="btn pri" type="submit">Videoyu hazırla</button></form></section>
  <div id="vd-out" aria-live="polite"></div>
  <p class="pn-sm">Tarayıcın MP4 kaydını destekliyorsa MP4, desteklemiyorsa WebM indirilir. Trendyol'a yüklemek için MP4 gerekir; WebM'i ücretsiz bir dönüştürücüyle çevirebilirsin. Chrome ve Safari'nin güncel sürümleri genelde MP4 kaydeder.</p>`;
  const f = $('#f-vd');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    let imgs = [];
    if (f.st?.checked) imgs = S.stOut.map((r) => r.c);
    for (const file of [...(f.f.files || [])]) { try { imgs.push(await loadImg(file)); } catch (_) {} }
    imgs = imgs.slice(0, 8);
    if (imgs.length < 2) return toast('En az 2 fotoğraf seç.', true);
    if (!window.MediaRecorder) return toast('Tarayıcın video kaydını desteklemiyor. Chrome ile dene.', true);
    const [W, H] = f.fmt.value.split('x').map(Number), per = f.dur.value[0] === 't' ? +f.dur.value.slice(1) / imgs.length : +f.dur.value, fade = Math.min(0.5, per / 3), total = imgs.length * per;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const type = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 6_000_000 }), parts = [];
    rec.ondataavailable = (ev) => ev.data.size && parts.push(ev.data);
    const b = f.querySelector('[type=submit]'); b.disabled = true;
    const cover = (im, k, z) => { const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, s = Math.max(W / iw, H / ih) * z, dw = iw * s, dh = ih * s; x.drawImage(im, (W - dw) / 2 + (k % 2 ? -1 : 1) * (z - 1) * W * 0.3, (H - dh) / 2, dw, dh); };
    const frame = (t) => {
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
      const i = Math.min(imgs.length - 1, Math.floor(t / per)), lt = t - i * per;
      x.globalAlpha = 1; cover(imgs[i], i, 1 + 0.1 * lt / per);
      if (lt > per - fade && i < imgs.length - 1) { x.globalAlpha = (lt - (per - fade)) / fade; cover(imgs[i + 1], i + 1, 1); x.globalAlpha = 1; }
      x.textAlign = 'center'; x.textBaseline = 'middle';
      if (f.t1.value) { x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(0, H * 0.06, W, H * 0.08); x.fillStyle = '#14532d'; x.font = `700 ${Math.round(H * 0.035)}px Figtree, sans-serif`; x.fillText(f.t1.value, W / 2, H * 0.1); }
      if (f.t2.value) { x.fillStyle = '#14532d'; x.fillRect(0, H * 0.86, W, H * 0.08); x.fillStyle = '#f6b81a'; x.font = `700 ${Math.round(H * 0.033)}px Figtree, sans-serif`; x.fillText(f.t2.value, W / 2, H * 0.9); }
    };
    frame(0); rec.start(250);
    const t0 = performance.now();
    await new Promise((done) => { const tick = () => { const t = (performance.now() - t0) / 1000; b.textContent = `Kaydediliyor… ${Math.min(100, Math.round(t / total * 100))}%`; frame(Math.min(t, total - 0.01)); if (t < total) requestAnimationFrame(tick); else done(); }; requestAnimationFrame(tick); });
    rec.stop(); await new Promise((r) => (rec.onstop = r));
    b.disabled = false; b.textContent = 'Yeniden hazırla';
    const blob = new Blob(parts, { type: type.split(';')[0] }), url = URL.createObjectURL(blob), ext = type.includes('mp4') ? 'mp4' : 'webm';
    $('#vd-out').innerHTML = `<section class="pn-card"><video class="pn-video" src="${url}" controls playsinline muted loop></video><div class="pn-row"><a class="btn pri" href="${url}" download="calfa-urun-videosu.${ext}">Videoyu indir (${ext.toUpperCase()}, ${(blob.size / 1048576).toFixed(1)} MB)</a></div></section>`;
  });
}

// ---------- Pazar araştırması: rakip fiyatlarından doğru fiyat aralığı
async function vArastirma() {
  if (needStore()) return;
  view.innerHTML = headNo('Pazar araştırması', 'Bir ürünün pazardaki fiyat dağılımını çıkar: rakip fiyatlarını yapıştır, Calfa ortanca fiyatı, normal aralığı ve aykırı fiyatları bulur; maliyetine göre hangi fiyatta ne kadar kazanacağını gösterir.') + '<div id="pa"></div>';
  const [vs, bb] = await Promise.all([S.store.connected_at ? loadVariants() : [], S.store.connected_at ? q('buybox', '*') : []]);
  const box = $('#pa'); if (!box) return;
  const bm = new Map(bb.map((b) => [b.barcode, b]));
  box.innerHTML = `<section class="pn-card"><form class="pn-form" id="f-pa">
  <label>Ürünün (isteğe bağlı, kâr hesabı için)<select name="b"><option value="">Seçme</option>${vs.map((v) => `<option value="${esc(v.barcode)}">${esc(vName(v))}</option>`).join('')}</select></label>
  <div class="pn-row" id="pa-links"></div>
  <label>Rakip fiyatları<textarea name="p" rows="5" placeholder="Arama sonuçlarındaki fiyatları yaz ya da yapıştır. Örnek: 499,90  529  549,99  612  389"></textarea><small>Her fiyatı boşluk, satır ya da noktalı virgülle ayır. En az 4 fiyat gir; 10-20 fiyat daha doğru sonuç verir.</small></label>
  <label>Hedef<select name="goal"><option value="fast">Hızlı satış (alt çeyrek)</option><option value="mid" selected>Dengeli (ortanca)</option><option value="margin">Marj (üst çeyrek)</option></select></label></form></section><div id="pa-out" aria-live="polite"></div>`;
  const f = $('#f-pa');
  const links = () => { const v = vs.find((x) => x.barcode === f.b.value), qy = encodeURIComponent(v ? v.title : ''); $('#pa-links').innerHTML = v ? `<a class="btn sm" target="_blank" rel="noopener" href="https://www.trendyol.com/sr?q=${qy}">Trendyol'da ara</a><a class="btn sm" target="_blank" rel="noopener" href="https://www.hepsiburada.com/ara?q=${qy}">Hepsiburada'da ara</a><span class="pn-sm">Sonuçlardaki fiyatları aşağıya yaz.</span>` : ''; };
  const draw = () => {
    const ps = (f.p.value.match(/\d[\d.]*(,\d+)?/g) || []).map(numIn).filter((n) => n > 0);
    const v = vs.find((x) => x.barcode === f.b.value), bbp = v && bm.get(v.barcode)?.buybox_price;
    if (bbp && !ps.length) f.p.placeholder = `Bu ürünün buybox fiyatı ${fmtIn(+bbp)} TL. Diğer satıcıların fiyatlarını da ekle.`;
    const out = $('#pa-out');
    if (ps.length < 4) { out.innerHTML = ps.length ? `<p class="pn-sm">${ps.length} fiyat okundu; en az 4 gerekli.</p>` : ''; return; }
    const s = [...ps].sort((a, b) => a - b), q1 = quant(s, 0.25), q2 = quant(s, 0.5), q3 = quant(s, 0.75), iqr = q3 - q1;
    const lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr, odd = s.filter((x) => x < lo || x > hi), clean = s.filter((x) => x >= lo && x <= hi);
    const target = Math.round(({ fast: q1 * 0.99, mid: q2, margin: q3 })[f.goal.value] * 100) / 100;
    const i = v && v.cost != null ? { cost: +v.cost, commission: +(v.commission ?? 0), vat: +(v.vat_rate ?? 20), cargo: +(v.cargo_cost ?? 0), other: +(v.other_cost ?? 0) } : null;
    const pr = (p) => i ? profit({ ...i, price: p }) : null, be = i ? priceFor(0, i) : null, rank = v ? s.filter((x) => x < +v.sale_price).length + 1 : null;
    const W = 100, min = clean[0], max = clean[clean.length - 1], X = (n) => max === min ? 50 : Math.max(0, Math.min(100, (n - min) / (max - min) * W));
    out.innerHTML = `<div class="pn-kpis">${kpi('Ortanca fiyat', tl(q2), s.length + ' fiyat')}${kpi('Normal aralık', tl0(q1) + ' - ' + tl0(q3), 'fiyatların yarısı burada')}${kpi('Önerilen fiyat', tl(target), pr(target) ? 'birim kâr ' + tl(pr(target).net) : 'maliyet seçilmedi', pr(target)?.net < 0 ? 'warn' : '')}${v ? kpi('Senin fiyatın', tl(v.sale_price), `${s.length + 1} satıcı içinde ${rank}. en ucuz`) : ''}</div>
    <section class="pn-card"><h2>Fiyat dağılımı</h2><div class="pn-range"><i style="left:${X(q1)}%;width:${X(q3) - X(q1)}%"></i>${clean.map((n) => `<span style="left:${X(n)}%" title="${tl(n)}"></span>`).join('')}${v ? `<b style="left:${X(+v.sale_price)}%" title="Senin fiyatın">Sen</b>` : ''}${be && be >= min && be <= max ? `<em style="left:${X(be)}%" title="Başabaş">Başabaş</em>` : ''}</div><div class="pn-row pn-sm" style="justify-content:space-between"><span>${tl0(min)}</span><span>${tl0(max)}</span></div>
    ${odd.length ? `<p class="pn-sm">Aykırı oldukları için hesaba katılmayan fiyatlar: ${odd.map(tl0).join(', ')}. Bunlar farklı bir ürün, set ya da hatalı fiyat olabilir.</p>` : ''}
    ${i ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Fiyat</th><th class="r">Birim kâr</th><th class="r">Marj</th></tr></thead><tbody>${[['Alt çeyrek', q1], ['Ortanca', q2], ['Üst çeyrek', q3], ['Başabaş', be]].filter((r) => r[1]).map(([n, p]) => { const r = pr(p); return `<tr><td>${n} · ${tl(p)}</td><td class="r"><b class="${r.net < 0 ? 'neg' : ''}">${tl(r.net)}</b></td><td class="r">${pct(r.margin)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="pn-sm">Kâr hesabı için yukarıdan ürününü seç ve maliyetini <a href="#urunler">Ürünler</a> sayfasında gir.</p>'}
    ${v && can(v) ? `<div class="pn-row"><a class="btn" href="#toplu">Fiyatı Toplu düzenlemeden değiştir</a></div>` : ''}</section>`;
  };
  const can = () => canWrite();
  f.b.addEventListener('change', () => { links(); draw(); }); f.addEventListener('input', draw); links();
}

// ---------- Reklam yöneticisi: reklam raporundan gerçek kâr
async function vReklam() {
  if (needStore()) return;
  view.innerHTML = headNo('Reklam yöneticisi', 'Trendyol reklam raporundaki harcama ve satışları gir ya da CSV olarak yükle; Calfa reklamın gerçekten kâr ettirip ettirmediğini, ürün maliyetini ve komisyonu da hesaba katarak söyler.') + '<div id="rl"><p class="pn-p">Yükleniyor…</p></div>';
  const [vs, rows0, bud] = await Promise.all([S.store.connected_at ? loadVariants() : [], q('ad_reports', '*', (x) => x.order('period_end', { ascending: false }), 2000), q('rules', 'id, params, on', (x) => x.eq('kind', 'ad_budget'), 1)]);
  const box = $('#rl'); if (!box) return;
  // Günlük bütçe sınırı: son 7 günde biten rapor satırlarının günlük ortalama harcaması sınırla karşılaştırılır.
  const br = bud[0], lim = br?.on ? +br.params?.daily : null, rec7 = rows0.filter((r) => new Date(r.period_end) >= new Date(Date.now() - 7 * DAYMS));
  const days7 = rec7.length ? Math.max(1, Math.round((Math.max(...rec7.map((r) => +new Date(r.period_end))) - Math.min(...rec7.map((r) => +new Date(r.period_start)))) / DAYMS) + 1) : 0;
  const perDay = days7 ? rec7.reduce((a, r) => a + +r.spend, 0) / days7 : null;
  const budHtml = `<section class="pn-card"><h2>Günlük bütçe sınırı ${lim && perDay != null && perDay > lim ? '<span class="pn-tag bad">Sınır aşıldı</span>' : lim ? '<span class="pn-tag ok">Açık</span>' : ''}</h2>
  <p class="pn-p">${perDay != null ? `Son 7 günde günlük ortalama reklam harcaman <b>${tl0(perDay)}</b>.` : 'Son 7 güne ait reklam satırı yok.'} ${lim ? `Sınırın ${tl0(lim)}.${perDay != null && perDay > lim ? ` <b class="neg">Sınırı ${tl0(perDay - lim)} aşıyorsun; Trendyol reklam panelinde günlük bütçeyi düşür.</b>` : ''}` : 'Sınır koyarsan aşıldığında burada, Özet\'te ve anlık bildirimle uyarı görürsün.'}</p>
  ${canWrite() ? `<form class="pn-form pn-calc" id="f-bud"><div class="pn-grid"><label>Günlük sınır (TL)<input name="d" inputmode="decimal" value="${br?.params?.daily != null ? fmtIn(br.params.daily) : ''}" placeholder="Örnek: 300"></label></div><div class="pn-row"><button class="btn pri" type="submit">Kaydet</button>${br?.on ? '<button class="btn" type="button" id="bud-off">Sınırı kaldır</button>' : ''}</div></form>` : ''}
  <p class="pn-sm">Bütçeyi Calfa değiştirmez; Trendyol reklam bütçesini API'de açmıyor. Sınırı aşınca uyarır, değişikliği sen yaparsın.</p></section>`;
  const vm = vmapOf(vs), today = new Date().toISOString().slice(0, 10), wkAgo = new Date(Date.now() - 6 * DAYMS).toISOString().slice(0, 10);
  const rows = rows0.map((r) => {
    const v = r.barcode ? vm.get(r.barcode) : vs.find((x) => trLow(x.title) === trLow(r.name)), p = v ? vProfit(v) : null;
    const roas = +r.spend ? +r.revenue / +r.spend : null, m = p && v.sale_price ? p.net / +v.sale_price : null;
    const be = m > 0 ? 1 / m : null, net = m != null ? +r.revenue * m - +r.spend : null;
    const st = m == null ? ['', 'Maliyet gir'] : m <= 0 ? ['bad', 'Ürün reklamsız da zararda'] : roas == null ? ['', '-'] : roas < be ? ['bad', 'Zarar: bütçeyi kıs ya da teklifi düşür'] : roas < be * 1.4 ? ['wait', 'Başabaşa yakın: hedeflemeyi daralt'] : ['ok', 'Kârlı: bütçeyi artırmayı dene'];
    return { r, v, roas, be, net, st };
  });
  const sp = rows.reduce((a, x) => a + +x.r.spend, 0), rv = rows.reduce((a, x) => a + +x.r.revenue, 0), nk = rows.filter((x) => x.net != null), nt = nk.reduce((a, x) => a + x.net, 0);
  const validAds=rows.filter(({r})=>+r.spend>0&&r.period_start<=r.period_end&&r.period_end<=today&&Number.isFinite(Date.parse(r.period_start))&&Number.isFinite(Date.parse(r.period_end)));
  const lastAd=validAds[0]?.r;
  const periodRows=validAds.filter(({r})=>r.period_start===lastAd.period_start&&r.period_end===lastAd.period_end);
  const budgetPlan=(window.calfaAdPlan||(()=>''))(periodRows.map(({r,net})=>({
    name:r.name||r.barcode,spend:+r.spend,revenue:+r.revenue,orders:+r.orders,clicks:+r.clicks,net,
    days:1+Math.round((Date.parse(r.period_end)-Date.parse(r.period_start))/DAYMS)
  })),lim,lastAd?'Son rapor dönemi · '+lastAd.period_start+' – '+lastAd.period_end+' · '+periodRows.length+' satır. Aynı tarih aralığındaki harcamalar dahil':'');
  box.innerHTML = `${rows.length ? `<div class="pn-kpis">${kpi('Reklam harcaması', tl0(sp))}${kpi('Reklam cirosu', tl0(rv))}${kpi('ROAS', sp ? fmtIn((rv / sp).toFixed(2)) + 'x' : '-', 'harcanan 1 TL için ciro')}${kpi('Reklam sonrası net kâr', nk.length ? tl0(nt) : '-', nk.length < rows.length ? `${rows.length - nk.length} satırda maliyet yok` : '', nt < 0 ? 'warn' : '')}</div>` : ''}
  ${budgetPlan}${budHtml}${canWrite() ? `<section class="pn-card"><h2>Rapor satırı ekle</h2><form class="pn-form pn-calc" id="f-rl"><div class="pn-grid">
    <label>Başlangıç<input type="date" name="ps" value="${wkAgo}" required></label><label>Bitiş<input type="date" name="pe" value="${today}" required></label>
    <label>Ürün<select name="b"><option value="">Ürün dışı (kampanya adı yaz)</option>${vs.map((v) => `<option value="${esc(v.barcode)}">${esc(vName(v))}</option>`).join('')}</select></label>
    <label>Kampanya ya da ürün adı<input name="n" maxlength="120" placeholder="Ürün seçtiysen boş bırak"></label>
    <label>Harcama (TL)<input name="sp" inputmode="decimal" required></label><label>Reklamdan gelen ciro (TL)<input name="rv" inputmode="decimal" required></label>
    <label>Sipariş<input name="o" inputmode="numeric" value="0"></label><label>Tıklama<input name="c" inputmode="numeric"></label></div>
    <div class="pn-row"><button class="btn pri" type="submit">Ekle</button><label class="btn">CSV yükle<input type="file" accept=".csv,text/csv" id="rl-csv" hidden></label></div>
    <small class="pn-sm">CSV'de "ürün/kampanya", "harcama", "ciro/satış", "sipariş", "tıklama", isteğe bağlı "barkod" sütunları olsun; başlık adları esnek okunur. Trendyol reklam raporunu Excel'den CSV olarak kaydedebilirsin.</small></form></section>` : ''}
  ${rows.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Dönem</th><th>Ürün / kampanya</th><th class="r">Harcama</th><th class="r">Ciro</th><th class="r">ROAS</th><th class="r">Başabaş ROAS</th><th class="r">Net kâr</th><th>Öneri</th><th></th></tr></thead><tbody>${rows.map((x) => `<tr data-id="${esc(x.r.id)}"><td class="nowrap">${new Date(x.r.period_start).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} - ${new Date(x.r.period_end).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</td><td>${esc(x.v ? vName(x.v) : x.r.name)}</td><td class="r">${tl(x.r.spend)}</td><td class="r">${tl(x.r.revenue)}</td><td class="r">${x.roas != null ? fmtIn(x.roas.toFixed(2)) + 'x' : '-'}</td><td class="r">${x.be ? fmtIn(x.be.toFixed(2)) + 'x' : '-'}</td><td class="r">${x.net != null ? `<b class="${x.net < 0 ? 'neg' : ''}">${tl(x.net)}</b>` : '-'}</td><td><span class="pn-tag ${x.st[0]}">${x.st[1]}</span></td><td>${canWrite() ? '<button class="btn sm danger" type="button" data-del>Sil</button>' : ''}</td></tr>`).join('')}</tbody></table></div>
  <p class="pn-sm">Başabaş ROAS = 1 / reklamsız birim marj. ROAS bunun altındaysa reklam, sattığı ürünün kârından fazlasını yiyor. Net kâr: reklam cirosu × ürün marjı - reklam harcaması.</p>` : '<div class="pn-empty"><b>Henüz reklam verisi yok.</b><span>Trendyol satıcı panelinde Reklam yönetimi raporundaki harcama ve ciroyu buraya gir. Trendyol reklam verisini API\'de paylaşmıyor.</span></div>'}`;
  $('#f-bud')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const d = numIn(e.target.d.value); if (d == null || d <= 0) return toast('Geçerli bir günlük tutar gir.', true);
    const { error } = br ? await sb.from('rules').update({ on: true, params: { daily: d } }).eq('id', br.id) : await sb.from('rules').insert({ store_id: S.store.id, kind: 'ad_budget', on: true, params: { daily: d } });
    if (error) return toast(error.message, true); toast('Günlük bütçe sınırı kaydedildi.'); vReklam();
  });
  $('#bud-off')?.addEventListener('click', async () => { const { error } = await sb.from('rules').update({ on: false }).eq('id', br.id); if (error) return toast(error.message, true); vReklam(); });
  const ins = async (list) => { const { error } = await sb.from('ad_reports').insert(list.map((r) => ({ store_id: S.store.id, ...r }))); if (error) return toast('Eklenemedi: ' + error.message, true); toast(list.length + ' satır eklendi.'); vReklam(); };
  $('#f-rl')?.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target, v = vm.get(f.b.value), sp2 = numIn(f.sp.value), rv2 = numIn(f.rv.value);
    if (sp2 == null || rv2 == null || sp2 < 0 || rv2 < 0) return toast('Harcama ve ciroyu doğru gir.', true);
    if (!v && !f.n.value.trim()) return toast('Ürün seç ya da kampanya adı yaz.', true);
    ins([{ period_start: f.ps.value, period_end: f.pe.value, barcode: v?.barcode || null, name: v ? v.title : f.n.value.trim(), spend: sp2, revenue: rv2, orders: parseInt(f.o.value, 10) || 0, clicks: f.c.value ? parseInt(f.c.value, 10) : null }]);
  });
  $('#rl-csv')?.addEventListener('change', async (e) => {
    const txt = await e.target.files[0].text(), sep = (txt.split('\n')[0].match(/;/g) || []).length >= (txt.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    const lines = txt.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(sep).map((c) => c.replace(/^"|"$/g, '').trim()));
    const h = lines.shift().map(trLow), col = (re) => h.findIndex((x) => re.test(x));
    const ci = { n: col(/ürün|urun|kampanya|ad[ıi]|name/), b: col(/barkod|barcode/), sp: col(/harcama|maliyet|spend|tutar/), rv: col(/ciro|satış tutar|gelir|revenue|satis/), o: col(/sipariş|siparis|order/), c: col(/tıklama|tiklama|click/) };
    if (ci.sp < 0 || ci.rv < 0) return toast('CSV\'de "harcama" ve "ciro" sütunları bulunamadı.', true);
    const f = $('#f-rl'), list = lines.map((r) => ({ period_start: f.ps.value, period_end: f.pe.value, barcode: ci.b >= 0 && r[ci.b] ? r[ci.b] : null, name: (ci.n >= 0 && r[ci.n]) || (ci.b >= 0 && r[ci.b]) || 'Reklam', spend: numIn(r[ci.sp]) ?? 0, revenue: numIn(r[ci.rv]) ?? 0, orders: ci.o >= 0 ? parseInt(r[ci.o], 10) || 0 : 0, clicks: ci.c >= 0 ? parseInt(r[ci.c], 10) || null : null })).filter((r) => r.spend || r.revenue).slice(0, 500);
    if (!list.length) return toast('CSV\'de satır bulunamadı.', true);
    ins(list);
  });
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Emin misin?'; return; }
    const { error } = await sb.from('ad_reports').delete().eq('id', b.closest('tr').dataset.id); if (error) return toast(error.message, true); vReklam();
  });
}

// ---------- Ekip ve yetkiler
const ROLES = { yonetici: ['Yönetici', 'Soruları cevaplar, fiyat ve maliyet düzenler, kuralları ve reklam verisini yönetir. API bilgilerini göremez, ekibi yönetemez.'], destek: ['Müşteri hizmetleri', 'Müşteri sorularını cevaplar, kargo ve iade listesini görür. Fiyat, maliyet, kural ve kampanyaya dokunamaz.'], izleyici: ['İzleyici', 'Bütün sayfaları görür, hiçbir şeyi değiştiremez. Muhasebeci ya da ortak için uygun.'] };
const EVK = { answer_sent: 'Soruya cevap gönderdi', auto_answer_sent: 'Otomatik cevap gönderildi', price_update_sent: 'Fiyat/stok değişikliği gönderdi', auto_reprice: 'Otomatik fiyat kuralı fiyat düşürdü', ai_tool: 'AI aracını kullandı', store_sync: 'Trendyol\'dan güncelledi', store_connected: 'Mağazayı bağladı', finance_sync: 'Hakediş verisini çekti', answer_failed: 'Cevap gönderilemedi', price_update_failed: 'Fiyat gönderilemedi' };
async function vEkip() {
  if (needStore()) return;
  if (!isOwner()) { view.innerHTML = `<h1 class="pn-h">Ekip ve yetkiler</h1><section class="pn-card"><h2>Bu mağazadaki yetkin: ${ROLES[S.store.role][0]}</h2><p class="pn-p">${ROLES[S.store.role][1]}</p><p class="pn-sm">Ekibi yalnızca mağaza sahibi yönetir.</p></section>`; return; }
  view.innerHTML = headNo('Ekip ve yetkiler', 'Çalışma arkadaşını, muhasebecini ya da ortağını e-postasıyla ekle. Kendi şifresiyle girer; senin şifreni ve Trendyol API bilgilerini kimseyle paylaşmana gerek kalmaz.') + '<div id="ek"><p class="pn-p">Yükleniyor…</p></div>';
  const ms = await q('store_members', '*', (x) => x.order('invited_at'));
  const box = $('#ek'); if (!box) return;
  box.innerHTML = `<section class="pn-card"><h2>Kişi ekle</h2><form class="pn-form" id="f-ek"><label>E-posta<input type="email" name="e" required maxlength="200" autocomplete="off"></label>
  <div class="pn-modes">${Object.entries(ROLES).map(([k, [t, d]], i) => `<label class="pn-mode"><input type="radio" name="r" value="${k}" ${i ? '' : 'checked'}><b>${t}</b><span>${d}</span></label>`).join('')}</div>
  <button class="btn pri" type="submit">Ekle</button><small class="pn-sm">Calfa davet e-postası göndermez. Kişiye panel adresini sen ilet; bu e-postayla kaydolup adresini doğruladığında mağaza panelinde görünür.</small></form></section>
  <section class="pn-card"><h2>Ekip</h2><ul class="pn-pay"><li><span><b>${esc(S.user.email)}</b> · sen</span><b>Sahip</b></li>${ms.map((m) => `<li data-e="${esc(m.email)}"><span><b>${esc(m.email)}</b> · ${m.accepted_at ? 'katıldı ' + esc(ago(m.accepted_at)) : 'henüz kaydolmadı'}</span><span class="pn-row"><select aria-label="${esc(m.email)} rolü">${Object.entries(ROLES).map(([k, [t]]) => `<option value="${k}" ${m.role === k ? 'selected' : ''}>${t}</option>`).join('')}</select><button class="btn sm danger" type="button" data-del>Çıkar</button></span></li>`).join('')}</ul></section>
  <section class="pn-card"><h2>Kim ne yaptı</h2><div id="ek-log"><p class="pn-sm">Yükleniyor…</p></div></section>`;
  q('events', 'kind, actor, detail, created_at', (x) => x.in('kind', Object.keys(EVK)).order('created_at', { ascending: false }), 60).then((ev) => {
    const lg = $('#ek-log'); if (!lg) return;
    const who = new Map(ms.filter((m) => m.user_id).map((m) => [m.user_id, m.email])); who.set(S.user.id, 'Sen');
    lg.innerHTML = ev.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Zaman</th><th>Kim</th><th>Ne yaptı</th></tr></thead><tbody>${ev.map((e) => `<tr><td class="nowrap">${new Date(e.created_at).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(e.actor ? who.get(e.actor) || 'Eski üye' : 'Calfa (otomatik)')}</td><td>${esc(EVK[e.kind])}${e.detail?.count ? ' · ' + e.detail.count + ' ürün' : ''}${e.detail?.action ? ' · ' + esc(e.detail.action) : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="pn-sm">Henüz kayıt yok.</p>';
  });
  $('#f-ek').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, em = f.e.value.trim().toLowerCase();
    if (em === S.user.email.toLowerCase()) return toast('Kendini ekleyemezsin; zaten sahipsin.', true);
    const { error } = await sb.from('store_members').insert({ store_id: S.store.id, email: em, role: f.r.value });
    if (error) return toast(error.code === '23505' ? 'Bu kişi zaten ekipte.' : 'Eklenemedi: ' + error.message, true);
    toast('Eklendi. Panel adresini kişiye ilet.'); vEkip();
  });
  box.addEventListener('change', async (e) => {
    const li = e.target.closest('[data-e]'); if (!li || e.target.tagName !== 'SELECT') return;
    const { error } = await sb.from('store_members').update({ role: e.target.value }).eq('store_id', S.store.id).eq('email', li.dataset.e);
    toast(error ? error.message : 'Yetki değişti.', !!error);
  });
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Emin misin?'; return; }
    const { error } = await sb.from('store_members').delete().eq('store_id', S.store.id).eq('email', b.closest('[data-e]').dataset.e);
    if (error) return toast(error.message, true); toast('Erişimi kaldırıldı.'); vEkip();
  });
}

// ---------- Hatırlatmalar (kampanya bitişi, şikâyet süresi, sezon hazırlığı). Zamanı gelince uyarı ve anlık bildirim olur.
const RMK = { kampanya: 'Kampanya', sikayet: 'Şikâyet', sezon: 'Sezon', diger: 'Diğer' };
const dtLocal = (d) => { const x = new Date(d - new Date(d).getTimezoneOffset() * 60000); return x.toISOString().slice(0, 16); };
async function remindBox(el, o) {
  if (!el) return;
  const list = await q('reminders', '*', (x) => x.is('done_at', null).eq('kind', o.kind).order('due_at'), 50);
  if (!el.isConnected) return;
  el.innerHTML = `<section class="pn-card"><h2>${esc(o.h)}</h2><p class="pn-p">${esc(o.p)}</p>
  ${canWrite() ? `<form class="pn-form pn-calc" data-rm><div class="pn-grid"><label>Ne hatırlatılsın<input name="t" maxlength="200" required value="${esc(o.title || '')}" placeholder="${esc(o.ph || '')}"></label>
  <label>Ne zaman<input type="datetime-local" name="d" required value="${dtLocal(o.due || Date.now() + DAYMS)}"></label><label>Not (isteğe bağlı)<input name="n" maxlength="500"></label></div><div class="pn-row"><button class="btn pri" type="submit">Hatırlatma kur</button></div></form>` : ''}
  ${list.length ? `<ul class="pn-pay">${list.map((r) => `<li data-rid="${esc(r.id)}"><span><b>${esc(r.title)}</b>${r.note ? ' · ' + esc(r.note) : ''}<br><small class="pn-sm">${new Date(r.due_at).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}${r.pushed_at ? ' · bildirildi' : ''}</small></span>${canWrite() ? '<button class="btn sm" type="button" data-rdone>Tamamlandı</button>' : ''}</li>`).join('')}</ul>` : '<p class="pn-sm">Kurulu hatırlatma yok.</p>'}
  <p class="pn-sm">Zamanı gelince Özet'e uyarı düşer; <a href="#bildirim">anlık bildirim</a> açıksa telefonuna da gelir.</p></section>`;
  el.querySelector('[data-rm]')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, due = new Date(f.d.value);
    if (isNaN(due)) return toast('Geçerli bir tarih seç.', true);
    const { error } = await sb.from('reminders').insert({ store_id: S.store.id, kind: o.kind, title: f.t.value.trim(), note: f.n.value.trim() || null, due_at: due.toISOString(), url: o.url || null });
    if (error) return toast('Kaydedilemedi: ' + error.message, true);
    toast('Hatırlatma kuruldu.'); remindBox(el, { ...o, title: '' });
  });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-rdone]'); if (!b) return;
    const { error } = await sb.from('reminders').update({ done_at: new Date().toISOString() }).eq('id', b.closest('[data-rid]').dataset.rid);
    if (error) return toast(error.message, true); b.closest('li').remove();
  });
}

// ---------- Bildirimler
const NEV = { questions: 'Yeni müşteri sorusu', alerts: 'Kural uyarıları (stok, buybox, zarar, iade, bekleyen soru)' };
const quietNow = (n) => { if (!n?.quiet) return false; const h = new Date().getHours(), [a, b] = [n.qf ?? 23, n.qt ?? 8]; return a > b ? h >= a || h < b : h >= a && h < b; };
function notifyMe(kind, body) {
  const n = S.store?.notify || {};
  if (S.push || n[kind] === false || quietNow(n) || !('Notification' in window) || Notification.permission !== 'granted') return;
  try { const x = new Notification('Calfa · ' + (S.store.name || ''), { body, icon: 'assets/app-icon-192.png', tag: 'calfa-' + kind }); x.onclick = () => { focus(); location.hash = kind === 'questions' ? '#sorular' : '#ozet'; }; } catch (_) {}
}
// Anlık bildirim (Web Push): panel kapalıyken de gelir. Ücretsiz; tarayıcının kendi push servisi kullanılır.
const u8 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function pushSub() { if (!pushOk()) return null; const r = await navigator.serviceWorker.getRegistration(); return (await r?.pushManager.getSubscription()) || null; }
async function pushOn() {
  if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') throw new Error('Tarayıcı bildirim izni vermedi.');
  const { data: key, error } = await sb.rpc('vapid_public');
  if (error || !key) throw new Error('Bildirim anahtarı henüz hazır değil; birkaç dakika sonra tekrar dene.');
  await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(key) }));
  const j = sub.toJSON();
  const { error: e2 } = await sb.from('push_subs').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
  if (e2) throw new Error(e2.message);
}
async function pushOff() { const s = await pushSub(); if (!s) return; await sb.from('push_subs').delete().eq('endpoint', s.endpoint); await s.unsubscribe(); }

async function vBildirim() {
  if (needStore()) return;
  const n = { questions: true, alerts: true, weekly: true, push: true, qf: 23, qt: 8, ...(S.store.notify || {}) }, perm = 'Notification' in window ? Notification.permission : 'none';
  const sub = await pushSub(); S.push = !!sub; const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), inst = matchMedia('(display-mode: standalone)').matches;
  view.innerHTML = headNo('Bildirimler', 'Yeni soru, kural uyarısı ve otomatik fiyat değişikliklerini telefonuna ya da bilgisayarına anlık bildirim olarak al. Panel kapalıyken de gelir.') + `
  <section class="pn-card"><h2>Bu cihazda anlık bildirim ${sub ? '<span class="pn-tag ok">Açık</span>' : ''}</h2>
  ${!pushOk() ? `<p class="pn-p">${ios && !inst ? 'iPhone\'da anlık bildirim için önce paneli <a href="#mobil">ana ekrana ekle</a>, sonra uygulamadan bu sayfayı aç (iOS 16.4 ve üstü).' : 'Bu tarayıcı anlık bildirimi desteklemiyor. Chrome, Edge, Firefox ya da Safari\'nin güncel sürümünü dene.'}</p>`
  : `<p class="pn-p">Calfa 5 dakikada bir kontrol eder; yeni bir şey varsa bu cihaza bildirim düşer. Her cihazda ayrı açılır. ${perm === 'denied' ? '<b class="neg">Bildirimler tarayıcıda engellenmiş; adres çubuğundaki kilit simgesinden izin ver.</b>' : ''}</p>
  <div class="pn-row">${sub ? '<button class="btn" type="button" id="bd-off">Bu cihazda kapat</button><button class="btn pri" type="button" id="bd-test">Deneme bildirimi gönder</button>' : '<button class="btn pri" type="button" id="bd-on">Bu cihazda aç</button>'}</div>`}</section>
  ${isOwner() ? `<section class="pn-card"><h2>Neler bildirilsin</h2><p class="pn-p">Bu ayarlar mağazanın tüm ekibine gelen bildirimler için geçerli.</p>
  <form class="pn-form" id="f-bd">
  ${Object.entries(NEV).map(([k, t]) => `<label class="pn-sw"><input type="checkbox" name="${k}" ${n[k] ? 'checked' : ''}> ${t}</label>`).join('')}
  <label class="pn-sw"><input type="checkbox" name="weekly" ${n.weekly ? 'checked' : ''}> Pazartesi sabahı haftalık özet (anlık bildirim)</label>
  <label class="pn-sw"><input type="checkbox" name="weekly_email" ${n.weekly_email ? 'checked' : ''}> Haftalık raporu pazartesi 08:00'de e-postayla da gönder (sana ve aşağıdaki adreslere)</label>
  <label>Rapor gidecek diğer e-postalar (en fazla 5, virgülle ayır)<input name="email_to" value="${esc((n.email_to || []).join(', '))}" placeholder="Örnek: muhasebe@ornek.com"></label>
  <label class="pn-sw"><input type="checkbox" name="quiet" ${n.quiet ? 'checked' : ''}> Sessiz saatler: <input class="pn-num" name="qf" inputmode="numeric" value="${n.qf}" aria-label="başlangıç saati"> ile <input class="pn-num" name="qt" inputmode="numeric" value="${n.qt}" aria-label="bitiş saati"> arası bildirim gönderme (biriken uyarılar sabah tek bildirimde gelir)</label>
  <label class="pn-sw"><input type="checkbox" name="push" ${n.push !== false ? 'checked' : ''}> Anlık bildirimler açık (kapatırsan hiçbir cihaza gitmez)</label>
  <div class="pn-row"><button class="btn pri" type="submit">Kaydet</button></div></form></section>` : ''}
  <section class="pn-card"><h2>Yaklaşan hatırlatmalar</h2><div id="bd-rm">Yükleniyor…</div><p class="pn-sm">Hatırlatmaları Kampanya, Yorum ve iade ve Sezon takvimi sayfalarından kurarsın. Zamanı gelince anlık bildirim gelir.</p></section>
  <section class="pn-card"><h2>WhatsApp'tan günlük özet</h2><p class="pn-p">Calfa bugünün özetini hazırlar, WhatsApp'ı açar; kime göndereceğini sen seçersin.</p><div id="bd-sum" class="pn-res pn-desc">Hazırlanıyor…</div><div class="pn-row"><a class="btn pri" id="bd-wa" target="_blank" rel="noopener" href="#">WhatsApp'ta paylaş</a><button class="btn" type="button" data-copy="bd-sum">Kopyala</button></div>
  <p class="pn-sm">Kendiliğinden giden WhatsApp mesajı Meta'nın ücretli API'sini gerektirir; onun yerine ücretsiz anlık bildirim kullanılıyor.</p></section>`;
  const busy = (b, t) => { b.disabled = true; b.textContent = t; };
  $('#bd-on')?.addEventListener('click', async (e) => { busy(e.target, 'Açılıyor…'); try { await pushOn(); toast('Anlık bildirim bu cihazda açık.'); } catch (x) { toast(x.message, true); } vBildirim(); });
  $('#bd-off')?.addEventListener('click', async (e) => { busy(e.target, 'Kapatılıyor…'); try { await pushOff(); toast('Bu cihazda kapatıldı.'); } catch (x) { toast(x.message, true); } vBildirim(); });
  $('#bd-test')?.addEventListener('click', async (e) => {
    const b = e.target; busy(b, 'Gönderiliyor…');
    const { data, error } = await sb.functions.invoke('automation', { body: { self_test: true } });
    b.disabled = false; b.textContent = 'Deneme bildirimi gönder';
    if (error || !data?.ok) return toast(await fnErr(error, data), true);
    toast(data.sent ? `Deneme bildirimi ${data.sent} cihaza gönderildi.` : 'Gönderilemedi; bildirimi kapatıp yeniden aç.', !data.sent);
  });
  $('#f-bd')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    const hr = (v, d) => { const x = parseInt(v, 10); return Number.isFinite(x) ? Math.max(0, Math.min(23, x)) : d; };
    const mails = f.email_to.value.split(/[,;\s]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (mails.some((m) => !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(m))) return toast('E-posta adreslerinden biri hatalı.', true);
    if (mails.length > 5) return toast('En fazla 5 ek adres yazabilirsin.', true);
    const val = { ...(S.store.notify || {}), weekly_email: f.weekly_email.checked, email_to: mails, questions: f.questions.checked, alerts: f.alerts.checked, weekly: f.weekly.checked, push: f.push.checked, quiet: f.quiet.checked, qf: hr(f.qf.value, 23), qt: hr(f.qt.value, 8) };
    const { error } = await sb.from('stores').update({ notify: val }).eq('id', S.store.id);
    if (error) return toast('Kaydedilemedi: ' + error.message, true);
    S.store.notify = val; toast('Bildirim ayarları kaydedildi.');
  });
  const rms = await q('reminders', 'id, kind, title, due_at, url, pushed_at', (x) => x.is('done_at', null).order('due_at'), 50);
  if ($('#bd-rm')) {
    $('#bd-rm').innerHTML = rms.length ? `<ul class="pn-list">${rms.map((r) => `<li><b>${esc(r.title)}</b> · ${new Date(r.due_at).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${esc(RMK[r.kind] || r.kind)}${r.pushed_at ? ' <span class="pn-tag">Bildirildi</span>' : ''} ${r.url ? `<a href="${esc(r.url.replace('/panel.html', ''))}">Aç</a>` : ''} ${canWrite() ? `<button class="btn sm" type="button" data-rmd="${r.id}">Tamamlandı</button>` : ''}</li>`).join('')}</ul>` : '<p class="pn-p">Kurulu hatırlatma yok.</p>';
    $('#bd-rm').addEventListener('click', async (e) => { const b = e.target.closest('[data-rmd]'); if (!b) return; const { error } = await sb.from('reminders').update({ done_at: new Date().toISOString() }).eq('id', b.dataset.rmd); if (error) return toast(error.message, true); b.closest('li').remove(); toast('Hatırlatma kapatıldı.'); });
  }
  if (!S.store.connected_at) { $('#bd-sum').textContent = 'Önce Trendyol bağlantısını kur.'; return; }
  const [vs, lines, qs, al] = await Promise.all([loadVariants(), loadLines(2), q('questions', 'status', (x) => x.in('status', ['new', 'drafted', 'needs_review', 'failed'])), q('alerts', 'title', (x) => x.is('read_at', null), 20)]);
  if (!$('#bd-sum')) return;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const a = aggregate(lines.filter((l) => new Date(l.order_date) >= today), vmapOf(vs)), low = vs.filter((v) => v.on_sale !== false && v.stock != null && v.stock <= 5).length;
  const open = new Set(lines.filter((l) => OPEN_SHIP.includes(l.status)).map((l) => l.package_id || l.order_number)).size;
  const txt = `Calfa · ${S.store.name} · ${today.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}\nBugün: ${a.orders} sipariş, ${tl0(a.rev)} ciro${a.netCover ? ', tahmini kâr ' + tl0(a.net) : ''}\nKargoya verilecek: ${open} paket\nCevap bekleyen soru: ${qs.length}\nStoğu 5 ve altı: ${low} ürün${al.length ? '\nUyarılar: ' + al.slice(0, 3).map((x) => x.title).join('; ') : ''}`;
  $('#bd-sum').textContent = txt; $('#bd-wa').href = 'https://wa.me/?text=' + encodeURIComponent(txt);
}

// ---------- Telefona kur (mobil uygulama)
let instEv = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instEv = e; });
function vMobil() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), inst = matchMedia('(display-mode: standalone)').matches;
  view.innerHTML = `<h1 class="pn-h">Telefona kur</h1><p class="pn-p">Calfa paneli telefonunda uygulama gibi çalışır: ana ekranda simgesi olur, tam ekran açılır, bildirim alabilir. Mağazadan indirmen gerekmez.</p>
  <section class="pn-card">${inst ? '<p class="pn-p"><span class="pn-tag ok">Kurulu</span> Şu an uygulama olarak açıksın.</p>' : `<div class="pn-row"><button class="btn pri" type="button" id="mb-i" ${instEv ? '' : 'hidden'}>Ana ekrana ekle</button></div>
  <h2>${ios ? 'iPhone' : 'Android'}</h2><ol class="pn-list">${ios ? '<li>Bu sayfayı Safari\'de aç.</li><li>Alttaki paylaş simgesine dokun.</li><li>"Ana Ekrana Ekle"yi seç, sonra "Ekle".</li>' : '<li>Bu sayfayı Chrome\'da aç.</li><li>Sağ üstteki üç noktaya dokun.</li><li>"Uygulamayı yükle" ya da "Ana ekrana ekle"yi seç.</li>'}</ol>`}
  <p class="pn-sm">Bildirimler için uygulamayı açtıktan sonra <a href="#bildirim">Bildirimler</a> sayfasından izin ver. iPhone'da bildirim için iOS 16.4 ya da üstü gerekir.</p></section>`;
  $('#mb-i')?.addEventListener('click', async () => { instEv.prompt(); await instEv.userChoice; instEv = null; vMobil(); });
}

// ---------- Ekstra: kargoya verilmemiş siparişler (Kargo ve iade sayfasının üstünde)
function unshipped(lines) {
  const now = Date.now(), pk = new Map();
  for (const l of lines) if (OPEN_SHIP.includes(l.status)) { const k = l.package_id || l.order_number; const p = pk.get(k) || { order: l.order_number, date: l.order_date, status: l.status, items: [] }; p.items.push(l); pk.set(k, p); }
  const list = [...pk.values()].map((p) => ({ ...p, h: hrs(p.date, now) })).sort((a, b) => b.h - a.h);
  if (!list.length) return '';
  const ST = { Created: 'Yeni', Picking: 'Hazırlanıyor', Invoiced: 'Faturalandı' };
  return `<section class="pn-card"><h2>Kargoya verilmemiş siparişler <span class="pn-tag ${list.some((p) => p.h > 48) ? 'bad' : 'wait'}">${list.length} paket</span></h2>
  <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Sipariş</th><th>Ürünler</th><th>Durum</th><th class="r">Bekliyor</th><th></th></tr></thead><tbody>${list.slice(0, 30).map((p) => `<tr><td class="nowrap">${esc(p.order)}</td><td>${p.items.map((l) => esc(l.product_name || l.barcode) + (l.qty > 1 ? ' × ' + l.qty : '')).join(', ')}</td><td>${ST[p.status] || esc(p.status)}</td><td class="r"><span class="pn-tag ${p.h > 48 ? 'bad' : p.h > 24 ? 'wait' : ''}">${p.h < 24 ? Math.round(p.h) + ' saat' : Math.floor(p.h / 24) + ' gün ' + Math.round(p.h % 24) + ' saat'}</span></td><td class="r"><button class="btn sm" type="button" data-msg="${esc(shipMsg('late', p))}">Mesaj taslağı</button></td></tr>`).join('')}</tbody></table></div>
  <p class="pn-sm">Trendyol'un ürün sayfasında söz verdiğin kargoya veriliş süresini geçen paketler mağaza puanını düşürür. 48 saati geçenler kırmızı.</p></section>`;
}
// Müşteriye gidecek mesaj taslakları (kopyalayıp Trendyol satıcı panelinden ya da soru cevabında kullanılır)
function shipMsg(kind, p) {
  const items = p.items.map((l) => l.product_name || l.barcode).slice(0, 2).join(', ');
  return kind === 'late' ? `Merhaba, ${p.order} numaralı siparişinizdeki ${items} hazırlanıyor. En kısa sürede kargoya verip takip bilgisini paylaşacağız. Beklettiğimiz için özür dileriz.`
    : `Merhaba, ${p.order} numaralı siparişiniz ${p.cargo ? p.cargo + ' ile ' : ''}yolda ve beklenenden uzun sürdü. Kargo firmasıyla iletişime geçtik; gecikme için özür dileriz, takip ediyoruz.`;
}
// Kargoya verilmiş ama 5 günden uzun süredir teslim edilmemiş paketler
function lateDelivery(lines) {
  const now = Date.now(), pk = new Map();
  for (const l of lines) if (l.status === 'Shipped') { const k = l.package_id || l.order_number; const p = pk.get(k) || { order: l.order_number, date: l.order_date, cargo: l.cargo_provider, items: [] }; p.items.push(l); pk.set(k, p); }
  const list = [...pk.values()].map((p) => ({ ...p, d: (now - new Date(p.date)) / DAYMS })).filter((p) => p.d > 5).sort((a, b) => b.d - a.d);
  if (!list.length) return '';
  return `<section class="pn-card"><h2>Teslimi gecikenler <span class="pn-tag wait">${list.length} paket</span></h2>
  <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Sipariş</th><th>Ürünler</th><th>Kargo</th><th class="r">Sipariş üstünden</th><th></th></tr></thead><tbody>${list.slice(0, 30).map((p) => `<tr><td class="nowrap">${esc(p.order)}</td><td>${p.items.map((l) => esc(l.product_name || l.barcode)).join(', ')}</td><td>${esc(p.cargo || '-')}</td><td class="r"><span class="pn-tag ${p.d > 8 ? 'bad' : 'wait'}">${Math.floor(p.d)} gün</span></td><td class="r"><button class="btn sm" type="button" data-msg="${esc(shipMsg('slow', p))}">Mesaj taslağı</button></td></tr>`).join('')}</tbody></table></div>
  <p class="pn-sm">Kargoya verilmiş ve sipariş tarihinden 5 günden fazla geçmiş paketler. Mesaj taslağı kopyalanır; müşteriye Trendyol üzerinden sen gönderirsin.</p></section>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-msg]'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.msg); toast('Mesaj taslağı kopyalandı.'); } catch (_) { toast(b.dataset.msg); }
});
// Ekstra: son 30 günün en düşük fiyatı (İndirimli satış yönetmeliği: indirim, son 30 günün en düşük fiyatına göre gösterilir)
async function low30() {
  const h = await q('price_history', 'barcode, price, at', (x) => x.gte('at', sinceISO(30)), 20000), m = new Map();
  for (const r of h) { const p = +r.price; if (!m.has(r.barcode) || p < m.get(r.barcode)) m.set(r.barcode, p); }
  return m;
}

// Telefona kurulabilen panel
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(() => pushSub()).then((x) => { S.push = !!x; }).catch(() => {}));

// Ek modüller (panel-biz.js) bu kancayla ekran ekler.
window.CALFA_PANEL = { sb, S, $, esc, view, toast, ago, fnErr, tl, tl0, pct, numIn, fmtIn, head, headNo, kpi, csvDl, canWrite, canAnswer, isOwner, needStore, VIEWS, route, DAYMS, q, loadLines, loadVariants, noConn, bindSync, sendPrices, CANCEL, profit, finSigned };

boot().catch((e) => { const w = $('#pn-wait'); if (w) w.textContent = 'Panel açılamadı: ' + e.message; });
}
