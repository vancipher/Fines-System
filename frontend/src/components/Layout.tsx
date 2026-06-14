import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Upload,
  Users,
  BookOpenText,
  LogOut,
  Moon,
  Sun,
  Languages,
  Shield,
  Download,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { downloadAuthed } from '../api/client';
import toast from 'react-hot-toast';

export function Layout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();
  const { lang, toggle: toggleLang } = useLanguage();
  const nav = useNavigate();

  const displayName =
    lang === 'ar'
      ? user?.fullNameAr || user?.username
      : user?.fullNameEn || user?.fullNameAr || user?.username;

  const downloadMaster = async () => {
    try {
      await downloadAuthed('/api/master.xlsx', `demo-traffic-fines.xlsx`);
    } catch {
      toast.error(t('common.error'));
    }
  };

  const items = [
    { to: '/', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/upload', label: t('nav.upload'), icon: Upload },
    { to: '/help', label: t('nav.help'), icon: BookOpenText },
  ];
  if (user?.role === 'admin') {
    items.push({ to: '/admin', label: t('nav.admin'), icon: Users });
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-ink-200 bg-white/80 backdrop-blur-md dark:border-ink-800 dark:bg-ink-950/80">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-sky-700 text-white shadow-md">
              <Shield className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-extrabold text-ink-900 dark:text-ink-100">
                {t('app.title')}
              </div>
              <div className="text-[11px] text-ink-500 dark:text-ink-400">{t('app.subtitle')}</div>
            </div>
          </motion.div>

          <nav className="mx-auto hidden items-center gap-1 md:flex">
            {items.map((it) => (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.to === '/'}
                className={({ isActive }) =>
                  clsx(
                    'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition',
                    isActive
                      ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200'
                      : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800',
                  )
                }
              >
                <it.icon className="h-4 w-4" />
                {it.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <button
              className="btn-ghost !px-2"
              title={t('nav.downloadExcel')}
              onClick={downloadMaster}
            >
              <Download className="h-4 w-4" />
            </button>
            <button
              className="btn-ghost !px-2"
              title={t('nav.language')}
              onClick={toggleLang}
            >
              <Languages className="h-4 w-4" />
              <span className="text-xs font-bold">{lang === 'ar' ? 'EN' : 'ع'}</span>
            </button>
            <button
              className="btn-ghost !px-2"
              title={t('nav.theme')}
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className="mx-2 hidden h-6 w-px bg-ink-200 dark:bg-ink-700 md:block" />
            <div className="hidden flex-col items-end leading-tight md:flex">
              <span className="text-xs font-bold">{displayName}</span>
              <span className="text-[10px] text-ink-500">
                {t(`auth.roles.${user?.role ?? 'viewer'}`)}
              </span>
            </div>
            <button
              className="btn-ghost !px-2"
              title={t('nav.logout')}
              onClick={() => {
                logout();
                nav('/login');
              }}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="border-t border-ink-200 bg-white md:hidden dark:border-ink-800 dark:bg-ink-950">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 py-2">
            {items.map((it) => (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.to === '/'}
                className={({ isActive }) =>
                  clsx(
                    'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold',
                    isActive
                      ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200'
                      : 'text-ink-600 dark:text-ink-300',
                  )
                }
              >
                <it.icon className="h-3.5 w-3.5" />
                {it.label}
              </NavLink>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>

      <footer className="border-t border-ink-200 bg-white py-4 text-center text-xs text-ink-500 dark:border-ink-800 dark:bg-ink-950">
        © {new Date().getFullYear()} {t('app.brand')}
      </footer>
    </div>
  );
}
