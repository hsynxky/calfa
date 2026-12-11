// Gerçek giriş ve kayıt (Supabase Auth). Bağlantı bilgisi yoksa sayfadaki demo davranışı aynen kalır.
(function () {
  const cfg = window.CALFA_CFG;
  if (!cfg || !window.supabase) return;
  const sb = window.supabase.createClient(cfg.url, cfg.key);
  window.calfaSb = sb;

  const say = (form, text, ok) => {
    let p = form.querySelector('.live-msg');
    if (!p) { p = document.createElement('p'); p.className = 'live-msg'; p.setAttribute('role', 'status'); form.appendChild(p); }
    p.textContent = text;
    p.style.cssText = 'margin:12px 0 0;padding:10px 12px;border-radius:10px;font-size:14px;' +
      (ok ? 'background:#e7f5ec;color:#14532d' : 'background:#fdecec;color:#9b1c1c');
  };
  const busy = (form, on) => { const b = form.querySelector('button[type=submit]'); if (b) { b.disabled = on; b.classList.toggle('busy', on); } };
  const err = (m) => {
    m = String(m || '');
    if (/invalid login/i.test(m)) return 'E-posta ya da şifre hatalı.';
    if (/email not confirmed/i.test(m)) return 'E-postanı henüz onaylamadın. Gelen kutundaki bağlantıya tıkla.';
    if (/already registered/i.test(m)) return 'Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.';
    if (/password/i.test(m)) return 'Şifre en az 8 karakter olmalı.';
    if (/rate limit/i.test(m)) return 'Çok fazla deneme yapıldı, biraz bekleyip tekrar dene.';
    return 'Bir sorun oldu: ' + m;
  };
  const go = () => location.assign('panel.html');

  // Zaten girişliyse kayıt/giriş sayfasından panele geç.
  sb.auth.getSession().then(({ data }) => { if (data.session && /giris|kaydol/.test(location.pathname)) go(); });

  document.addEventListener('submit', async (e) => {
    const f = e.target;
    if (f.id !== 'login' && f.id !== 'signup') return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (f.checkValidity && !f.checkValidity()) { f.reportValidity(); return; }
    const email = f.eposta.value.trim(), password = f.sifre.value;
    busy(f, true);
    try {
      if (f.id === 'login') {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        go();
      } else {
        if (f.kvkk && !f.kvkk.checked) { say(f, 'Devam etmek için KVKK aydınlatma metnini onayla.'); return; }
        const meta = { ad: f.ad?.value.trim(), soyad: f.soyad?.value.trim(), magaza: f.magaza?.value.trim(), pazaryeri: f.pazaryeri?.value, tel: f.tel?.value.trim() };
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: new URL('panel.html', location.href).href } });
        if (error) throw error;
        if (data.session) go();
        else say(f, 'Hesabın oluşturuldu. ' + email + ' adresine bir onay bağlantısı gönderdik. Bağlantıya tıklayınca panele geçeceksin.', true);
      }
    } catch (x) { say(f, err(x.message)); }
    finally { busy(f, false); }
  }, true);

  // "Google ile giriş" düğmesi şimdilik kapalı: gerçek modda e-posta ile giriş kullanılır.
  const g = document.getElementById('g-login');
  if (g) g.hidden = true;
})();
