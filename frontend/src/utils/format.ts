/**
 * Locale-aware integer formatting. Arabic uses Arabic-Indic digits with
 * Arabic group separators; English uses Western digits with commas.
 */
export function formatInt(n: number, lang: 'ar' | 'en'): string {
  if (!Number.isFinite(n)) return '0';
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(n));
}

export function formatAmount(n: number, lang: 'ar' | 'en'): string {
  return formatInt(n, lang);
}
