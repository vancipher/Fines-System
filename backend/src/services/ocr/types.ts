import type { OcrDraft } from '../../types';

export interface OcrEngine {
  readonly name: string;
  /**
   * Extract a draft submission from an image. Implementations should be
   * best-effort: missing fields are fine; the UI will present this as a
   * draft that the operator reviews before saving.
   */
  extract(imagePath: string, hints?: { sectorId?: string }): Promise<OcrDraft>;
}
