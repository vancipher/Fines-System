/**
 * Demo patrol zones — Mosul/Nineveh themed names, not official directorate sectors.
 */
export const DEMO_SECTOR_COUNT = 5;

export interface Sector {
  id: string;
  nameAr: string;
  nameEn: string;
  countCol: string;
  amountCol: string;
}

export const SECTORS: Sector[] = [
  { id: 'rusafa', nameAr: 'الرصافة الجديدة', nameEn: 'New Rusafa', countCol: 'C', amountCol: 'D' },
  { id: 'khansa', nameAr: 'حي الخنساء', nameEn: 'Al-Khansa', countCol: 'E', amountCol: 'F' },
  { id: 'tanak', nameAr: 'منطقة التانك', nameEn: 'Tank district', countCol: 'G', amountCol: 'H' },
  { id: 'somar', nameAr: 'ضاحية الصومر', nameEn: 'Somar suburb', countCol: 'I', amountCol: 'J' },
  { id: 'hadba', nameAr: 'تلة الحدباء', nameEn: 'Al-Hadba hill', countCol: 'K', amountCol: 'L' },
];

export const IMPOUND_COLUMNS = {
  vehicles: { col: 'O', labelAr: 'حجز مركبات', labelEn: 'Vehicle impound' },
  bikes: { col: 'P', labelAr: 'حجز دراجات', labelEn: 'Motorcycle impound' },
} as const;

export const ROW_TOTALS = {
  countCol: 'M',
  amountCol: 'N',
} as const;

export const MAIN_SHEET_TOTAL_ROW = 13;

export function sectorById(id: string): Sector | undefined {
  return SECTORS.find((s) => s.id === id);
}
