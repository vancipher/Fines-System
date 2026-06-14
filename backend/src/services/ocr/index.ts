import { config } from '../../config';
import type { OcrEngine } from './types';
import { getTesseractEngine } from './tesseractEngine';
import { VIOLATIONS } from '../../data/violations';
import type { OcrDraft } from '../../types';
import path from 'path';

/**
 * Manual / no-OCR engine: returns an empty draft with all rows zeroed so the
 * operator can enter values by hand. Used when OCR_ENGINE=none or when the
 * operator prefers manual entry.
 */
class NoopEngine implements OcrEngine {
  readonly name = 'none';
  async extract(imagePath: string, hints?: { sectorId?: string }): Promise<OcrDraft> {
    return {
      imageId: path.basename(imagePath),
      sectorId: hints?.sectorId,
      entries: VIOLATIONS.map((v) => ({ index: v.index, count: 0, amount: 0 })),
      confidenceByIndex: {},
      rawText: '',
    };
  }
}

let activeEngine: OcrEngine | null = null;

/**
 * Returns the currently-configured OCR engine. Pluggable: swap the
 * implementation here to add future engines (cloud Vision, Paddle, etc.)
 * without touching the routes or the UI.
 */
export function getOcrEngine(): OcrEngine {
  if (activeEngine) return activeEngine;
  switch (config.ocrEngine) {
    case 'tesseract':
      activeEngine = getTesseractEngine();
      break;
    case 'none':
    default:
      activeEngine = new NoopEngine();
  }
  return activeEngine;
}
