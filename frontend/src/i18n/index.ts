import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import ar from './ar.json';
import en from './en.json';

export const SUPPORTED_LANGS = ['ar', 'en'] as const;
export type Lang = (typeof SUPPORTED_LANGS)[number];

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      ar: { translation: ar },
      en: { translation: en },
    },
    fallbackLng: 'ar',
    supportedLngs: SUPPORTED_LANGS as readonly string[],
    detection: {
      // Firefox privacy modes can block localStorage during app bootstrap.
      // We persist language ourselves in LanguageContext, so detector should stay storage-free.
      order: ['htmlTag', 'navigator'],
      caches: [],
    },
    interpolation: { escapeValue: false },
  });

export default i18n;
