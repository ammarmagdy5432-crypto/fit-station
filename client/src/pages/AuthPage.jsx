import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

const DEFAULT_GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '24465131634-qkrnl1bk5r4pb00dd83eb2vcbi7iibru.apps.googleusercontent.com';

export default function AuthPage() {
  const { lang, pick } = useI18n();
  const { loginWithToken, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [googleClientId, setGoogleClientId] = useState(DEFAULT_GOOGLE_CLIENT_ID);
  const [googleReady, setGoogleReady] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const googleBtnRef = useRef(null);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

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
    if (!googleClientId) return;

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
        navigate('/dashboard', { replace: true });
      } catch (err) {
        setError(
          err.message ||
            pick('تعذر تسجيل الدخول بحساب Google، حاول مرة أخرى.', 'Google sign-in failed, please try again.')
        );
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
  }, [googleClientId, lang, loginWithToken, navigate, pick]);

  return (
    <div className="min-h-screen pt-24 pb-20 bg-[#080B09] px-4 flex items-center justify-center relative overflow-hidden">
      {/* Subtle emerald ambient glow */}
      <div
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[360px] rounded-full blur-[150px] opacity-30"
        style={{
          background: 'radial-gradient(circle, rgba(18,148,66,0.55) 0%, rgba(8,11,9,0) 70%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-md w-full bg-white rounded-3xl border border-neutral-200 p-7 sm:p-9 shadow-2xl space-y-6 overflow-hidden">
        {loading && (
          <div className="absolute inset-0 z-20 bg-white/90 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-[#129442] animate-spin" />
            <div className="text-xs font-extrabold text-[#111814]">
              {pick('جاري تسجيل الدخول...', 'Signing you in...')}
            </div>
          </div>
        )}

        {/* Logo & Heading */}
        <div className="text-center space-y-2.5">
          <img
            src="/assets/logo.jpg"
            alt="Fit Station"
            className="w-18 h-18 rounded-2xl mx-auto object-cover shadow-md border border-neutral-100"
          />
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111814]">
            {pick('أهلاً بك في فيت ستيشن', 'Welcome to Fit Station')}
          </h1>
          <p className="text-xs sm:text-sm text-[#5A665F] leading-relaxed">
            {pick(
              'سجّل دخولك أو أنشئ حسابك بضغطة واحدة باستخدام حساب Google بدون الحاجة لكلمة مرور.',
              'Sign in or create your account in one tap using Google — no password needed.'
            )}
          </p>
        </div>

        {/* Google Sign-In Button */}
        <div className="py-2 space-y-3">
          <div className="flex flex-col items-center">
            <div ref={googleBtnRef} className="w-full flex justify-center min-h-[44px]" />
            {!googleReady && (
              <div className="inline-flex items-center gap-2 text-xs text-[#5A665F] mt-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#129442]" />
                <span>{pick('جاري تحميل زر Google...', 'Loading Google Sign-In...')}</span>
              </div>
            )}
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold text-center leading-relaxed">
              {error}
            </div>
          )}
        </div>

        {/* Account Benefits */}
        <div className="bg-[#F7F8F5] rounded-2xl p-4 space-y-2.5 border border-neutral-200/70">
          {[
            pick('متابعة أرصدة اشتراكك المرنة لمدة 30 يوم لحظة بلحظة', 'Track your flexible 30-day meal credits live'),
            pick('سجل كامل لطلباتك وحالة التوصيل والإشعارات الفورية', 'Full order history, delivery status & instant alerts'),
            pick('حفظ تلقائي لبياناتك لطلب أسرع في كل مرة', 'Auto-saved checkout details for faster ordering'),
          ].map((item, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-[#111814] font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#129442] shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#5A665F] pt-1">
          <ShieldCheck className="w-4 h-4 text-[#129442] shrink-0" />
          <span>
            {pick('تسجيل دخول آمن ومعتمد عبر Google', 'Secure sign-in powered by Google')}
          </span>
        </div>
      </div>
    </div>
  );
}
