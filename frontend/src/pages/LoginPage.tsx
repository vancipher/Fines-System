import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, LogIn, Moon, Sun, Languages } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { ApiError } from '../api/client';

export function LoginPage() {
  const { t } = useTranslation();
  const { user, login } = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();
  const { lang, toggle: toggleLang } = useLanguage();
  const nav = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!username || !password) return;
    setBusy(true);
    try {
      await login(username.trim(), password);
      nav('/', { replace: true });
    } catch (err) {
      const msg =
        err instanceof ApiError && err.status === 401
          ? t('auth.invalidCredentials')
          : t('common.error');
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-sky-50 via-white to-sky-100 dark:from-ink-950 dark:via-ink-900 dark:to-ink-950">
      {/* Ambient glow */}
      <div className="pointer-events-none absolute -top-40 -right-40 h-96 w-96 rounded-full bg-sky-300 opacity-30 blur-3xl dark:bg-sky-700/30" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-sky-200 opacity-40 blur-3xl dark:bg-sky-800/20" />

      <div className="absolute top-4 end-4 flex items-center gap-1">
        <button className="btn-ghost !px-2" onClick={toggleLang} title={t('nav.language')}>
          <Languages className="h-4 w-4" />
          <span className="text-xs font-bold">{lang === 'ar' ? 'EN' : 'ع'}</span>
        </button>
        <button className="btn-ghost !px-2" onClick={toggleTheme} title={t('nav.theme')}>
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <div className="mx-auto flex min-h-screen max-w-md items-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="card w-full p-8"
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 text-white shadow-md">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold">{t('app.title')}</h1>
              <p className="text-xs text-ink-500">{t('app.subtitle')}</p>
            </div>
          </div>

          <h2 className="text-base font-bold">{t('auth.loginTitle')}</h2>
          <p className="mb-5 mt-1 text-sm text-ink-500 dark:text-ink-400">
            {t('auth.loginSubtitle')}
          </p>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="label">{t('auth.username')}</label>
              <input
                className="input"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">{t('auth.password')}</label>
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button className="btn-primary w-full" type="submit" disabled={busy}>
              <LogIn className="h-4 w-4" />
              {busy ? t('common.loading') : t('auth.submit')}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
