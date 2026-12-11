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
  $('#pn-me').textContent = S.user.email;
  await loadStores();
  $('#pn-wait').remove(); $('#shell').hidden = false;
  route(); badge(); if (S.store) loadQs(true);
  setInterval(() => { loadQs(true); badge(); }, 60000);
}
sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') location.replace('giris.html'); });

async function loadStores() {
  const { data, error } = await sb.from('stores').select('*').order('created_at');
  if (error) { toast('Mağazalar yüklenemedi: ' + error.message, true); return; }
  S.stores = data || [];
  let id = null; try { id = localStorage.getItem('calfa-store'); } catch (_) {}
  S.store = S.stores.find((s) => s.id === id) || S.stores[0] || null;
  const sel = $('#pn-store');
  sel.innerHTML = S.stores.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('') + '<option value="__new">+ Yeni mağaza</option>';
  if (S.store) sel.value = S.store.id;
  topline();
}
function topline() {
  const s = S.store;
  $('#pn-top').innerHTML = !s ? 'Başlamak için mağazanı ekle.'
    : s.connected_at ? `<span class="pn-ok"></span><span>${esc(s.name)} Trendyol'a bağlı · son kontrol ${esc(ago(s.last_polled_at))} · mod: ${s.answer_mode === 'oto' ? 'otomatik' : 'onaylı'}</span>`
    : `<span class="pn-no"></span><span>${esc(s.name)} henüz Trendyol'a bağlı değil</span>`;
}
$('#pn-store').addEventListener('change', (e) => {
  if (e.target.value === '__new') { S.store = null; location.hash = '#magaza'; render(); return; }
  S.store = S.stores.find((s) => s.id === e.target.value) || null;
  try { localStorage.setItem('calfa-store', S.store?.id || ''); } catch (_) {}
  S.vs = null; topline(); render(); badge();
});
$('#pn-out').addEventListener('click', () => sb.auth.signOut());

// ---------- yönlendirme ----------
const VIEWS = { ozet: vOzet, sorular: vSorular, sss: vSss, satislar: vSatis, hakedis: vHakedis, urunler: vUrunler, stok: vStok, rapor: vRapor, fiyat: vFiyat, toplu: vToplu, kar: vKar, kampanya: vKampanya, iade: vIade, ilan: vIlan, ihracat: vIhracat, takvim: vTakvim, sor: vSor, kurallar: vKurallar, magaza: vMagaza };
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
function vMagaza() {
  const s = S.store, meta = S.user.user_metadata || {};
  view.innerHTML = `
  <h1 class="pn-h">${s ? 'Mağaza ve bağlantı' : 'Mağazanı ekle'}</h1>
  <section class="pn-card">
    <h2>Mağaza bilgisi</h2>
    <form id="f-store" class="pn-form">
      <label>Mağaza adı<input name="name" required maxlength="120" value="${esc(s?.name ?? meta.magaza ?? '')}"></label>
      <label>Trendyol satıcı numarası (Satıcı ID)<input name="seller_id" inputmode="numeric" pattern="[0-9]{3,20}" required value="${esc(s?.seller_id ?? '')}"><small>Trendyol satıcı panelinde Hesap Bilgilerim, Entegrasyon Bilgileri sayfasında API bilgilerinin yanında yazar.</small></label>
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

  $('#f-store').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    const row = { name: f.name.value.trim(), seller_id: f.seller_id.value.trim() };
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
  if (location.hash === '#sorular') drawQs();
}
function vSorular() {
  if (!S.store) return vMagaza();
  view.innerHTML = `<div class="pn-head"><h1 class="pn-h">Müşteri soruları</h1><button class="btn" id="b-ref" type="button">Yenile</button></div>
  <div class="pn-tabs" role="tablist">${[['bekleyen', 'Onay bekleyen'], ['gonderilen', 'Gönderilen'], ['hepsi', 'Hepsi']].map(([k, t]) => `<button role="tab" type="button" data-t="${k}" aria-selected="${S.tab === k}">${t}</button>`).join('')}</div>
  <div id="qs"><p class="pn-p">Yükleniyor…</p></div>`;
  $('#b-ref').addEventListener('click', () => loadQs());
  for (const b of view.querySelectorAll('[data-t]')) b.addEventListener('click', () => { S.tab = b.dataset.t; vSorular(); });
  loadQs();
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
      <label class="pn-ans"><span class="sr">Cevap</span><textarea rows="4" maxlength="2000" placeholder="Cevabını yaz (en az 10 karakter)">${esc(text)}</textarea></label>
      <div class="pn-row"><button class="btn pri" type="button" data-send>Onayla ve gönder</button><span class="pn-len"></span></div>`}
    </article>`;
  }).join('');
  for (const a of box.querySelectorAll('.pn-q')) {
    const ta = a.querySelector('textarea'); if (!ta) continue;
    const len = a.querySelector('.pn-len');
    const upd = () => { const n = ta.value.trim().length; len.textContent = n + ' / 2000'; len.classList.toggle('bad', n < 10); };
    ta.addEventListener('input', upd); upd();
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
  <div id="faqs"><p class="pn-p">Yükleniyor…</p></div>`;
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
  if (!S.store) return [];
  if (!force && S.vs && S.vsStore === S.store.id) return S.vs;
  const { data, error } = await sb.from('variants').select('*').eq('store_id', S.store.id).order('title').limit(2000);
  if (error) { toast('Ürünler yüklenemedi: ' + error.message, true); return []; }
  S.vs = data || []; S.vsStore = S.store.id; return S.vs;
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
      <label>Diğer gider (KDV dahil)<input name="other" inputmode="decimal" value="0"><small>Hizmet bedeli, paketleme vb.</small></label>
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
  <section class="pn-card pn-out" id="o-km" aria-live="polite"></section>`;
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
  if (S.store.connected_at) campAll();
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
  const cur = () => { const p = ps.find((x) => x.ext_id === f.p.value); $('#il-cur').innerHTML = `<b>Şu anki başlık</b><p>${esc(p.title)} <span class="pn-sm">(${p.title.length} karakter)</span></p><b>Şu anki açıklama</b><p class="pn-desc">${esc((p.description || 'Açıklama yok.').slice(0, 600))}${(p.description || '').length > 600 ? '…' : ''}</p>`; };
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
    <p class="pn-sm">AI önerisidir; yayınlamadan önce oku ve doğruluğunu kontrol et.</p></section>`;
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
  if (!S.store.connected_at) { $('#oz').innerHTML = noConn(); return; }
  const [vs, lines, cl, bb, al, qs] = await Promise.all([loadVariants(), loadLines(30), loadClaims(30), q('buybox', '*'), q('alerts', '*', (x) => x.is('read_at', null).order('created_at', { ascending: false }), 50),
    q('questions', 'asked_at, status', (x) => x.in('status', ['new', 'drafted', 'needs_review', 'failed']))]);
  const box = $('#oz'); if (!box) return;
  const vm = vmapOf(vs), now = Date.now();
  const w1 = aggregate(lines.filter((l) => now - new Date(l.order_date) <= 7 * DAYMS), vm), w0 = aggregate(lines.filter((l) => { const a = now - new Date(l.order_date); return a > 7 * DAYMS && a <= 14 * DAYMS; }), vm);
  const m = aggregate(lines, vm);
  const h = health({ waitH: qs.map((x) => (now - new Date(x.asked_at)) / 3600000), claims: cl.length, units: m.units, vs, bb });
  box.innerHTML = `<div class="pn-kpis">${kpi('Ciro (7 gün)', tl0(w1.rev), delta(w1.rev, w0.rev))}${kpi('Tahmini net kâr', w1.netCover ? tl0(w1.net) : '-', w1.netCover && w1.netCover < 0.99 ? `cironun %${Math.round(w1.netCover * 100)}'i için` : '')}${kpi('Sipariş', w1.orders, delta(w1.orders, w0.orders))}${kpi('Bekleyen soru', qs.length, '', qs.length ? 'warn' : '')}</div>
  <section class="pn-card"><h2>Mağaza sağlığı <span class="pn-score ${h.total >= 80 ? 'ok' : h.total >= 60 ? 'wait' : 'bad'}">${h.total}/100</span></h2>
  <div class="pn-bars">${h.parts.map(([n, s, d]) => `<div class="pn-bar"><span>${n}</span><i><b style="width:${s}%" class="${s >= 80 ? 'ok' : s >= 60 ? 'wait' : 'bad'}"></b></i><small>${esc(d)}</small></div>`).join('')}</div>
  <p class="pn-sm">Calfa'nın kendi hesabıdır; Trendyol'un mağaza puanı API'de paylaşılmıyor.</p></section>
  <section class="pn-card"><h2>Uyarılar ${al.length ? `<span class="pn-tag">${al.length}</span>` : ''}</h2>${al.length ? `<ul class="pn-alerts">${al.map((a) => `<li data-al="${a.id}"><div><b>${esc(a.title)}</b><small>${esc(a.body || '')} · ${esc(ago(a.created_at))}</small></div><button class="btn sm" type="button">Okundu</button></li>`).join('')}</ul>` : `<p class="pn-p">Yeni uyarı yok. <a href="#kurallar">Kurallar</a> sayfasından hangi durumda uyarı alacağını seç.</p>`}</section>
  <section class="pn-card"><h2>Bu hafta en çok satanlar</h2>${w1.rows.length ? `<ol class="pn-top5">${w1.rows.slice(0, 5).map((r) => `<li><span>${esc(r.name)}</span><b>${r.units} adet · ${tl0(r.rev)}</b></li>`).join('')}</ol>` : '<p class="pn-p">Bu hafta satış yok ya da siparişler henüz çekilmedi.</p>'}</section>`;
  for (const li of box.querySelectorAll('[data-al]')) li.querySelector('button').addEventListener('click', async () => {
    const { error } = await sb.from('alerts').update({ read_at: new Date().toISOString() }).eq('id', li.dataset.al);
    if (error) return toast(error.message, true); li.remove(); badge();
  });
}
async function badge() {
  if (!S.store) return;
  const { count } = await sb.from('alerts').select('id', { count: 'exact', head: true }).eq('store_id', S.store.id).is('read_at', null);
  const c = $('#pn-al'); if (c) { c.hidden = !count; c.textContent = count || ''; }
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

// ---------- Satışlar ve kâr
async function vSatis() {
  if (needStore()) return;
  S.per = S.per || 30;
  view.innerHTML = head('Satışlar ve kâr', 'İptal ve iadeler hariç. Net kâr, "Ürünler ve kâr" sayfasında girdiğin maliyetlerle hesaplanır; Trendyol son 30 günün siparişlerini paylaşıyor.', '<button class="btn" id="b-csv" type="button">Muhasebe dosyası (CSV)</button>') +
    `<div class="pn-tabs" role="tablist">${[[7, 'Son 7 gün'], [14, 'Son 14 gün'], [30, 'Son 30 gün']].map(([d, t]) => `<button role="tab" type="button" data-per="${d}" aria-selected="${S.per === d}">${t}</button>`).join('')}</div><div id="st"><p class="pn-p">Yükleniyor…</p></div>`;
  bindSync(['orders', 'claims']);
  for (const b of view.querySelectorAll('[data-per]')) b.addEventListener('click', () => { S.per = +b.dataset.per; vSatis(); });
  if (!S.store.connected_at) { $('#st').innerHTML = noConn(); return; }
  const [vs, lines] = await Promise.all([loadVariants(), loadLines(S.per)]);
  const box = $('#st'); if (!box) return;
  $('#b-csv').addEventListener('click', () => csvDl(`calfa-siparisler-${new Date().toISOString().slice(0, 10)}.csv`, [['Tarih', 'Sipariş no', 'Paket', 'Durum', 'Barkod', 'Ürün', 'Adet', 'Brüt', 'Satıcı indirimi', 'Gelir', 'Komisyon %', 'KDV %', 'Kargo firması'],
    ...lines.map((l) => [new Date(l.order_date).toLocaleString('tr-TR'), l.order_number, l.package_id, l.status, l.barcode, l.product_name, l.qty, l.gross, l.seller_discount, l.revenue, l.commission, l.vat_rate, l.cargo_provider])]));
  if (!lines.length) { box.innerHTML = `<div class="pn-empty"><b>Bu dönemde sipariş yok.</b><span>${S.store.orders_synced_at ? 'Siparişler ' + esc(ago(S.store.orders_synced_at)) + ' güncellendi.' : '"Trendyol\'dan güncelle" ile siparişleri çek.'}</span></div>`; return; }
  const a = aggregate(lines, vmapOf(vs));
  box.innerHTML = `<div class="pn-kpis">${kpi('Ciro', tl0(a.rev))}${kpi('Tahmini net kâr', a.netCover ? tl0(a.net) : '-', a.netCover && a.netCover < 0.99 ? `cironun %${Math.round(a.netCover * 100)}'i için (maliyeti eksik ürünler var)` : a.netCover ? 'marj %' + (a.net / a.rev * 100).toFixed(1) : 'maliyet gir')}${kpi('Sipariş / adet', a.orders + ' / ' + a.units)}${kpi('İptal / iade satırı', a.cancelled)}</div>
  <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Adet</th><th class="r">Ciro</th><th class="r">Net kâr</th><th class="r">Marj</th></tr></thead><tbody>${a.rows.map((r) => `<tr><td>${esc(r.name)}<small class="pn-sm" style="display:block">${esc(r.barcode)}</small></td><td class="r">${r.units}</td><td class="r">${tl(r.rev)}</td><td class="r">${r.known ? `<b class="${r.net < 0 ? 'neg' : ''}">${tl(r.net)}</b>` : '<a href="#urunler" class="pn-sm">Maliyet gir</a>'}</td><td class="r">${r.known && r.rev ? pct(r.net / r.rev) : '-'}</td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- Stok tahmini
async function vStok() {
  if (needStore()) return;
  S.lead = S.lead || 7;
  view.innerHTML = head('Stok tahmini', 'Son satış hızına göre her ürünün kaç gün yeteceği ve ne zaman sipariş vermen gerektiği.') + `<div class="pn-row"><label class="pn-inl">Tedarik süresi <input id="lead" class="pn-num" inputmode="numeric" value="${S.lead}"> gün</label><button class="btn sm" type="button" id="b-ord">Sipariş listesini indir</button></div><div id="sk"><p class="pn-p">Yükleniyor…</p></div>`;
  bindSync(['products', 'orders']);
  if (!S.store.connected_at) { $('#sk').innerHTML = noConn(); return; }
  const [vs, lines] = await Promise.all([loadVariants(), loadLines(30)]);
  const box = $('#sk'); if (!box) return;
  const sold = {}, sold7 = {}, wk = Date.now() - 7 * DAYMS;
  for (const l of lines) if (!CANCEL.includes(l.status)) { sold[l.barcode] = (sold[l.barcode] || 0) + l.qty; if (new Date(l.order_date) >= wk) sold7[l.barcode] = (sold7[l.barcode] || 0) + l.qty; }
  const draw = () => {
    const lead = Math.max(1, Math.min(120, parseInt($('#lead').value, 10) || 7)); S.lead = lead;
    const rows = vs.filter((v) => v.on_sale !== false || (sold[v.barcode] || 0) > 0).map((v) => {
      // Son 7 günün hızı ile 30 günün hızının ortalaması: yeni hızlanan ya da yavaşlayan ürünü daha çabuk yakalar.
      const d30 = (sold[v.barcode] || 0) / 30, d7 = (sold7[v.barcode] || 0) / 7, d = (d30 + d7) / 2, left = d ? (v.stock ?? 0) / d : Infinity;
      const need = d ? Math.max(0, Math.ceil(d * (lead + 14) - (v.stock ?? 0))) : 0;
      const gap = d ? Math.max(0, lead - left) : 0, risk = gap * d * +(v.sale_price || 0);
      return { v, d, trend: d30 && d7 > d30 * 1.3 ? 'up' : d30 && d7 < d30 * 0.7 ? 'down' : '', left, need, risk, st: v.stock === 0 ? 'bad' : left <= lead ? 'bad' : left <= lead + 7 ? 'wait' : 'ok' };
    }).sort((a, b) => a.left - b.left);
    S.ordList = rows.filter((r) => r.need > 0);
    const risk = rows.reduce((a, r) => a + r.risk, 0), soon = rows.filter((r) => r.st === 'bad').length;
    box.innerHTML = rows.length ? `<div class="pn-kpis">${kpi('Sipariş vermen gereken', S.ordList.length + ' ürün')}${kpi('Tedarik süresinde biten', soon + ' ürün', '', soon ? 'warn' : '')}${kpi('Kaçabilecek ciro', tl0(risk), 'şimdi sipariş versen bile', risk ? 'warn' : '')}</div><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Stok</th><th class="r">Günlük satış</th><th class="r">Yeter</th><th class="r">Önerilen sipariş</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(vName(r.v))}</td><td class="r">${r.v.stock ?? '-'}</td><td class="r">${r.d.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}${r.trend ? ` <span class="${r.trend}" title="${r.trend === 'up' ? 'Son 7 günde hızlandı' : 'Son 7 günde yavaşladı'}">${r.trend === 'up' ? '▲' : '▼'}</span>` : ''}</td><td class="r"><span class="pn-tag ${r.st}">${r.v.stock === 0 ? 'Bitti' : r.left === Infinity ? 'Satış yok' : Math.floor(r.left) + ' gün'}</span></td><td class="r">${r.need ? `<b>${r.need} adet</b>` : '<span class="pn-sm">Gerek yok</span>'}</td></tr>`).join('')}</tbody></table></div><p class="pn-sm">Günlük satış: son 7 gün ile son 30 günün ortalaması (▲ hızlandı, ▼ yavaşladı). Önerilen sipariş: tedarik süresi + 14 günlük satışı karşılayacak miktar. Kaçabilecek ciro: stok, yeni sipariş gelmeden biterse satılamayacak tahmini tutar.</p>` : '<div class="pn-empty"><b>Ürün yok.</b></div>';
  };
  $('#lead').addEventListener('input', draw); draw();
  $('#b-ord').addEventListener('click', () => { if (!S.ordList?.length) return toast('Şu an sipariş vermen gereken ürün yok.'); csvDl('calfa-tedarik-siparisi.csv', [['Barkod', 'Ürün', 'Stok', 'Önerilen adet'], ...S.ordList.map((r) => [r.v.barcode, vName(r.v), r.v.stock, r.need])]); });
}

// ---------- Fiyat alarmı (buybox)
async function sendPrices(changes, btn) {
  btn.disabled = true; const t = btn.textContent; btn.textContent = 'Gönderiliyor…';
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
      toast(c.status === 'done' ? 'Trendyol değişiklikleri onayladı.' : `Bazı ürünler güncellenemedi: ${(c.failed || []).map((f) => f.barcode + ' ' + (f.reasons || []).join(', ')).join(' · ')}`, c.status !== 'done');
      await loadVariants(true); route(); return;
    }
  }
  toast('Trendyol hâlâ işliyor. Birkaç dakika sonra "Trendyol\'dan güncelle" ile kontrol et.'); btn.textContent = t;
}
async function vFiyat() {
  if (needStore()) return;
  view.innerHTML = head('Fiyat alarmı', 'Buybox kimde, fiyatın kaç TL farklı ve taban fiyatına göre ne kadar inebilirsin. Taban fiyatın altında hiçbir fiyat gönderilmez.') + '<div id="fy"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['products', 'buybox']);
  if (!S.store.connected_at) { $('#fy').innerHTML = noConn(); return; }
  const [vs, bb] = await Promise.all([loadVariants(), q('buybox', '*')]);
  const box = $('#fy'); if (!box) return;
  if (!bb.length) { box.innerHTML = `<div class="pn-empty"><b>Buybox verisi yok.</b><span>"Trendyol'dan güncelle" ile çek. Saatte bir kendiliğinden de yenilenir.</span></div>`; return; }
  const bm = new Map(bb.map((b) => [b.barcode, b]));
  const rows = vs.filter((v) => bm.has(v.barcode)).map((v) => {
    const b = bm.get(v.barcode), floor = v.min_price != null ? +v.min_price : (v.cost != null ? priceFor(0.05, { cost: +v.cost, commission: +(v.commission ?? 0), vat: +(v.vat_rate ?? 20), cargo: +(v.cargo_cost ?? 0), other: +(v.other_cost ?? 0) }) : null);
    const target = b.buybox_order > 1 && b.buybox_price ? Math.round((+b.buybox_price - 0.1) * 100) / 100 : null;
    const can = target != null && floor != null && target >= floor;
    return { v, b, floor, target, can };
  }).sort((x, y) => (y.b.buybox_order > 1) - (x.b.buybox_order > 1));
  const lost = rows.filter((r) => r.b.buybox_order > 1).length, able = rows.filter((r) => r.can);
  box.innerHTML = `${able.length > 1 ? `<div class="pn-row pn-tools"><span class="pn-sm">${able.length} üründe buybox'ı taban fiyatının üstünde kalarak geri alabilirsin.</span><button class="btn pri" type="button" id="fy-all">Hepsini uygula (${able.length})</button></div>` : ''}<div class="pn-kpis">${kpi('Buybox sende', rows.length - lost + ' ürün')}${kpi('Buybox başkasında', lost + ' ürün', '', lost ? 'warn' : '')}${kpi('Son kontrol', esc(ago(S.store.buybox_synced_at)))}</div>
  <div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Senin fiyatın</th><th class="r">Buybox</th><th class="r">Sıra</th><th class="r">Taban fiyat</th><th class="r"></th></tr></thead><tbody>${rows.map((r) => `<tr data-b="${esc(r.v.barcode)}"><td>${esc(vName(r.v))}</td><td class="r">${tl(r.v.sale_price)}</td><td class="r">${tl(r.b.buybox_price)}</td><td class="r"><span class="pn-tag ${r.b.buybox_order === 1 ? 'ok' : 'bad'}">${r.b.buybox_order === 1 ? 'Sende' : r.b.buybox_order + '.'}</span></td>
  <td class="r"><input class="pn-num" inputmode="decimal" data-min value="${fmtIn(r.v.min_price)}" placeholder="${r.floor ? fmtIn(Math.ceil(r.floor)) : 'gir'}" aria-label="${esc(vName(r.v))} taban fiyat"></td>
  <td class="r">${r.target ? (r.can ? `<button class="btn sm pri" type="button" data-to="${r.target}">${tl(r.target)} yap</button>` : `<small class="pn-sm">${r.floor == null ? 'Maliyet ya da taban fiyat gir' : 'Taban fiyatın altında kalıyor'}</small>`) : ''}</td></tr>`).join('')}</tbody></table></div>
  <p class="pn-sm">Taban fiyatı boş bırakırsan, maliyet girilmiş ürünlerde %5 marj veren fiyat taban kabul edilir. Fiyat değişikliği senin tıklamanla Trendyol'a gider.</p>`;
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
async function vToplu() {
  if (needStore()) return;
  view.innerHTML = head('Toplu düzenleme', 'Seçtiğin ürünlerin fiyatını ya da stoğunu tek seferde değiştir. Önce önizlemeyi gör, sonra Trendyol\'a gönder.') + '<div id="tp"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['products']);
  if (!S.store.connected_at) { $('#tp').innerHTML = noConn(); return; }
  const vs = await loadVariants(); const box = $('#tp'); if (!box) return;
  if (!vs.length) { box.innerHTML = '<div class="pn-empty"><b>Ürün yok.</b><span>"Trendyol\'dan güncelle" ile ürünleri çek.</span></div>'; return; }
  const sel = new Set();
  box.innerHTML = `<section class="pn-card"><form class="pn-form pn-calc" id="f-tp"><div class="pn-grid">
    <label>Ne değişsin?<select name="what"><option value="pct">Fiyat, yüzde</option><option value="add">Fiyat, TL ekle/çıkar</option><option value="set">Fiyat, sabit</option><option value="stock">Stok, sabit</option></select></label>
    <label>Değer<input name="val" inputmode="decimal" placeholder="Örnek: -10"></label>
    <label>Yuvarla<select name="round"><option value="">Yuvarlama</option><option value="90">,90 ile bitsin</option><option value="int">Tam sayı</option></select></label>
    <label>Ara<input name="q" type="search" placeholder="Ürün adı ya da barkod"></label>
    <label>Göster<select name="flt"><option value="">Bütün ürünler</option><option value="loss">Zararda olanlar</option><option value="thin">Marjı %5 altında</option><option value="fat">Marjı %25 üstünde</option><option value="out">Stokta olmayanlar</option><option value="low">Stoğu 5 ve altı</option><option value="nocost">Maliyeti eksik</option></select></label></div></form></section>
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
  const shown = () => { const s = (f.q.value || '').toLocaleLowerCase('tr-TR'), fl = FLT[f.flt.value]; return vs.filter((v) => (!s || vName(v).toLocaleLowerCase('tr-TR').includes(s) || v.barcode.includes(s)) && (!fl || fl(v))); };
  const draw = () => {
    const isStock = f.what.value === 'stock';
    $('#tp-rows').innerHTML = shown().slice(0, 500).map((v) => {
      const n = sel.has(v.barcode) ? calcNew(v) : null;
      const p = !isStock && n != null && v.cost != null ? profit({ price: n, cost: +v.cost, commission: +(v.commission ?? 0), vat: +(v.vat_rate ?? 20), cargo: +(v.cargo_cost ?? 0), other: +(v.other_cost ?? 0) }) : null;
      const low = !isStock && n != null && v.min_price != null && n < +v.min_price;
      return `<tr data-b="${esc(v.barcode)}"><td><input type="checkbox" ${sel.has(v.barcode) ? 'checked' : ''} aria-label="${esc(vName(v))} seç"></td><td>${esc(vName(v))}</td><td class="r">${isStock ? (v.stock ?? '-') : tl(v.sale_price)}</td><td class="r">${n == null ? '-' : `<b class="${low ? 'neg' : ''}">${isStock ? n : tl(n)}</b>${low ? '<small class="pn-sm" style="display:block">taban fiyatın altında</small>' : ''}`}</td><td class="r">${p ? `<span class="${p.net < 0 ? 'neg' : ''}">${tl(p.net)}</span>` : '-'}</td></tr>`;
    }).join('');
    $('#tp-n').textContent = sel.size + ' ürün seçili'; $('#tp-send').disabled = !sel.size || numIn(f.val.value) == null;
  };
  f.addEventListener('input', draw);
  $('#tp-rows').addEventListener('change', (e) => { const tr = e.target.closest('tr'); if (!tr) return; e.target.checked ? sel.add(tr.dataset.b) : sel.delete(tr.dataset.b); draw(); });
  $('#tp-all').addEventListener('click', () => { shown().forEach((v) => sel.add(v.barcode)); draw(); });
  $('#tp-none').addEventListener('click', () => { sel.clear(); draw(); });
  $('#tp-csv').addEventListener('click', () => csvDl('calfa-urunler.csv', [['Barkod', 'Ürün', 'Fiyat', 'Stok', 'Maliyet', 'Taban fiyat', 'Birim kâr', 'Marj %', 'Yeni değer'], ...shown().map((v) => { const p = vProfit(v), n = sel.has(v.barcode) ? calcNew(v) : null; return [v.barcode, vName(v), v.sale_price, v.stock, v.cost, v.min_price, p ? p.net.toFixed(2) : '', p ? (p.margin * 100).toFixed(1) : '', n ?? '']; })]));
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
  view.innerHTML = head('Kargo ve iade', 'Son 30 günün iade talepleri ve nedenleri. İadeleri onaylama ya da reddetme Trendyol panelinden yapılır.') + '<div id="id"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['orders', 'claims']);
  if (!S.store.connected_at) { $('#id').innerHTML = noConn(); return; }
  const [cl, lines] = await Promise.all([loadClaims(30), loadLines(30)]);
  const box = $('#id'); if (!box) return;
  const units = lines.filter((l) => !CANCEL.includes(l.status)).reduce((a, l) => a + l.qty, 0);
  const reasons = {}; for (const c of cl) reasons[c.reason || 'Belirtilmemiş'] = (reasons[c.reason || 'Belirtilmemiş'] || 0) + 1;
  const rs = Object.entries(reasons).sort((a, b) => b[1] - a[1]), max = rs[0]?.[1] || 1;
  const open = cl.filter((c) => ['Created', 'WaitingInAction', 'InAnalysis', 'Unresolved'].includes(c.status));
  const soldBy = {}; for (const l of lines) if (!CANCEL.includes(l.status)) soldBy[l.barcode] = (soldBy[l.barcode] || 0) + l.qty;
  const pm = new Map();
  for (const c of cl) { const k = c.barcode || c.product_name || '-'; const p = pm.get(k) || { name: c.product_name || c.barcode || '-', units: soldBy[c.barcode] || 0, n: 0, rs: {} }; p.n++; p.rs[c.reason || 'Belirtilmemiş'] = (p.rs[c.reason || 'Belirtilmemiş'] || 0) + 1; pm.set(k, p); }
  const byP = [...pm.values()].map((p) => ({ ...p, rate: p.units ? p.n / p.units : 0, top: Object.entries(p.rs).sort((a, b) => b[1] - a[1])[0][0] })).sort((a, b) => b.rate - a.rate || b.n - a.n);
  const ST = { Created: 'Yeni', WaitingInAction: 'Senden işlem bekliyor', Accepted: 'Kabul edildi', Rejected: 'Reddedildi', Cancelled: 'İptal', InAnalysis: 'İnceleniyor', Unresolved: 'Çözülemedi', WaitingFraudCheck: 'Kontrol ediliyor' };
  box.innerHTML = `<div class="pn-kpis">${kpi('İade talebi', cl.length)}${kpi('İade oranı', units ? '%' + (cl.length / units * 100).toFixed(1) : '-', units ? units + ' satılan adede göre' : '')}${kpi('Açık talep', open.length, '', open.length ? 'warn' : '')}</div>
  ${rs.length ? `<section class="pn-card"><h2>İade nedenleri</h2><div class="pn-bars">${rs.slice(0, 8).map(([r, n]) => `<div class="pn-bar"><span>${esc(r)}</span><i><b style="width:${n / max * 100}%" class="wait"></b></i><small>${n}</small></div>`).join('')}</div>
  <div class="pn-row"><button class="btn pri" type="button" id="b-ai">Calfa nedenleri yorumlasın</button></div><div id="ai-out" aria-live="polite"></div></section>` : ''}
  ${byP.length ? `<section class="pn-card"><h2>Ürün bazında iade oranı</h2><div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Ürün</th><th class="r">Satılan</th><th class="r">İade</th><th class="r">Oran</th><th>En sık neden</th></tr></thead><tbody>${byP.slice(0, 20).map((p) => `<tr><td>${esc(p.name)}</td><td class="r">${p.units}</td><td class="r">${p.n}</td><td class="r"><span class="pn-tag ${p.rate >= 0.15 ? 'bad' : p.rate >= 0.08 ? 'wait' : ''}">${p.units ? pct(p.rate) : '-'}</span></td><td class="pn-sm">${esc(p.top)}</td></tr>`).join('')}</tbody></table></div><p class="pn-sm">Oran, son 30 günde satılan adede göre. %15 ve üstü kırmızı.</p></section>` : ''}
  ${cl.length ? `<div class="pn-tbl-w"><table class="pn-tbl"><thead><tr><th>Tarih</th><th>Ürün</th><th>Neden</th><th>Müşteri notu</th><th>Durum</th></tr></thead><tbody>${cl.map((c) => `<tr><td class="nowrap">${new Date(c.claim_date).toLocaleDateString('tr-TR')}</td><td>${esc(c.product_name || c.barcode || '-')}</td><td>${esc(c.reason || '-')}</td><td class="pn-sm">${esc(c.customer_note || '')}</td><td><span class="pn-tag ${['Created', 'WaitingInAction'].includes(c.status) ? 'bad' : c.status === 'Accepted' ? 'ok' : ''}">${esc(ST[c.status] || c.status || '-')}</span></td></tr>`).join('')}</tbody></table></div>` : `<div class="pn-empty"><b>Son 30 günde iade yok.</b><span>${S.store.orders_synced_at ? '' : '"Trendyol\'dan güncelle" ile iadeleri çek.'}</span></div>`}`;
  $('#b-ai')?.addEventListener('click', async (e) => {
    const b = e.target; b.disabled = true; b.textContent = 'İnceleniyor… (15-20 sn)';
    const { data, error } = await sb.functions.invoke('ai-tool', { body: { store_id: S.store.id, action: 'returns' } });
    b.disabled = false; b.textContent = 'Yeniden yorumla';
    if (error || !data?.ok) return toast(await fnErr(error, data), true);
    $('#ai-out').innerHTML = `<div class="pn-res"><p>${esc(data.summary)}</p>${data.items.length ? `<ul class="pn-list">${data.items.map((i) => `<li><b>${esc(i.product)}</b> (${i.count} iade, en çok: ${esc(i.top_reason)}): ${esc(i.fix)}</li>`).join('')}</ul>` : ''}<p class="pn-sm">AI yorumudur; kararı sen ver.</p></div>`;
  });
}

// ---------- Haftalık rapor
async function vRapor() {
  if (needStore()) return;
  view.innerHTML = head('Haftalık rapor', 'Geçen 7 günün özeti, önceki haftayla karşılaştırmalı. Yazdırabilir ya da PDF olarak kaydedebilirsin.', '<button class="btn" type="button" id="b-print">Yazdır / PDF</button>') + '<div id="rp" class="pn-report"><p class="pn-p">Yükleniyor…</p></div>';
  bindSync(['orders', 'claims']);
  $('#b-print').addEventListener('click', () => print());
  if (!S.store.connected_at) { $('#rp').innerHTML = noConn(); return; }
  const [vs, lines, cl, qs, bb] = await Promise.all([loadVariants(), loadLines(14), loadClaims(14), q('questions', 'status, asked_at', (x) => x.gte('asked_at', sinceISO(14))), q('buybox', 'barcode, buybox_order')]);
  const box = $('#rp'); if (!box) return;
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
  <h2>Müşteri soruları</h2><p class="pn-p">${q1.length} soru geldi, ${sent} tanesi cevaplandı.</p>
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
  question_wait: ['Bekleyen soru uyarısı', 'Bir müşteri sorusu şu kadar saattir cevapsız kalınca', 'hours', 12, 'saat'],
};
async function vKurallar() {
  if (needStore()) return;
  view.innerHTML = head('Otomatik kurallar', 'Calfa verilerini 5 dakikada bir kontrol eder; kural tutunca Özet sayfasında uyarı görürsün. Kurallar fiyat ya da stok değiştirmez.') + '<div id="ku"><p class="pn-p">Yükleniyor…</p></div>';
  const rules = await q('rules', '*', (x) => x.order('created_at'));
  const box = $('#ku'); if (!box) return;
  const by = Object.fromEntries(rules.map((r) => [r.kind, r]));
  box.innerHTML = `<div class="pn-rules">${Object.entries(RK).map(([k, [t, d, p, def, unit]]) => { const r = by[k]; return `<div class="pn-rule" data-k="${k}"><label class="pn-sw"><input type="checkbox" ${r?.on ? 'checked' : ''}><span class="sr">${t}</span></label><div><b>${t}</b><small>${d}${p ? `: <input class="pn-num" inputmode="numeric" value="${r?.params?.[p] ?? def}" aria-label="${t} değeri"> ${unit}` : ''}</small></div></div>`; }).join('')}</div>
  <p class="pn-sm">WhatsApp ve e-posta bildirimleri sonraki fazda eklenecek.</p>`;
  const save = async (el) => {
    const k = el.dataset.k, [, , p, def] = RK[k], on = el.querySelector('[type=checkbox]').checked, inp = el.querySelector('.pn-num');
    const val = inp ? Math.max(0, parseInt(inp.value, 10) || def) : null, params = p ? { [p]: val } : {};
    const r = by[k];
    const { data, error } = r ? await sb.from('rules').update({ on, params }).eq('id', r.id).select().single() : await sb.from('rules').insert({ store_id: S.store.id, kind: k, on, params }).select().single();
    if (error) return toast(error.message, true);
    by[k] = data; toast(on ? 'Kural açık.' : 'Kural kapalı.');
  };
  box.addEventListener('change', (e) => { const el = e.target.closest('.pn-rule'); if (el) save(el); });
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
  <p class="pn-sm">Bayram tarihleri yaklaşıktır; Diyanet takvimi kesinleşince güncellenecek.</p>`;
}

// ---------- E-ihracat çevirisi
async function vIhracat() {
  if (needStore()) return;
  view.innerHTML = `<h1 class="pn-h">E-ihracat</h1><p class="pn-p">İlanını yurt dışı pazarları için çevir. Calfa anlamı korur, özellik eklemez; hedef pazara özel uyarıları da yazar.</p><div id="ih"></div>`;
  if (!S.store.connected_at) { $('#ih').innerHTML = noConn(); return; }
  const ps = await q('products', 'ext_id, title', (x) => x.order('title'), 1000);
  const box = $('#ih'); if (!box) return;
  if (!ps.length) { box.innerHTML = '<div class="pn-empty"><b>Ürün yok.</b><span><a href="#urunler">Ürünler</a> sayfasından Trendyol\'dan güncelle.</span></div>'; return; }
  box.innerHTML = `<section class="pn-card"><form class="pn-form" id="f-ih"><label>Ürün<select name="p">${ps.map((p) => `<option value="${esc(p.ext_id)}">${esc(p.title)}</option>`).join('')}</select></label>
  <label>Dil<select name="lang"><option value="en">İngilizce</option><option value="de">Almanca</option><option value="ar">Arapça</option><option value="az">Azerbaycan Türkçesi</option><option value="ru">Rusça</option><option value="ro">Rumence</option></select></label>
  <button class="btn pri" type="submit">Çevir</button></form></section><div id="ih-out" aria-live="polite"></div>`;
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

// Telefona kurulabilen panel
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

boot().catch((e) => { const w = $('#pn-wait'); if (w) w.textContent = 'Panel açılamadı: ' + e.message; });
}
