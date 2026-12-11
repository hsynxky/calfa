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
  $('#pn-me').textContent = [[S.user.user_metadata?.ad, S.user.user_metadata?.soyad].filter(Boolean).join(' '), S.user.email || (S.user.phone ? '+' + String(S.user.phone).replace(/^\+/, '') : '')].filter(Boolean).join(' · ');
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
  topline(); render();
});
$('#pn-out').addEventListener('click', () => sb.auth.signOut());

// ---------- yönlendirme ----------
const VIEWS = { sorular: vSorular, sss: vSss, magaza: vMagaza };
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
// Mağaza bağlamadan önce e-posta doğrulanır (kayıtta yalnızca telefon doğrulanıyor).
const mailOk = () => !!(S.user.email && S.user.email_confirmed_at);
function vMail() {
  const pending = S.user.new_email || S.mailPending || '';
  view.innerHTML = `
  <h1 class="pn-h">Mağazanı bağlamadan önce</h1>
  <section class="pn-card">
    <h2>E-posta adresini doğrula</h2>
    <p class="pn-p">Bağlantı uyarıları, haftalık özet ve önemli bildirimler bu adrese gelecek. Adresine 6 haneli bir kod göndereceğiz.</p>
    <form id="f-mail" class="pn-form">
      <label>E-posta<input name="email" type="email" autocomplete="email" required value="${esc(pending)}"></label>
      <button class="btn pri" type="submit">Kod gönder</button>
    </form>
    <form id="f-mcode" class="pn-form" ${pending ? '' : 'hidden'}>
      <p class="pn-p" id="mc-msg">${pending ? esc(pending) + ' adresine gönderdiğimiz 6 haneli kodu yaz.' : ''}</p>
      <label>6 haneli kod<input name="kod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" class="pn-code" required></label>
      <button class="btn pri" type="submit">Doğrula</button>
    </form>
  </section>`;
  const fm = $('#f-mail'), fc = $('#f-mcode');
  fm.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = fm.querySelector('button'); b.disabled = true;
    const email = fm.email.value.trim();
    const { error } = await sb.auth.updateUser({ email });
    b.disabled = false;
    if (error) return toast(/already|registered|exists/i.test(error.message) ? 'Bu e-posta başka bir hesapta kayıtlı.' : 'Kod gönderilemedi: ' + error.message, true);
    S.mailPending = email; fc.hidden = false; $('#mc-msg').textContent = email + ' adresine gönderdiğimiz 6 haneli kodu yaz.'; fc.kod.focus();
    toast('Kod gönderildi. Gereksiz klasörüne de bak.');
  });
  fc.kod.addEventListener('input', () => { fc.kod.value = fc.kod.value.replace(/\D/g, '').slice(0, 6); });
  fc.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = S.mailPending || fm.email.value.trim();
    const { error } = await sb.auth.verifyOtp({ email, token: fc.kod.value, type: 'email_change' });
    if (error) return toast('Kod hatalı ya da süresi dolmuş.', true);
    const { data } = await sb.auth.getUser(); S.user = data.user || S.user;
    $('#pn-me').textContent = S.user.email || '';
    toast('E-postan doğrulandı.'); vMagaza();
  });
}

function vMagaza() {
  if (!mailOk()) return vMail();
  const s = S.store, meta = S.user.user_metadata || {};
  view.innerHTML = `
  <h1 class="pn-h">${s ? 'Mağaza ve bağlantı' : 'Mağazanı ekle'}</h1>
  <section class="pn-card">
    <h2>Mağaza bilgisi</h2>
    <form id="f-store" class="pn-form">
      <label>Mağaza adı<input name="name" required maxlength="120" value="${esc(s?.name ?? '')}"></label>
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

boot().catch((e) => { const w = $('#pn-wait'); if (w) w.textContent = 'Panel açılamadı: ' + e.message; });
}
