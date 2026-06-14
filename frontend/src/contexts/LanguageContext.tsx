import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import i18n, { type Lang, SUPPORTED_LANGS } from '../i18n';

interface LanguageCtx {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  setLang: (l: Lang) => void;
  toggle: () => void;
}

const Ctx = createContext<LanguageCtx | null>(null);

function normalize(l: string | null | undefined): Lang {
  if (l && (SUPPORTED_LANGS as readonly string[]).includes(l)) return l as Lang;
  return 'ar';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => normalize(i18n.language));

  const dir: 'rtl' | 'ltr' = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    i18n.changeLanguage(lang);
    try {
      localStorage.setItem('lang', lang);
    } catch {}
  }, [lang, dir]);

  const value = useMemo<LanguageCtx>(
    () => ({
      lang,
      dir,
      setLang: setLangState,
      toggle: () => setLangState((l) => (l === 'ar' ? 'en' : 'ar')),
    }),
    [lang, dir],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLanguage(): LanguageCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLanguage must be used within LanguageProvider');
  return v;
}
