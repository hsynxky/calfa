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
  route();
  setInterval(() => { if (location.hash === '#sorular' || !location.hash) loadQs(true); }, 60000);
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
  S.vs = null; topline(); render();
});
$('#pn-out').addEventListener('click', () => sb.auth.signOut());

// ---------- yönlendirme ----------
const VIEWS = { sorular: vSorular, sss: vSss, urunler: vUrunler, kar: vKar, kampanya: vKampanya, ilan: vIlan, sor: vSor, magaza: vMagaza };
function route() {
  let v = location.hash.slice(1);
  if (!VIEWS[v]) v = S.store ? 'sorular' : 'magaza';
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
  if (location.hash === '#sorular' || !location.hash) drawQs();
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
const pct = (n) => '%' + (n * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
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

boot().catch((e) => { const w = $('#pn-wait'); if (w) w.textContent = 'Panel açılamadı: ' + e.message; });
}
