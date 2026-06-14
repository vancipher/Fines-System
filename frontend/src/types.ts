export type Role = 'admin' | 'operator' | 'viewer';

export interface User {
  id: string;
  username: string;
  fullNameAr?: string;
  fullNameEn?: string;
  role: Role;
  createdAt: string;
}

export interface Sector {
  id: string;
  nameAr: string;
  nameEn: string;
}

export interface Violation {
  index: number;
  nameAr: string;
  nameEn: string;
}

export interface ViolationEntry {
  index: number;
  count: number;
  amount: number;
}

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

export interface OcrDraft {
  imageId: string;
  sectorId?: string;
  entries: ViolationEntry[];
  impoundVehicles?: number;
  impoundBikes?: number;
  aux?: AuxiliaryData;
  confidenceByIndex?: Record<number, number>;
  rawText?: string;
}

export interface SectorSubmission {
  sectorId: string;
  date: string;
  dayAr?: string;
  entries: ViolationEntry[];
  impoundVehicles?: number;
  impoundBikes?: number;
  aux?: AuxiliaryData;
  notes?: string;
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
