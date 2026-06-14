/**
 * Generates Assets/demo-traffic-registry.xlsx — empty demo workbook (no official data).
 * Run: node scripts/generate-demo-template.mjs
 */
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import { mkdirSync } from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(__dirname, '../backend/package.json'));
const ExcelJS = require('exceljs');
const root = path.join(__dirname, '..');
const outPath = path.join(root, 'Assets', 'demo-traffic-registry.xlsx');

const MAIN = 'سجل المخالفات التجريبي';
const violations = [
  [1, 'عدم الالتزام بالإشارة الضوئية'],
  [2, 'تجاوز السرعة المحددة'],
  [3, 'السير عكس اتجاه المرور'],
  [4, 'الوقوف في مكان ممنوع'],
  [5, 'عدم ربط حزام الأمان'],
  [6, 'استخدام الهاتف أثناء القيادة'],
  [7, 'قيادة بدون رخصة سوق سارية'],
  [8, 'الزجاج المظلل غير المصرح به'],
  [9, 'عدم إعطاء أولوية عبور للمشاة'],
  [10, 'عدم الالتزام بالعلامات المرورية'],
];

const sectors = [
  ['C', 'D', 'الرصافة', 'الرصافة مبالغ'],
  ['E', 'F', 'الخنساء', 'الخنساء مبالغ'],
  ['G', 'H', 'التانك', 'التانك مبالغ'],
  ['I', 'J', 'الصومر', 'الصومر مبالغ'],
  ['K', 'L', 'الحدباء', 'الحدباء مبالغ'],
];

const wb = new ExcelJS.Workbook();
const ws = wb.addWorksheet(MAIN, { views: [{ rightToLeft: true, activeCell: 'C3' }] });

ws.getCell('A1').value = 'ت';
ws.getCell('B1').value = 'نوع المخالفة';
for (const [cCount, cAmt, hCount, hAmt] of sectors) {
  ws.getCell(`${cCount}1`).value = hCount;
  ws.getCell(`${cAmt}1`).value = hAmt;
}
ws.getCell('M1').value = 'العدد/ الغرامات';
ws.getCell('N1').value = 'مبلغ الغرامات';
ws.getCell('O1').value = 'حجز مركبات';
ws.getCell('P1').value = 'حجز دراجات';

violations.forEach(([idx, name], i) => {
  const row = 3 + i;
  ws.getCell(`A${row}`).value = idx;
  ws.getCell(`B${row}`).value = name;
});

ws.getCell('B13').value = 'مجموع المخالفات المرورية';

mkdirSync(path.dirname(outPath), { recursive: true });
await wb.xlsx.writeFile(outPath);
console.log('Wrote', outPath);
