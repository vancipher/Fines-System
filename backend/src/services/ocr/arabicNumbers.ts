/** Arabic-Indic digits → ASCII digits. Eastern Arabic (Persian) also mapped. */
const DIGIT_MAP: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
};

export function normalizeDigits(input: string): string {
  let out = '';
  for (const ch of input) out += DIGIT_MAP[ch] ?? ch;
  return out;
}

/**
 * Extract the first integer (0–9999999) from a string that may contain
 * Arabic-Indic or Western digits, optional thousand separators, and noise.
 * Returns null if no usable number is found.
 */
export function parseArabicInt(input: string | null | undefined): number | null {
  if (!input) return null;
  const s = normalizeDigits(String(input)).replace(/[,،٬]/g, '').replace(/[^\d]/g, ' ').trim();
  if (!s) return null;
  const m = s.match(/\d+/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

/**
 * Arabic digit-only whitelist, useful when running Tesseract in a
 * digits-only mode over a cropped numeric cell.
 */
export const ARABIC_DIGIT_CHARS = '٠١٢٣٤٥٦٧٨٩0123456789';
