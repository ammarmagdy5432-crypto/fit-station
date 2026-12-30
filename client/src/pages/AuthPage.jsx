import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

function GoogleGIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v2.98h3.88c2.27-2.09 3.54-5.17 3.54-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.93l-3.88-2.98c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.08C3.26 21.29 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.64H1.29C.47 8.27 0 10.08 0 12s.47 3.73 1.29 5.36l3.99-3.08z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.71 1.29 6.64l3.99 3.08c.95-2.85 3.6-4.97 6.72-4.97z"
      />
    </svg>
  );
}

export default function AuthPage() {
  const { t, lang, pick } = useI18n();
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('signin'); // signin | signup | forgot | reset
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [emailExistsPrompt, setEmailExistsPrompt] = useState(false);
  const [loading, setLoading] = useState(false);

  // Optional Google Sign-In state (public OAuth Client ID loads instantly)
  const [googleClientId, setGoogleClientId] = useState(
    import.meta.env.VITE_GOOGLE_CLIENT_ID ||
      '24465131634-qkrnl1bk5r4pb00dd83eb2vcbi7iibru.apps.googleusercontent.com'
  );
  const [googleReady, setGoogleReady] = useState(false);
  const googleBtnRef = useRef(null);

  useEffect(() => {
    let active = true;
    api
      .googleConfig()
      .then((cfg) => {
        if (active && cfg?.enabled && cfg?.clientId) {
          setGoogleClientId(cfg.clientId);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!googleClientId || (mode !== 'signin' && mode !== 'signup')) return;

    const handleGoogleCredential = async (response) => {
      if (!response?.credential) return;
      setError('');
      setLoading(true);
      try {
        const res = await api.googleAuth({
          credential: response.credential,
          preferredLanguage: lang,
        });
        loginWithToken(res.token, res.user);
        navigate('/dashboard');
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleGoogleCredential,
        ux_mode: 'popup',
        use_fedcm_for_button: true,
        itp_support: true,
      });
      googleBtnRef.current.innerHTML = '';
      const btnWidth = Math.min(340, Math.max(240, googleBtnRef.current.offsetWidth || 300));
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: btnWidth,
        locale: lang === 'ar' ? 'ar' : 'en',
      });
      setGoogleReady(true);
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const existingScript = document.getElementById('google-gsi-script');
    if (existingScript) {
      existingScript.addEventListener('load', initGoogle);
      return () => existingScript.removeEventListener('load', initGoogle);
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.body.appendChild(script);
  }, [googleClientId, mode, lang, loginWithToken, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setEmailExistsPrompt(false);
    setLoading(true);
    try {
      if (mode === 'signin') {
        const res = await api.signin({ email, password });
        loginWithToken(res.token, res.user);
        navigate('/dashboard');
      } else if (mode === 'signup') {
        const res = await api.signup({ fullName, email, phone, password, preferredLanguage: lang });
        loginWithToken(res.token, res.user);
        navigate('/dashboard');
      } else if (mode === 'forgot') {
        const res = await api.forgotPassword({ email });
        setInfo(
          res.resetTokenPreview
            ? `${res.message} Token: ${res.resetTokenPreview}`
            : res.message
        );
        if (res.resetTokenPreview) {
          setResetToken(res.resetTokenPreview);
          setMode('reset');
        }
      } else if (mode === 'reset') {
        const res = await api.resetPassword({ token: resetToken, newPassword: password });
        setInfo(res.message);
        setMode('signin');
      }
    } catch (err) {
      const msg = String(err.message || '');
      if (err.errorCode === 'EMAIL_EXISTS' || /email is already registered/i.test(msg)) {
        setEmailExistsPrompt(true);
        setError(
          pick(
            'هذا البريد الإلكتروني مسجّل لدينا بالفعل؛ يمكنك تسجيل الدخول به مباشرة أو المتابعة بحساب Google.',
            'This email is already registered! You can sign in directly or continue with Google.'
          )
        );
      } else if (err.errorCode === 'PHONE_EXISTS' || /phone number is already registered/i.test(msg)) {
        setError(
          pick(
            'رقم الهاتف هذا مسجّل بالفعل في حساب آخر — يُرجى تسجيل الدخول أو استخدام رقم آخر.',
            'This phone number is already registered to another account.'
          )
        );
      } else if (/invalid email or password/i.test(msg)) {
        setError(
          pick(
            'البريد الإلكتروني أو كلمة المرور غير صحيحة — إذا كنت مسجّلاً بحساب Google، يُرجى الضغط على زر Google أعلاه.',
            'Invalid email or password. If you signed up with Google, use the Google button above.'
          )
        );
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-20 bg-[#F7F8F5] px-4 flex items-center justify-center">
      <div className="relative max-w-md w-full bg-white rounded-3xl border border-neutral-200 p-7 sm:p-8 shadow-sm space-y-6 overflow-hidden">
        {loading && (
          <div className="absolute inset-0 z-20 bg-white/85 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-[#129442] animate-spin" />
            <div className="text-xs font-extrabold text-[#111814]">
              {pick('جاري تسجيل الدخول...', 'Signing you in...')}
            </div>
          </div>
        )}
        <div className="text-center space-y-2">
          <img src="/assets/logo.jpg" alt="Fit Station" className="w-16 h-16 rounded-2xl mx-auto object-cover" />
          <h1 className="font-display text-2xl font-extrabold text-[#111814]">
            {mode === 'signin'
              ? t('auth.signInTitle')
              : mode === 'signup'
              ? t('auth.signUpTitle')
              : mode === 'forgot'
              ? t('auth.forgotTitle')
              : t('auth.resetTitle')}
          </h1>
        </div>

        {/* Optional Google / Gmail Sign-In */}
        {(mode === 'signin' || mode === 'signup') && (
          <div className="space-y-4">
            {googleClientId ? (
              <div className="flex flex-col items-center">
                <div ref={googleBtnRef} className="w-full flex justify-center min-h-[44px]" />
                {!googleReady && (
                  <div className="text-[11px] text-[#5A665F] mt-1">
                    {pick('جاري تحميل زر Google...', 'Loading Google Sign-In...')}
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setInfo(
                    pick(
                      'لتفعيل تسجيل الدخول بحساب Google (Gmail)، أضف GOOGLE_CLIENT_ID في ملف server/.env وأعد تشغيل السيرفر.',
                      'To activate Google (Gmail) Sign-In, add GOOGLE_CLIENT_ID in server/.env and restart the server.'
                    )
                  )
                }
                className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 rounded-2xl bg-white hover:bg-neutral-50 border border-neutral-300 text-[#111814] font-bold text-sm transition-colors cursor-pointer shadow-2xs"
              >
                <GoogleGIcon />
                <span>{pick('المتابعة باستخدام Google (Gmail)', 'Continue with Google (Gmail)')}</span>
              </button>
            )}

            <div className="relative flex items-center justify-center">
              <div className="border-t border-neutral-200 w-full" />
              <span className="bg-white px-3 text-xs font-bold text-[#5A665F] shrink-0">
                {pick('أو بالبريد الإلكتروني', 'or with email')}
              </span>
              <div className="border-t border-neutral-200 w-full" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-bold mb-1">{t('auth.fullName')}</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#129442]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t('auth.phone')}</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#129442]"
                />
              </div>
            </>
          )}

          {mode !== 'reset' && (
            <div>
              <label className="block text-xs font-bold mb-1">{t('auth.email')}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#129442]"
              />
            </div>
          )}

          {mode === 'reset' && (
            <div>
              <label className="block text-xs font-bold mb-1">{t('auth.resetToken')}</label>
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm font-mono focus:outline-none focus:border-[#129442]"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <label className="block text-xs font-bold mb-1">
                {mode === 'reset' ? t('auth.newPassword') : t('auth.password')}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#129442]"
              />
            </div>
          )}

          {info && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs leading-relaxed">
              {info}
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold space-y-2 leading-relaxed">
              <div>{error}</div>
              {emailExistsPrompt && (
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setEmailExistsPrompt(false);
                    setMode('signin');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#129442] hover:bg-[#0e7a36] text-white text-[11px] font-extrabold cursor-pointer"
                >
                  {pick('تسجيل الدخول بهذا البريد الإلكتروني الآن ←', 'Sign in with this email →')}
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] text-white font-bold text-sm transition-colors cursor-pointer"
          >
            {mode === 'signin'
              ? t('auth.signInBtn')
              : mode === 'signup'
              ? t('auth.signUpBtn')
              : mode === 'forgot'
              ? t('auth.forgotTitle')
              : t('auth.resetTitle')}
          </button>
        </form>

        <div className="flex flex-col items-center gap-2 text-xs text-[#5A665F] pt-2 border-t border-neutral-100">
          {mode === 'signin' && (
            <>
              <button onClick={() => setMode('forgot')} className="hover:text-[#129442] cursor-pointer">
                {t('auth.forgotLink')}
              </button>
              <button onClick={() => setMode('signup')} className="font-bold text-[#129442] cursor-pointer">
                {t('auth.switchToSignUp')}
              </button>
            </>
          )}
          {mode !== 'signin' && (
            <button onClick={() => setMode('signin')} className="font-bold text-[#129442] cursor-pointer">
              {t('auth.switchToSignIn')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
