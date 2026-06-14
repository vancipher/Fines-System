import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { OcrDraft, SectorSubmission } from '../types';

export interface ReviewDraftState {
  sectorId: string;
  date: string;
  imageId?: string;
  ocrDraft?: OcrDraft;
}

interface Ctx {
  draft: ReviewDraftState | null;
  setDraft: (d: ReviewDraftState | null) => void;
  clearDraft: () => void;
}

const DraftCtx = createContext<Ctx | null>(null);

export function ReviewDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<ReviewDraftState | null>(null);

  const value = useMemo<Ctx>(
    () => ({
      draft,
      setDraft,
      clearDraft: () => setDraft(null),
    }),
    [draft],
  );

  return <DraftCtx.Provider value={value}>{children}</DraftCtx.Provider>;
}

export function useReviewDraft(): Ctx {
  const v = useContext(DraftCtx);
  if (!v) throw new Error('useReviewDraft must be used within ReviewDraftProvider');
  return v;
}

export function draftToSubmission(
  draft: ReviewDraftState,
  overrides: Partial<SectorSubmission>,
): SectorSubmission {
  return {
    sectorId: overrides.sectorId ?? draft.sectorId,
    date: overrides.date ?? draft.date,
    entries:
      overrides.entries ??
      draft.ocrDraft?.entries ??
      Array.from({ length: 10 }, (_, i) => ({ index: i + 1, count: 0, amount: 0 })),
    impoundVehicles: overrides.impoundVehicles ?? draft.ocrDraft?.impoundVehicles ?? 0,
    impoundBikes: overrides.impoundBikes ?? draft.ocrDraft?.impoundBikes ?? 0,
    aux: overrides.aux ?? draft.ocrDraft?.aux,
    notes: overrides.notes,
    dayAr: overrides.dayAr,
  };
}
