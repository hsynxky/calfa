// Calfa Site, gelen talepler, Referans Sayfası, Mağaza Seçkisi (Evimde Gör ile).
{
const P = window.CALFA_PANEL, B = window.CALFA_BIZ, H = window.CALFA_BIZP;
if (P && B && H) {
const { sb, S, $, esc, view, toast, ago, tl, tl0, pct, numIn, fmtIn, headNo, kpi, canWrite, canAnswer, needStore, VIEWS } = P;
const wrapView = () => { const V = document.createElement('div'); V.append(...view.childNodes); view.append(V); return V; };
const { tok, pubUrl, clone, dt, dd, val, recs, put, del, events, qrSvg, linkBox, empty, opts, st } = H;

const shrink = (file, max = 900, limit = 70000) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)); const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); let q = 0.82, u = c.toDataURL('image/jpeg', q); while (u.length > limit && q > 0.3) { q -= 0.08; u = c.toDataURL('image/jpeg', q); } URL.revokeObjectURL(i.src); ok(u); }; i.onerror = () => no(new Error('Fotoğraf okunamadı')); i.src = URL.createObjectURL(file); });

// Sektör şablonları: ziyaretçinin dolduracağı sorular. key 'hizmet' talebin başlığında kullanılır.
const TPL = {
  perde: { name: 'Perde ve mobilya döşeme', headline: 'Odanız için perde fiyatı alın', cta: 'Odam için fiyat al', q: [
    { key: 'hizmet', label: 'Ne istiyorsun?', type: 'select', options: ['Tül', 'Stor', 'Zebra', 'Fon perde', 'Emin değilim'], req: true },
    { key: 'oda', label: 'Hangi oda?', type: 'text' }, { key: 'pencere', label: 'Pencere sayısı', type: 'number' },
    { key: 'olcu_durum', label: 'Ölçü durumu', type: 'select', options: ['Ölçü aldım', 'Yaklaşık biliyorum', 'Bilmiyorum, keşif istiyorum'], req: true },
    { key: 'olcu', label: 'Yaklaşık en ve yükseklik (cm)', type: 'text' }, { key: 'montaj', label: 'Montaj istiyor musun?', type: 'select', options: ['Evet', 'Hayır'] },
    { key: 'ilce', label: 'İlçe', type: 'text', req: true }, { key: 'kat', label: 'Kat ve asansör', type: 'text' }, { key: 'foto', label: 'Odanın fotoğrafı', type: 'photo' }, { key: 'not', label: 'Eklemek istediğin', type: 'textarea' }] },
  mobilya: { name: 'Özel mobilya', headline: 'Ölçünüze özel mobilya', cta: 'Fiyat ve keşif iste', q: [
    { key: 'hizmet', label: 'Ne yaptırmak istiyorsun?', type: 'select', options: ['Koltuk', 'Mutfak dolabı', 'Gardırop', 'Yatak odası', 'Diğer'], req: true },
    { key: 'olcu', label: 'Alanın eni, derinliği, yüksekliği (cm)', type: 'text' }, { key: 'tercih', label: 'Model, renk ya da kumaş tercihi', type: 'text' },
    { key: 'ilce', label: 'İlçe', type: 'text', req: true }, { key: 'kat', label: 'Kaçıncı kat, asansör var mı?', type: 'text', req: true }, { key: 'foto', label: 'Alanın fotoğrafı', type: 'photo' }, { key: 'not', label: 'Not', type: 'textarea' }] },
  tadilat: { name: 'Tadilat ve hizmet', headline: 'Keşif randevusu alın', cta: 'Keşif iste', q: [
    { key: 'hizmet', label: 'Hangi iş?', type: 'select', options: ['Boya', 'Fayans', 'Mutfak', 'Banyo', 'Elektrik', 'Diğer'], req: true },
    { key: 'ilce', label: 'İlçe', type: 'text', req: true }, { key: 'kapsam', label: 'İşin kapsamı', type: 'textarea' }, { key: 'alan', label: 'Yaklaşık metrekare', type: 'number' },
    { key: 'zaman', label: 'Keşif için uygun zaman', type: 'select', options: ['Hafta içi gündüz', 'Hafta içi akşam', 'Hafta sonu'] }, { key: 'foto', label: 'Fotoğraf', type: 'photo' }] },
  etkinlik: { name: 'Davet ve etkinlik', headline: 'Tarihiniz uygun mu, hemen öğrenin', cta: 'Uygun gün sor', q: [
    { key: 'hizmet', label: 'Etkinlik türü', type: 'select', options: ['Düğün', 'Nişan', 'Kına', 'Doğum günü', 'Kurumsal'], req: true },
    { key: 'tarih', label: 'İstediğin tarih', type: 'date', req: true }, { key: 'alt_tarih', label: 'Alternatif tarih', type: 'date' }, { key: 'kisi', label: 'Kişi sayısı', type: 'number', req: true },
    { key: 'paket', label: 'Paket tercihi', type: 'select', options: ['Sadece mekân', 'Mekân + menü', 'Her şey dahil'] }, { key: 'not', label: 'Not', type: 'textarea' }] },
  toptan: { name: 'Toptan satış', headline: 'Bayimiz olun', cta: 'Bayi erişimi iste', q: [
    { key: 'firma', label: 'Firma adı', type: 'text', req: true }, { key: 'sehir', label: 'Şehir', type: 'text', req: true },
    { key: 'hizmet', label: 'İlgilendiğin ürün grubu', type: 'text' }, { key: 'adet', label: 'Aylık tahmini alım', type: 'text' }, { key: 'not', label: 'Not', type: 'textarea' }] },
  emlak: { name: 'Emlak ofisi', headline: 'Evinizi doğru sunalım', cta: 'Görüşme iste', q: [
    { key: 'hizmet', label: 'Talebin', type: 'select', options: ['Evimi satmak istiyorum', 'Evimi kiraya vermek istiyorum', 'Ev arıyorum'], req: true },
    { key: 'bolge', label: 'Bölge', type: 'text', req: true }, { key: 'butce', label: 'Bütçe ya da beklenen fiyat', type: 'text' }, { key: 'not', label: 'Not', type: 'textarea' }] },
};
// Taleplerde tekrar eden ama formda sorulmayan konular (öğrenen form).
const TOPICS = [['kat', /asansör|kaçıncı kat|kat\b|merdiven/, { key: 'kat', label: 'Kaçıncı kat, asansör var mı?', type: 'text' }], ['olcu', /ölçü|\bcm\b|en(i)?\b|boy(u)?\b|metre/, { key: 'olcu', label: 'Yaklaşık ölçü (cm)', type: 'text' }], ['renk', /renk|kumaş|desen|numune/, { key: 'tercih', label: 'Renk ya da kumaş tercihi', type: 'text' }], ['gun', /hangi gün|cumartesi|pazar|hafta sonu|montaj günü|ne zaman/, { key: 'zaman', label: 'Uygun gün', type: 'text' }], ['butce', /bütçe|fiyat aralığı|en fazla|kaç para/, { key: 'butce', label: 'Bütçe aralığı', type: 'text' }], ['ilce', /ilçe|mahalle|adres|semt/, { key: 'ilce', label: 'İlçe', type: 'text' }]];
function suggestQuestions(site, leads, quotes) {
  const have = new Set((site.data.questions || []).map((x) => x.key));
  const texts = [...leads.slice(0, 20).map((l) => Object.values(l.data?.answers || {}).join(' ') + ' ' + (l.data?.note || '') + ' ' + (l.data?.followup || '')), ...quotes.slice(0, 20).flatMap((q) => (q.data?.change_requests || []).map((c) => c.text))].map((t) => t.toLocaleLowerCase('tr-TR'));
  return TOPICS.filter(([k, , qq]) => !have.has(qq.key)).map(([k, re, qq]) => ({ k, q: qq, n: texts.filter((t) => re.test(t)).length, of: texts.length })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n);
}
const SLUG = /^[a-z0-9-]{3,40}$/;
const slugify = (s) => String(s || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

// ---------- Calfa Site ----------
async function vSite() {
  if (needStore()) return;
  const [[site0], leads, quotes] = await Promise.all([recs('site', (x) => x, 1), recs('lead'), recs('quote')]);
  const site = site0 || { kind: 'site', title: S.store.name, status: 'kapali', token: null, data: { sector: 'perde', ...clone({ headline: TPL.perde.headline, cta: TPL.perde.cta, questions: TPL.perde.q }), color: '#14532d', price_mode: 'teklif', photos: [] } };
  const d = site.data; const tp = TPL[d.sector] || TPL.perde; const sug = suggestQuestions(site, leads, quotes);
  view.innerHTML = headNo('Calfa Site', 'İşletme türünü seç, örnek fotoğraf ekle, hizmet bölgeni ve fiyat gösterme biçimini belirle. Calfa sayfayı, ilk müşteri sorularını ve bu soruların düşeceği talep kaydını birlikte hazırlar.') +
  `<section class="pn-card"><h2>Sayfa</h2><div class="pn-form bz-grid">
    <label>Şablon<select id="s-sec">${opts(Object.fromEntries(Object.entries(TPL).map(([k, v]) => [k, v.name])), d.sector)}</select></label>
    <label>Adres (calfa.../b.html?t=)<input id="s-slug" value="${esc(site.token || slugify(S.store.name))}" maxlength="40" pattern="[a-z0-9-]{3,40}"></label>
    <label>Marka rengi<input id="s-col" type="color" value="${esc(d.color || '#14532d')}"></label>
    <label>Fiyat gösterimi<select id="s-pm">${opts({ teklif: 'Fiyat teklifle verilir', baslangic: '"... TL\'den başlayan" yaz', gizli: 'Fiyattan söz etme' }, d.price_mode)}</select></label>
    <label class="wide">Başlık<input id="s-h" value="${esc(d.headline || tp.headline)}" maxlength="140"></label>
    <label class="wide">Kısa tanıtım<textarea id="s-in" rows="3" maxlength="800">${esc(d.intro || '')}</textarea></label>
    <label>Hizmet bölgesi<input id="s-reg" value="${esc(d.region || '')}" maxlength="200" placeholder="Ör. Kadıköy, Ataşehir, Üsküdar"></label>
    <label>Düğme yazısı<input id="s-cta" value="${esc(d.cta || tp.cta)}" maxlength="60"></label>
    <label>Başlangıç fiyatı (TL)<input id="s-from" value="${val(d.price_from)}" inputmode="decimal"></label>
    <label class="wide">Google yorum bağlantın (isteğe bağlı)<input id="s-rev" value="${esc(d.review_url || '')}" maxlength="300" placeholder="https://g.page/r/..."></label>
  </div>
  <h3>Örnek işler (en fazla 3 fotoğraf)</h3><div class="bz-photos">${(d.photos || []).map((p, i) => `<figure><img src="${p}" alt=""><button class="btn sm" type="button" data-rp="${i}">Kaldır</button></figure>`).join('')}</div>
  ${(d.photos || []).length < 3 ? '<input type="file" id="s-ph" accept="image/*" multiple>' : ''}
  <p class="pn-sm">Fotoğraflar küçültülür. İnsan yüzü, adres ya da plaka görünen fotoğraf koyma.</p></section>
  <section class="pn-card"><h2>Ziyaretçinin dolduracağı form</h2><ul class="bz-checks">${(d.questions || []).map((x, i) => `<li><label><input type="checkbox" data-qon="${i}" ${x.off ? '' : 'checked'}> <input data-ql="${i}" value="${esc(x.label)}" maxlength="80" style="min-width:260px"> <small class="pn-sm">${esc({ text: 'kısa yazı', textarea: 'uzun yazı', select: 'seçenek', number: 'sayı', date: 'tarih', photo: 'fotoğraf' }[x.type] || x.type)}${x.req ? ' · zorunlu' : ''}</small></label></li>`).join('')}</ul>
  <p class="pn-sm">Ad ve telefon her zaman sorulur. Ziyaretçi KVKK metnini onaylamadan gönderemez.</p>
  ${sug.length ? `<div class="pn-note"><b>Form öğreniyor:</b> ${sug.map((x) => `Son ${x.of} talep ve değişiklik isteğinin ${x.n} tanesinde "${esc(x.q.label.toLocaleLowerCase('tr-TR'))}" konusu geçmiş. <button class="btn sm" type="button" data-sg="${x.k}">Forma ekle</button>`).join('<br>')}</div>` : ''}</section>
  ${canAnswer() ? `<div class="pn-row"><button class="btn" type="button" id="s-save">Kaydet</button><button class="btn pri" type="button" id="s-pub">${site.status === 'yayinda' ? 'Kaydet (yayında)' : 'Kaydet ve yayına al'}</button>${site.status === 'yayinda' ? '<button class="btn" type="button" id="s-off">Yayından kaldır</button>' : ''}</div>` : ''}
  ${site.token && site.status === 'yayinda' ? `<section class="pn-card"><h2>Sayfan yayında</h2>${linkBox(pubUrl(site.token), 'Bize buradan ulaşabilirsiniz:')}${d.review_url ? `<h3>Yorum karekodu</h3><div class="bz-qr">${qrSvg(d.review_url, 4)}</div><p class="pn-sm">Teslimden sonra müşteriye bu karekodu göster. Yorum için ödül verme; sadece memnun müşteriyi seçme.</p>` : ''}</section>` : ''}
  <section class="pn-card"><h2>Ölçüm</h2><div class="pn-kpis">${kpi('Siteden gelen talep', leads.filter((l) => l.data?.source === 'site').length)}${kpi('Eksik bilgi için geri dönülen', leads.filter((l) => l.data?.followup).length, 'form iyileşince düşmeli')}${kpi('Teklife dönen', leads.filter((l) => l.data?.quote_id).length)}</div></section>`;
  const read = () => {
    d.sector = $('#s-sec').value; d.color = $('#s-col').value; d.price_mode = $('#s-pm').value; d.headline = $('#s-h').value.trim(); d.intro = $('#s-in').value.trim(); d.region = $('#s-reg').value.trim(); d.cta = $('#s-cta').value.trim(); d.price_from = numIn($('#s-from').value); d.review_url = /^https:\/\//.test($('#s-rev').value.trim()) ? $('#s-rev').value.trim() : '';
    for (const i of view.querySelectorAll('[data-qon]')) d.questions[+i.dataset.qon].off = !i.checked;
    for (const i of view.querySelectorAll('[data-ql]')) d.questions[+i.dataset.ql].label = i.value.trim() || d.questions[+i.dataset.ql].label;
  };
  const save = async (status) => {
    read(); const slug = $('#s-slug').value.trim(); if (!SLUG.test(slug)) return toast('Adres 3-40 karakter olmalı; küçük harf, rakam ve tire.', true);
    const r = await put({ ...site, title: S.store.name, token: slug, status: status || site.status, data: d });
    if (r) { toast(status === 'yayinda' ? 'Sayfan yayında.' : 'Kaydedildi'); vSite(); } else toast('Bu adres alınmış olabilir; başka bir adres dene.', true);
  };
  $('#s-sec').addEventListener('change', () => { const t = TPL[$('#s-sec').value]; if (!confirm('Şablon değişince form soruları yeni şablona göre yeniden kurulur. Devam?')) { $('#s-sec').value = d.sector; return; } read(); d.questions = clone(t.q); d.headline = t.headline; d.cta = t.cta; site.data = d; put({ ...site, token: site.token || null, data: d }).then(() => vSite()); });
  $('#s-ph')?.addEventListener('change', async (e) => { read(); for (const f of [...e.target.files].slice(0, 3 - (d.photos || []).length)) { try { d.photos = [...(d.photos || []), await shrink(f, 1000, 55000)]; } catch (x) { toast(x.message, true); } } site.data = d; if (await put({ ...site, token: site.token || null })) vSite(); });
  const V = wrapView();
  V.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.dataset.rp != null) { read(); d.photos.splice(+t.dataset.rp, 1); if (await put({ ...site, data: d })) vSite(); }
    if (t.dataset.sg) { read(); const s = TOPICS.find((x) => x[0] === t.dataset.sg); d.questions.splice(Math.max(0, d.questions.length - 1), 0, clone(s[2])); if (await put({ ...site, data: d })) { toast('Soru forma eklendi. Etkisini "eksik bilgi için geri dönülen" sayısında izle.'); vSite(); } }
    if (t.id === 's-save') save(); if (t.id === 's-pub') save('yayinda'); if (t.id === 's-off') save('kapali');
  });
}

// ---------- Gelen talepler ----------
const LSTAT = { yeni: 'Yeni', arandi: 'Arandı', eksik: 'Bilgi bekleniyor', kesif: 'Keşif planlandı', teklif: 'Teklif verildi', kazanildi: 'Kazanıldı', kayip: 'Kaybedildi' };
async function vTalepler() {
  if (needStore()) return;
  view.innerHTML = headNo('Gelen talepler', 'Sitenden, seçkiden ve bakım kartından gelen talepler. Eksik bilgi varsa soru mesajı hazır gelir; tek tıkla teklife çevirebilirsin.') + '<div id="ld"><p class="pn-p">Yükleniyor…</p></div>';
  const [ls, [site]] = await Promise.all([recs('lead'), recs('site', (x) => x, 1)]); const box = $('#ld'); if (!box) return;
  if (!ls.length) { box.innerHTML = empty('Henüz talep yok.', '<a href="#site">Calfa Site</a> sayfanı yayına al ve bağlantıyı sosyal medya profiline ekle.'); return; }
  const SRC = { site: 'Site', selection: 'Seçki', service_card: 'Bakım kartı' };
  box.innerHTML = `<div class="pn-kpis">${kpi('Yeni', ls.filter((x) => x.status === 'yeni').length, '', ls.some((x) => x.status === 'yeni') ? 'warn' : '')}${kpi('Bilgi bekleyen', ls.filter((x) => x.status === 'eksik').length)}${kpi('Teklife dönen', ls.filter((x) => x.data?.quote_id).length)}${kpi('Toplam', ls.length)}</div>` +
  ls.map((l) => { const a = l.data?.answers || {}; const qs = (site?.data?.questions || []); const note = Object.values(a).join(' '); const miss = B.missingQuestions(site?.data?.sector === 'mobilya' ? 'mobilya' : site?.data?.sector === 'tadilat' ? 'tadilat' : site?.data?.sector === 'perde' ? 'perde' : 'genel', note, { district: a.ilce }).slice(0, 4);
    return `<section class="pn-card" data-ld="${l.id}"><div class="pn-row" style="justify-content:space-between;flex-wrap:wrap"><h2>${esc(l.title)}</h2><span><span class="pn-tag">${esc(SRC[l.data?.source] || l.data?.source || '')}</span> <span class="pn-tag${l.status === 'yeni' ? ' warn' : ''}">${esc(LSTAT[l.status] || l.status)}</span> <small class="pn-sm">${ago(l.created_at)}</small></span></div>
    <dl class="bz-dl"><dt>İletişim</dt><dd>${esc(l.data?.contact || '-')}</dd>${Object.entries(a).filter(([, v]) => v).map(([k, v]) => `<dt>${esc(qs.find((x) => x.key === k)?.label || k)}</dt><dd>${esc(v)}</dd>`).join('')}${l.data?.kept ? `<dt>Seçkide bıraktığı</dt><dd>${esc(l.data.kept.join(', '))}</dd>` : ''}${l.data?.sample ? `<dt>Numune</dt><dd>${esc(l.data.sample)}</dd>` : ''}${l.data?.note ? `<dt>Not</dt><dd>${esc(l.data.note)}</dd>` : ''}</dl>
    ${(l.data?.photos || []).length ? `<div class="bz-photos">${l.data.photos.map((p) => `<figure><img src="${p}" alt="Müşterinin gönderdiği fotoğraf"></figure>`).join('')}</div>` : ''}
    ${miss.length && !l.data?.quote_id ? `<details><summary>Eksik bilgi mesajı (${miss.length} soru)</summary><p class="pn-res" id="mq-${l.id}">${esc('Merhaba ' + (l.data?.name || '') + ', talebiniz için teşekkürler. Doğru fiyat verebilmemiz için:\n' + miss.map((x, i) => `${i + 1}. ${x.q}`).join('\n'))}</p><div class="pn-row"><button class="btn sm" type="button" data-copy="mq-${l.id}">Kopyala</button>${canAnswer() ? '<button class="btn sm" type="button" data-asked>Sordum, bilgi bekleniyor</button>' : ''}</div></details>` : ''}
    ${canAnswer() ? `<div class="pn-row" style="flex-wrap:wrap">${l.data?.quote_id ? `<a class="btn sm" href="#teklif" data-goq="${l.data.quote_id}">Teklife git</a>` : '<button class="btn sm pri" type="button" data-toq>Teklife çevir</button>'}<select data-st aria-label="Durum">${opts(LSTAT, l.status)}</select><button class="btn sm" type="button" data-sv>Durumu kaydet</button>${canWrite() ? '<button class="btn sm danger" type="button" data-dl>Sil</button>' : ''}</div>` : ''}</section>`; }).join('');
  box.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-ld]'); if (!c) return; const l = ls.find((x) => x.id === c.dataset.ld); const t = e.target;
    if (t.dataset.goq) { e.preventDefault(); st.qid = t.dataset.goq; location.hash = '#teklif'; return; }
    if (t.matches('[data-asked]')) { const d = clone(l.data); d.followup = new Date().toISOString(); if (await put({ ...l, data: d, status: 'eksik' })) vTalepler(); }
    if (t.matches('[data-sv]')) { if (await put({ ...l, status: c.querySelector('[data-st]').value })) { toast('Kaydedildi'); vTalepler(); } }
    if (t.matches('[data-dl]')) { if (await del(l.id)) vTalepler(); }
    if (t.matches('[data-toq]')) {
      const a = l.data?.answers || {}; const sec = ['perde', 'mobilya', 'tadilat'].includes(site?.data?.sector) ? site.data.sector : 'genel';
      const note = Object.entries(a).filter(([, v]) => v).map(([k, v]) => `${(site?.data?.questions || []).find((x) => x.key === k)?.label || k}: ${v}`).join('\n') + (l.data?.note ? '\n' + l.data.note : '');
      const qr = await put({ kind: 'quote', title: l.data?.name || l.title, status: 'acik', data: { sector: sec, target_margin: 0.3, customer: { name: l.data?.name || '', phone: l.data?.contact || '', district: a.ilce || '', note }, lead_id: l.id, ref_id: l.data?.ref || null, versions: [{ v: 1, options: [{ name: 'Seçenek 1', days: 7, lines: [] }], note: '' }] } });
      if (!qr) return; const d = clone(l.data); d.quote_id = qr.id; await put({ ...l, data: d, status: 'teklif' }); st.qid = qr.id; location.hash = '#teklif';
    }
  });
}

// ---------- Referans Sayfası ----------
async function vReferans() {
  if (needStore()) return;
  view.innerHTML = headNo('Referans sayfası', 'Tamamlanan işin önce-sonra fotoğrafları sitende görünür. Ziyaretçi "Benzerini istiyorum" derse formda o işin kapsamı seçili gelir. Müşterinin hangi görselin nerede yayımlanabileceğine izni kaydedilir.', canAnswer() ? '<button class="btn pri" type="button" id="rf-new">Yeni referans</button>' : '') + '<div id="rf"><p class="pn-p">Yükleniyor…</p></div>';
  const [rs, ls, qs] = await Promise.all([recs('reference'), recs('lead'), recs('quote')]); const box = $('#rf'); if (!box) return;
  $('#rf-new')?.addEventListener('click', async () => { if (await put({ kind: 'reference', title: 'Yeni iş', status: 'taslak', data: { consent: {} } })) vReferans(); });
  if (!rs.length) { box.innerHTML = empty('Henüz referans yok.', 'Teslim ettiğin bir işin önce ve sonra fotoğrafını ekle.'); return; }
  const won = new Set(['secildi', 'onaylandi', 'uretimde', 'bitti']);
  box.innerHTML = rs.map((r) => { const d = r.data || {}; const L = ls.filter((l) => l.data?.ref === r.id); const W = qs.filter((q) => q.data?.ref_id === r.id && won.has(q.status));
    return `<section class="pn-card" data-rf="${r.id}"><div class="pn-row" style="justify-content:space-between"><h2>${esc(r.title)}</h2><span class="pn-tag${r.status === 'yayinda' ? ' ok' : ''}">${r.status === 'yayinda' ? 'Sitede yayında' : 'Taslak'}</span></div>
    <div class="pn-form bz-grid"><label>Başlık<input data-k="title" value="${esc(r.title)}" maxlength="120"></label><label>Bölge (ilçe yeter, adres yazma)<input data-k="region" value="${esc(d.region || '')}" maxlength="80"></label><label class="wide">Kapsam<input data-k="scope" value="${esc(d.scope || '')}" maxlength="300" placeholder="Ör. Salon ve yatak odası, keten tül + stor, montaj dahil"></label></div>
    <div class="bz-ba"><figure>${d.before ? `<img src="${d.before}" alt="Önce">` : '<span class="pn-sm">Önce</span>'}<input type="file" accept="image/*" data-ph="before"></figure><figure>${d.after ? `<img src="${d.after}" alt="Sonra">` : '<span class="pn-sm">Sonra</span>'}<input type="file" accept="image/*" data-ph="after"></figure></div>
    <fieldset class="bz-checks"><legend class="pn-sm">Müşterinin izni</legend><label><input type="checkbox" data-c="site" ${d.consent?.site ? 'checked' : ''}> Sitede yayımlanabilir</label><label><input type="checkbox" data-c="sosyal" ${d.consent?.sosyal ? 'checked' : ''}> Sosyal medyada paylaşılabilir</label><label><input type="checkbox" data-c="kisisel" ${d.consent?.kisisel ? 'checked' : ''}> Fotoğraflarda kişi, adres ya da plaka görünmüyor</label></fieldset>
    <div class="pn-kpis">${kpi('Bu işten gelen talep', L.length)}${kpi('Kabul edilen teklif', W.length)}</div>
    ${canAnswer() ? `<div class="pn-row"><button class="btn sm" type="button" data-sv>Kaydet</button><button class="btn sm pri" type="button" data-pub>${r.status === 'yayinda' ? 'Yayından kaldır' : 'Sitede yayımla'}</button>${canWrite() ? '<button class="btn sm danger" type="button" data-dl>Sil</button>' : ''}</div>` : ''}</section>`; }).join('');
  const readC = (c, r) => { const d = clone(r.data); d.region = c.querySelector('[data-k=region]').value.trim(); d.scope = c.querySelector('[data-k=scope]').value.trim(); d.consent = Object.fromEntries([...c.querySelectorAll('[data-c]')].map((i) => [i.dataset.c, i.checked])); return { ...r, title: c.querySelector('[data-k=title]').value.trim() || 'İş', data: d }; };
  box.addEventListener('change', async (e) => { const i = e.target.closest('[data-ph]'); if (!i) return; const c = i.closest('[data-rf]'); const r = readC(c, rs.find((x) => x.id === c.dataset.rf)); try { r.data[i.dataset.ph] = await shrink(i.files[0], 700, 60000); if (await put(r)) vReferans(); } catch (x) { toast(x.message, true); } });
  box.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-rf]'); if (!c) return; const r0 = rs.find((x) => x.id === c.dataset.rf); const r = readC(c, r0);
    if (e.target.matches('[data-sv]')) { if (await put(r)) { toast('Kaydedildi'); vReferans(); } }
    if (e.target.matches('[data-dl]')) { if (await del(r.id)) vReferans(); }
    if (e.target.matches('[data-pub]')) { if (r0.status !== 'yayinda') { if (!r.data.consent?.site || !r.data.consent?.kisisel) return toast('Yayımlamak için müşterinin site iznini ve kişisel bilgi kontrolünü işaretle.', true); if (!r.data.after) return toast('En az "sonra" fotoğrafı gerekli.', true); } if (await put({ ...r, status: r0.status === 'yayinda' ? 'taslak' : 'yayinda' })) vReferans(); }
  });
}

// ---------- Mağaza Seçkisi + Evimde Gör ----------
async function vSecki() {
  if (needStore()) return;
  view.innerHTML = headNo('Mağaza seçkisi', 'Mağazada danışman seçilen ürünleri bir araya getirir; müşteri karekodla eve götürür, diğer karar vericiye iletir, birini çıkarır ve teklif ya da numune ister. Renk ya da zemin ürünlerinde müşteri kendi odasının fotoğrafında deneyebilir (Evimde Gör).', canAnswer() ? '<button class="btn pri" type="button" id="sk-new">Yeni seçki</button>' : '') + '<div id="sk"><p class="pn-p">Yükleniyor…</p></div>';
  const [rs, ls] = await Promise.all([recs('selection'), recs('lead')]); const box = $('#sk'); if (!box) return;
  $('#sk-new')?.addEventListener('click', async () => { const v = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10); if (await put({ kind: 'selection', title: 'Yeni seçki', status: 'acik', token: tok(), data: { items: [], valid_until: v, room: false } })) vSecki(); });
  const req = rs.filter((r) => ls.some((l) => l.parent_id === r.id)).length;
  box.innerHTML = `<div class="pn-kpis">${kpi('Seçki', rs.length)}${kpi('Talebe dönen', req, rs.length ? pct(req / rs.length) : '')}${kpi('Numune isteyen', ls.filter((l) => l.data?.source === 'selection' && l.data?.sample).length)}</div>` + (rs.length ? rs.map((r) => { const d = r.data || {}; const L = ls.filter((l) => l.parent_id === r.id);
    return `<section class="pn-card" data-sk="${r.id}"><div class="pn-row" style="justify-content:space-between"><h2>${esc(r.title)}</h2><span class="pn-tag${L.length ? ' ok' : ''}">${L.length ? 'Talep geldi' : 'Bekliyor'}</span></div>
    <div class="pn-form bz-grid"><label>Müşteri ya da seçki adı<input data-k="title" value="${esc(r.title)}" maxlength="120"></label><label>Fiyat ve stok geçerlilik tarihi<input type="date" data-k="valid" value="${esc(d.valid_until || '')}"></label><label class="bz-inl"><input type="checkbox" data-k="room" ${d.room ? 'checked' : ''}> Evimde Gör açık (renk ya da doku deneme)</label></div>
    <div class="pn-tbl-w"><table class="pn-tbl bz-lines"><thead><tr><th>Ürün</th><th>Kod</th><th>Fiyat</th><th>Renk (Evimde Gör)</th><th>Not</th><th>Foto</th><th></th></tr></thead><tbody>${(d.items || []).map((i, k) => `<tr><td><input data-i="${k}" data-f="name" value="${esc(i.name)}"></td><td><input data-i="${k}" data-f="code" value="${esc(i.code)}" style="width:90px"></td><td><input data-i="${k}" data-f="price" value="${val(i.price)}" inputmode="decimal" style="width:90px"></td><td><input type="color" data-i="${k}" data-f="hex" value="${esc(i.hex || '#d9cdb8')}"></td><td><input data-i="${k}" data-f="note" value="${esc(i.note || '')}"></td><td>${i.img ? `<img src="${i.img}" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:6px">` : ''}<input type="file" accept="image/*" data-pi="${k}" style="width:110px"></td><td><button class="btn sm" type="button" data-ri="${k}">Sil</button>${(d.removed || []).includes(i.code) ? ' <span class="pn-tag warn">Müşteri çıkardı</span>' : ''}</td></tr>`).join('')}</tbody></table></div>
    ${canAnswer() ? `<div class="pn-row"><button class="btn sm" type="button" data-ai>Ürün ekle</button><button class="btn sm pri" type="button" data-sv>Kaydet</button>${canWrite() ? '<button class="btn sm danger" type="button" data-dl>Sil</button>' : ''}</div>` : ''}
    ${L.length ? `<p class="pn-p">Talep: ${L.map((l) => `<b>${esc(l.data?.name || '')}</b> ${esc(l.data?.want || '')} ${l.data?.sample ? '· numune: ' + esc(l.data.sample) : ''} (${ago(l.created_at)})`).join('; ')} · <a href="#talepler">Taleplere git</a></p>` : ''}
    ${(d.items || []).length ? linkBox(pubUrl(r.token), 'Mağazada beğendiğiniz ürünler:') : ''}</section>`; }).join('') : empty('Henüz seçki yok.', 'Mağazadaki müşteri için 2-5 ürün seç, karekodu göster.'));
  const readC = (c, r) => { const d = clone(r.data); for (const i of c.querySelectorAll('[data-f]')) { const it = d.items[+i.dataset.i]; it[i.dataset.f] = i.dataset.f === 'price' ? numIn(i.value) : i.value.trim(); } d.valid_until = c.querySelector('[data-k=valid]').value || null; d.room = c.querySelector('[data-k=room]').checked; return { ...r, title: c.querySelector('[data-k=title]').value.trim() || 'Seçki', data: d }; };
  box.addEventListener('change', async (e) => { const i = e.target.closest('[data-pi]'); if (!i) return; const c = i.closest('[data-sk]'); const r = readC(c, rs.find((x) => x.id === c.dataset.sk)); try { r.data.items[+i.dataset.pi].img = await shrink(i.files[0], 500, 30000); if (await put(r)) vSecki(); } catch (x) { toast(x.message, true); } });
  box.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-sk]'); if (!c) return; const r = readC(c, rs.find((x) => x.id === c.dataset.sk)); const t = e.target;
    if (t.matches('[data-ai]')) { r.data.items.push({ name: '', code: 'U' + (r.data.items.length + 1), price: null, note: '' }); if (await put(r)) vSecki(); }
    if (t.dataset.ri != null) { r.data.items.splice(+t.dataset.ri, 1); if (await put(r)) vSecki(); }
    if (t.matches('[data-sv]')) { if (await put(r)) { toast('Kaydedildi'); vSecki(); } }
    if (t.matches('[data-dl]')) { if (await del(r.id)) vSecki(); }
  });
}

Object.assign(VIEWS, { site: vSite, talepler: vTalepler, referans: vReferans, secki: vSecki });
const v = location.hash.slice(1); if (S.user && ['site', 'talepler', 'referans', 'secki'].includes(v)) setTimeout(() => P.route(), 0);
}
}
