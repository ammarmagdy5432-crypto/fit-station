import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAdminAuth } from '../context/AdminAuthContext';
import { api } from '../lib/api';

export default function AdminLoginPage() {
  const { t } = useI18n();
  const { loginAdmin } = useAdminAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.adminLogin({ email, password });
      loginAdmin(res.token, res.admin);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-20 bg-[#0A0E0C] px-4 flex items-center justify-center">
      <div className="max-w-md w-full bg-[#121915] border border-white/10 rounded-3xl p-8 text-white space-y-6 shadow-2xl">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#129442]/20 text-[#78C832] flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold">{t('admin.loginTitle')}</h1>
          <p className="text-xs text-neutral-400">Fit Station Separate Admin Console</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-300 mb-1">
              {t('auth.email')} / Username
            </label>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white text-sm focus:outline-none focus:border-[#78C832]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-300 mb-1">{t('auth.password')}</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white text-sm focus:outline-none focus:border-[#78C832]"
            />
          </div>
          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-[#129442] hover:bg-[#15a84b] text-white font-bold text-sm transition-colors cursor-pointer"
          >
            {t('auth.signInBtn')}
          </button>
        </form>
      </div>
    </div>
  );
}
