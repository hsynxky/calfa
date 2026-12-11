// Gerçek kayıt ve giriş: cep telefonuna 6 haneli kod (Supabase Auth, SMS).
// E-posta, mağaza bağlanırken panelde ayrıca doğrulanır. Bağlantı bilgisi yoksa sayfadaki demo davranışı kalır.
(function () {
  const cfg = window.CALFA_CFG;
  if (!cfg || !window.supabase) return;
  const sb = window.supabase.createClient(cfg.url, cfg.key);
  window.calfaSb = sb;
  const go = () => location.assign('panel.html');
  sb.auth.getSession().then(({ data }) => { if (data.session) go(); });

  // 05xx xxx xx xx -> +905xxxxxxxxx
  const phone = (v) => {
    let d = String(v || '').replace(/\D/g, '');
    if (d.startsWith('90')) d = d.slice(2);
    if (d.startsWith('0')) d = d.slice(1);
    return /^5\d{9}$/.test(d) ? '+90' + d : null;
  };
  const pretty = (p) => p.replace(/^\+90(\d{3})(\d{3})(\d{2})(\d{2})$/, '0$1 $2 $3 $4');
  const err = (m) => {
    m = String(m || '');
    if (/expired|invalid.*(otp|token)|token.*(expired|invalid)/i.test(m)) return 'Kod hatalı ya da süresi dolmuş. Yeni kod iste.';
    if (/rate|too many|security purposes/i.test(m)) return 'Çok sık deneme yapıldı. Biraz bekleyip tekrar dene.';
    if (/signups not allowed|user not found/i.test(m)) return 'Bu numarayla kayıtlı hesap yok. Önce kaydol.';
    if (/sms|provider|phone.*(disabled|not enabled)/i.test(m)) return 'SMS şu an gönderilemiyor. Biraz sonra tekrar dene.';
    if (/invalid login/i.test(m)) return 'E-posta ya da şifre hatalı.';
    return 'Bir sorun oldu: ' + m;
  };
  const help = (f, id, t) => { const h = f.querySelector('#' + id); if (h) h.textContent = t; };

  function wire(f, mode) {
    const p = mode === 'signup' ? 'su' : 'lg';
    const step1 = f.querySelector('[data-step1]'), otp = f.querySelector('#' + p + '-otp');
    const msg = f.querySelector('#' + p + '-otp-msg'), kod = otp.querySelector('[name=kod]');
    const vbtn = otp.querySelector('[data-verify]'), rbtn = otp.querySelector('[data-resend]');
    const telHelp = mode === 'signup' ? 'h-tel' : 'h-ltel', kodHelp = 'h-' + p + '-kod';
    let num = null, timer = 0;

    const countdown = () => {
      let n = 60; rbtn.disabled = true; clearInterval(timer);
      rbtn.textContent = 'Kodu tekrar gönder (' + n + ')';
      timer = setInterval(() => { n--; rbtn.textContent = n > 0 ? 'Kodu tekrar gönder (' + n + ')' : 'Kodu tekrar gönder'; if (n <= 0) { clearInterval(timer); rbtn.disabled = false; } }, 1000);
    };
    const send = async () => {
      const opts = mode === 'signup'
        ? { shouldCreateUser: true, data: { ad: f.ad.value.trim(), soyad: f.soyad.value.trim(), kvkk_onay: new Date().toISOString() } }
        : { shouldCreateUser: false };
      const { error } = await sb.auth.signInWithOtp({ phone: num, options: opts });
      if (error) throw error;
      msg.textContent = pretty(num) + ' numarasına 6 haneli kod gönderdik.';
      step1.hidden = true; otp.hidden = false; kod.value = ''; kod.focus(); countdown();
    };

    f.addEventListener('submit', async (e) => {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!otp.hidden) return verify();
      num = phone(f.tel.value);
      if (!num) return help(f, telHelp, 'Numarayı 05xx xxx xx xx biçiminde yaz.');
      if (mode === 'signup') {
        if (!f.ad.value.trim()) return help(f, 'h-ad', 'Adını yaz.');
        if (!f.soyad.value.trim()) return help(f, 'h-soyad', 'Soyadını yaz.');
        if (!f.kvkk.checked) return help(f, 'h-kv', 'Devam etmek için onayla.');
      }
      const b = step1.querySelector('[type=submit]'); b.disabled = true;
      try { await send(); } catch (x) { help(f, telHelp, err(x.message)); } finally { b.disabled = false; }
    }, true);

    const verify = async () => {
      const t = kod.value.replace(/\D/g, '');
      if (t.length !== 6) return help(f, kodHelp, '6 haneli kodu yaz.');
      vbtn.disabled = true;
      const { error } = await sb.auth.verifyOtp({ phone: num, token: t, type: 'sms' });
      vbtn.disabled = false;
      if (error) return help(f, kodHelp, err(error.message));
      go();
    };
    vbtn.addEventListener('click', verify);
    kod.addEventListener('input', () => { kod.value = kod.value.replace(/\D/g, '').slice(0, 6); help(f, kodHelp, ''); if (kod.value.length === 6) verify(); });
    rbtn.addEventListener('click', async () => { try { await send(); help(f, kodHelp, 'Yeni kod gönderildi.'); } catch (x) { help(f, kodHelp, err(x.message)); } });
    otp.querySelector('[data-change]').addEventListener('click', () => { otp.hidden = true; step1.hidden = false; clearInterval(timer); f.tel.focus(); });
  }

  const su = document.getElementById('signup'), lg = document.getElementById('login');
  if (su) wire(su, 'signup');
  if (lg) {
    wire(lg, 'login');
    // Daha önce e-postayla açılmış hesaplar için.
    const mb = document.getElementById('mail-login');
    if (mb) mb.addEventListener('click', async () => {
      const email = lg.eposta.value.trim(), password = lg.sifre.value;
      if (!email || !password) return help(lg, 'h-lsf', 'E-posta ve şifreyi yaz.');
      mb.disabled = true;
      const { error } = await sb.auth.signInWithPassword({ email, password });
      mb.disabled = false;
      if (error) return help(lg, 'h-lsf', err(error.message));
      go();
    });
  }
})();
