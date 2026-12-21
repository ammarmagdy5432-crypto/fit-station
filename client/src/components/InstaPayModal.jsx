import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Check, CheckCircle2, Copy, Upload, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { api, INSTAPAY_NAME, INSTAPAY_NUMBER } from '../lib/api';

export default function InstaPayModal({ plan, onClose }) {
  const { t, pick } = useI18n();
  const { isAuthenticated, token, user, refreshCustomer } = useAuth();

  const [phone, setPhone] = useState(user?.phone || '');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!plan) return null;

  const copyPhone = () => {
    navigator.clipboard?.writeText(INSTAPAY_NUMBER);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError(t('instapay.uploadLabel'));
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('planId', plan.id);
      fd.append('customerPhone', phone);
      fd.append('paymentReference', reference);
      fd.append('notes', notes);
      fd.append('screenshot', file);

      await api.submitInstaPay(token, fd);
      await refreshCustomer();
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl my-auto">
        <div className="p-6 bg-[#0A0E0C] text-white flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl font-extrabold">{t('instapay.title')}</h3>
            <p className="text-xs text-[#78C832] mt-0.5">
              {pick(plan.nameAr, plan.nameEn)} — {Number(plan.totalPrice).toLocaleString()} {t('brand.currency')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {!isAuthenticated ? (
            <div className="text-center py-6 space-y-4">
              <AlertCircle className="w-12 h-12 text-[#129442] mx-auto" />
              <p className="text-sm font-semibold text-[#111814]">{t('instapay.signInRequired')}</p>
              <Link
                to="/auth"
                onClick={onClose}
                className="inline-flex px-6 py-3 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] text-white font-bold text-sm"
              >
                {t('instapay.goToAuth')}
              </Link>
            </div>
          ) : submitted ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="w-14 h-14 text-[#129442] mx-auto" />
              <h4 className="font-display text-xl font-extrabold text-[#111814]">
                {t('instapay.successTitle')}
              </h4>
              <p className="text-sm text-[#5A665F] leading-relaxed">{t('instapay.successDesc')}</p>
              <Link
                to="/dashboard"
                onClick={onClose}
                className="inline-flex px-6 py-3 rounded-2xl bg-[#111814] hover:bg-[#129442] text-white font-bold text-sm"
              >
                {t('instapay.goToDashboard')}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Transfer Box */}
              <div className="p-4 rounded-2xl bg-[#F7F8F5] border border-neutral-200 space-y-3">
                <p className="text-xs font-semibold text-[#5A665F]">{t('instapay.step1')}</p>
                <div className="bg-white p-3.5 rounded-xl border border-neutral-200 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span dir="ltr" className="font-mono text-xl font-extrabold text-[#111814]">
                      {INSTAPAY_NUMBER}
                    </span>
                    <button
                      type="button"
                      onClick={copyPhone}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#129442]/10 text-[#129442] text-xs font-bold cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? t('instapay.copied') : t('instapay.copyNumber')}</span>
                    </button>
                  </div>
                  <div className="pt-2 border-t border-neutral-100 flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#5A665F] font-semibold">
                      {pick('اسم الحساب:', 'Account Name:')}
                    </span>
                    <span dir="ltr" className="font-mono font-extrabold text-[#111814] tracking-wide">
                      {INSTAPAY_NAME}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-[#5A665F]">{t('instapay.exactAmount')}:</span>
                  <span className="font-extrabold text-base text-[#129442]">
                    {Number(plan.totalPrice).toLocaleString()} {t('brand.currency')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#111814] mb-1">
                    {t('instapay.phoneLabel')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01xxxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#129442]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#111814] mb-1">
                    {t('instapay.refLabel')}
                  </label>
                  <input
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="IPN-..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#129442]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#111814] mb-1">
                  {t('instapay.uploadLabel')}
                </label>
                <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-2xl border-2 border-dashed border-neutral-300 hover:border-[#129442] bg-[#F7F8F5] cursor-pointer text-center">
                  <Upload className="w-5 h-5 text-[#129442]" />
                  <span className="text-xs font-bold text-[#111814]">
                    {file ? file.name : t('instapay.uploadHint')}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#111814] mb-1">
                  {t('instapay.notesLabel')}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#129442]"
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                {t('instapay.notice')}
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] disabled:opacity-50 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {submitting ? t('instapay.submitting') : t('instapay.submit')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
