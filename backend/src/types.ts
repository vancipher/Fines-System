export type Role = 'admin' | 'operator' | 'viewer';

export interface User {
  id: string;
  username: string;
  fullNameAr?: string;
  fullNameEn?: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
}

export interface SafeUser {
  id: string;
  username: string;
  fullNameAr?: string;
  fullNameEn?: string;
  role: Role;
  createdAt: string;
}

/** A single row in the review/submission for one sector on one day. */
export interface ViolationEntry {
  /** Violation visible index 1..10 (demo catalog) */
  index: number;
  /** Count from the paper (عدد / الغرامات). 0 or empty = no violation. */
  count: number;
  /** Total amount in IQD (مجموع مبلغ الغرامة). Operator takes it from the paper. */
  amount: number;
}

/** Auxiliary tables captured from the same paper form but not on Sheet 1. */
export interface AuxiliaryData {
  intersections?: {
    total?: number;
    withoutSignals?: number;
    healthySignals?: number;
    brokenSignals?: number;
    totalSignals?: number;
  };
  accidents?: {
    hitRun?: number;
    trafficAccident?: number;
    civilianDeath?: number;
    militaryDeath?: number;
    civilianInjury?: number;
    militaryInjury?: number;
  };
  impoundsExtra?: {
    vehicleDestruction?: number;
    bikeDestruction?: number;
    assaultOnOfficer?: number;
    vehicleOverturn?: number;
  };
}

export interface SectorSubmission {
  sectorId: string;
  /** ISO date YYYY-MM-DD for the day of the report. */
  date: string;
  /** Day-of-week Arabic name as printed on the form (optional). */
  dayAr?: string;
  entries: ViolationEntry[];
  /** حجز مركبات (single total for the sector). */
  impoundVehicles?: number;
  /** حجز دراجات (single total for the sector). */
  impoundBikes?: number;
  aux?: AuxiliaryData;
  /** Free-text notes. */
  notes?: string;
}

export interface OcrDraft {
  imageId: string;
  sectorId?: string;
  /** Detected date, if any. */
  date?: string;
  entries: ViolationEntry[];
  impoundVehicles?: number;
  impoundBikes?: number;
  aux?: AuxiliaryData;
  /** OCR confidence per entry (0..1); UI uses it to highlight low-confidence. */
  confidenceByIndex?: Record<number, number>;
  /** Raw OCR text — useful for debugging. */
  rawText?: string;
}

export interface DashboardSummary {
  totalCount: number;
  totalAmount: number;
  perSector: Array<{
    sectorId: string;
    nameAr: string;
    nameEn: string;
    count: number;
    amount: number;
  }>;
  perViolationTop: Array<{
    index: number;
    nameAr: string;
    nameEn: string;
    count: number;
    amount: number;
  }>;
  impoundVehicles: number;
  impoundBikes: number;
}
