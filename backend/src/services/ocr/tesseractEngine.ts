import { createWorker, type Worker } from 'tesseract.js';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import type { OcrEngine } from './types';
import type { OcrDraft, ViolationEntry } from '../../types';
import { VIOLATIONS } from '../../data/violations';
import { parseArabicInt, normalizeDigits, ARABIC_DIGIT_CHARS } from './arabicNumbers';
import { config } from '../../config';

/**
 * Tesseract-based OCR engine. Given the reality that most of the critical
 * fields on the paper form are HANDWRITTEN Arabic-Indic numerals, Tesseract
 * will be imperfect — the UI enforces human review of every extracted value.
 *
 * Strategy:
 *   1. Preprocess the image (grayscale, contrast, deskew-ish) with Sharp.
 *   2. Run a single Arabic-language pass over the entire page to obtain
 *      word-level bounding boxes and text.
 *   3. Match the right-hand (Arabic-script) side of each line against the
 *      known list of demo violations using a fuzzy similarity score.
 *   4. For each matched violation row, extract the numeric values that lie
 *      to the LEFT of the violation text (since the form is RTL the numeric
 *      columns are on the left of the row).
 *   5. Pack into an OcrDraft with per-row confidence.
 */
export class TesseractEngine implements OcrEngine {
  readonly name = 'tesseract';
  private worker: Worker | null = null;
  private initializing: Promise<Worker> | null = null;

  private async getWorker(): Promise<Worker> {
    if (this.worker) return this.worker;
    if (this.initializing) return this.initializing;
    this.initializing = (async () => {
      const w = await createWorker('ara', 1, { logger: () => {} });
      await w.setParameters({
        tessedit_char_whitelist: ARABIC_DIGIT_CHARS + ' ابتثجحخدذرزسشصضطظعغفقكلمنهويءأإآؤئىةـ()/.،',
      });
      this.worker = w;
      return w;
    })();
    return this.initializing;
  }

  async dispose(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
    }
  }

  async extract(imagePath: string, hints?: { sectorId?: string }): Promise<OcrDraft> {
    const prepared = await preprocess(imagePath);
    const worker = await this.getWorker();
    const { data } = await worker.recognize(prepared);

    const imageId = path.basename(imagePath);
    const confidenceByIndex: Record<number, number> = {};
    const entries: ViolationEntry[] = VIOLATIONS.map((v) => ({ index: v.index, count: 0, amount: 0 }));

    const lines = extractLines(data.text);
    for (const line of lines) {
      const match = bestViolationMatch(line.text);
      if (!match) continue;
      const nums = extractNumbersFromLine(line.text);
      if (nums.length === 0) continue;
      const entry = entries.find((e) => e.index === match.violation.index)!;
      // Two-number line = [count, amount]; single number = count only.
      if (nums.length >= 2) {
        entry.count = nums[0];
        entry.amount = nums[nums.length - 1];
      } else {
        entry.count = nums[0];
      }
      confidenceByIndex[match.violation.index] = match.score;
    }

    return {
      imageId,
      sectorId: hints?.sectorId,
      entries,
      confidenceByIndex,
      rawText: data.text,
    };
  }
}

async function preprocess(inputPath: string): Promise<Buffer> {
  const img = sharp(inputPath).rotate();
  const meta = await img.metadata();
  const targetWidth = Math.min(2400, Math.max(1600, meta.width ?? 1800));
  return img
    .resize({ width: targetWidth, withoutEnlargement: false })
    .grayscale()
    .normalize()
    .sharpen()
    .toBuffer();
}

interface RawLine {
  text: string;
}

function extractLines(fullText: string): RawLine[] {
  return fullText
    .split(/\r?\n/)
    .map((t) => t.trim())
    .filter((t) => t.length > 2)
    .map((text) => ({ text }));
}

/**
 * Extract all integers present in a line, in left-to-right order of the raw
 * string. The form is RTL but the raw Tesseract output string ordering for
 * each line is typically logical/reading order for Arabic, so this is
 * sufficient for our downstream pick-first / pick-last logic.
 */
function extractNumbersFromLine(line: string): number[] {
  const normalized = normalizeDigits(line).replace(/[,،٬]/g, '');
  const out: number[] = [];
  for (const m of normalized.matchAll(/\d+/g)) {
    const n = Number(m[0]);
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

/** Normalize an Arabic string for fuzzy matching (remove diacritics, unify letters). */
function normalizeArabic(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670]/g, '') // tashkeel
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ـ/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Character-trigram Jaccard similarity over normalized Arabic, good enough
 * for matching noisy OCR text to one of the demo violation names.
 */
function trigramSimilarity(a: string, b: string): number {
  const na = normalizeArabic(a);
  const nb = normalizeArabic(b);
  if (!na || !nb) return 0;
  const tri = (s: string): Set<string> => {
    const out = new Set<string>();
    const padded = `  ${s}  `;
    for (let i = 0; i < padded.length - 2; i++) out.add(padded.slice(i, i + 3));
    return out;
  };
  const A = tri(na);
  const B = tri(nb);
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  const union = A.size + B.size - inter;
  return union === 0 ? 0 : inter / union;
}

function bestViolationMatch(line: string) {
  let best: { violation: (typeof VIOLATIONS)[number]; score: number } | null = null;
  for (const v of VIOLATIONS) {
    const score = trigramSimilarity(line, v.nameAr);
    if (score >= 0.35 && (!best || score > best.score)) {
      best = { violation: v, score };
    }
  }
  return best;
}

let singleton: TesseractEngine | null = null;
export function getTesseractEngine(): TesseractEngine {
  if (!singleton) singleton = new TesseractEngine();
  return singleton;
}

export function isTesseractAvailable(): boolean {
  return config.ocrEngine === 'tesseract';
}

export function noiseGuard(imagePath: string): boolean {
  return fs.existsSync(imagePath);
}
