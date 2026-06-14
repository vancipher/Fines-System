/**
 * Demo violation catalog for public release (10 common traffic violations).
 */
export const DEMO_VIOLATION_COUNT = 10;

export interface Violation {
  index: number;
  excelRow: number;
  nameAr: string;
  nameEn: string;
}

export const VIOLATIONS: Violation[] = [
  { index: 1, excelRow: 3, nameAr: 'عدم الالتزام بالإشارة الضوئية', nameEn: 'Running a red traffic light' },
  { index: 2, excelRow: 4, nameAr: 'تجاوز السرعة المحددة', nameEn: 'Exceeding the speed limit' },
  { index: 3, excelRow: 5, nameAr: 'السير عكس اتجاه المرور', nameEn: 'Driving against traffic flow' },
  { index: 4, excelRow: 6, nameAr: 'الوقوف في مكان ممنوع', nameEn: 'Parking in a prohibited area' },
  { index: 5, excelRow: 7, nameAr: 'عدم ربط حزام الأمان', nameEn: 'Failure to wear a seatbelt' },
  { index: 6, excelRow: 8, nameAr: 'استخدام الهاتف أثناء القيادة', nameEn: 'Using a phone while driving' },
  { index: 7, excelRow: 9, nameAr: 'قيادة بدون رخصة سوق سارية', nameEn: 'Driving without a valid license' },
  { index: 8, excelRow: 10, nameAr: 'الزجاج المظلل غير المصرح به', nameEn: 'Unauthorized window tint' },
  { index: 9, excelRow: 11, nameAr: 'عدم إعطاء أولوية عبور للمشاة', nameEn: 'Failure to yield to pedestrians' },
  { index: 10, excelRow: 12, nameAr: 'عدم الالتزام بالعلامات المرورية', nameEn: 'Disregarding traffic signs or markings' },
];
