import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';
import { config } from '../../config';
import { SECTORS, sectorById, IMPOUND_COLUMNS } from '../../data/sectors';
import { VIOLATIONS } from '../../data/violations';
import type { SectorSubmission, DashboardSummary, AuxiliaryData } from '../../types';

const MAIN_SHEET_NAME = 'سجل المخالفات التجريبي';
const AUX_SHEET_NAME = 'بيانات تجريبية';

let masterMutex: Promise<unknown> = Promise.resolve();

/**
 * Serializes all writes to master.xlsx so concurrent requests don't corrupt the file.
 */
function withMasterLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = masterMutex.then(fn, fn);
  masterMutex = next.catch(() => undefined);
  return next;
}

/** Copy the pristine template to master.xlsx on first run. */
export async function ensureMasterExists(): Promise<void> {
  if (fs.existsSync(config.masterXlsx)) return;
  if (!fs.existsSync(config.templateXlsx)) {
    throw new Error(
      `Template workbook not found at: ${config.templateXlsx}. ` +
        `Place the official template there or set TEMPLATE_XLSX in .env.`,
    );
  }
  fs.mkdirSync(path.dirname(config.masterXlsx), { recursive: true });
  fs.copyFileSync(config.templateXlsx, config.masterXlsx);
}

/** Replace the master with a fresh copy of the template (admin-only). */
export async function resetMaster(): Promise<void> {
  return withMasterLock(async () => {
    if (!fs.existsSync(config.templateXlsx)) {
      throw new Error(`Template workbook not found at: ${config.templateXlsx}`);
    }
    fs.copyFileSync(config.templateXlsx, config.masterXlsx);
  });
}

async function loadMaster(): Promise<ExcelJS.Workbook> {
  await ensureMasterExists();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(config.masterXlsx);
  return wb;
}

function getMainSheet(wb: ExcelJS.Workbook): ExcelJS.Worksheet {
  const ws = wb.getWorksheet(MAIN_SHEET_NAME);
  if (!ws) {
    throw new Error(
      `Main sheet "${MAIN_SHEET_NAME}" not found in workbook. ` +
        `The template appears to have been modified — please restore it.`,
    );
  }
  return ws;
}

/**
 * OVERWRITE semantics: write the submitted sector's counts & amounts into
 * the corresponding column pair, clearing any previously-written values for
 * that sector first. Preserves existing formulas (Y, AB, row 62, Sheet 2).
 */
export async function writeSectorSubmission(sub: SectorSubmission): Promise<void> {
  const sector = sectorById(sub.sectorId);
  if (!sector) throw new Error(`Unknown sector: ${sub.sectorId}`);

  return withMasterLock(async () => {
    const wb = await loadMaster();
    const ws = getMainSheet(wb);

    for (const v of VIOLATIONS) {
      const countCell = ws.getCell(`${sector.countCol}${v.excelRow}`);
      const amountCell = ws.getCell(`${sector.amountCol}${v.excelRow}`);
      countCell.value = null;
      amountCell.value = null;
    }

    for (const e of sub.entries) {
      const v = VIOLATIONS.find((x) => x.index === e.index);
      if (!v) continue;
      if (e.count && e.count > 0) {
        ws.getCell(`${sector.countCol}${v.excelRow}`).value = e.count;
      }
      if (e.amount && e.amount > 0) {
        ws.getCell(`${sector.amountCol}${v.excelRow}`).value = e.amount;
      }
    }

    await writeImpounds(ws, sub);
    await writeAuxSheet(wb, sub);

    await wb.xlsx.writeFile(config.masterXlsx);
  });
}

/**
 * Vehicle / motorcycle impound counters (Z, AA) are single columns shared
 * across all sectors. We accumulate by summing each sector's submitted value
 * into an internal per-sector ledger stored in the aux sheet, then total it
 * into column Z/AA of row 3 so the grand-total formula in row 62 picks it up.
 *
 * This keeps the Excel formulas untouched while giving each sector its own
 * independent running value.
 */
async function writeImpounds(ws: ExcelJS.Worksheet, sub: SectorSubmission): Promise<void> {
  const ledger = readImpoundLedger(ws.workbook);
  ledger[sub.sectorId] = {
    vehicles: Math.max(0, Math.floor(sub.impoundVehicles ?? 0)),
    bikes: Math.max(0, Math.floor(sub.impoundBikes ?? 0)),
  };
  writeImpoundLedger(ws.workbook, ledger);

  const totalV = Object.values(ledger).reduce((a, b) => a + (b.vehicles || 0), 0);
  const totalB = Object.values(ledger).reduce((a, b) => a + (b.bikes || 0), 0);

  const firstDataRow = VIOLATIONS[0].excelRow;
  ws.getCell(`${IMPOUND_COLUMNS.vehicles.col}${firstDataRow}`).value = totalV || null;
  ws.getCell(`${IMPOUND_COLUMNS.bikes.col}${firstDataRow}`).value = totalB || null;
}

interface ImpoundLedger {
  [sectorId: string]: { vehicles: number; bikes: number };
}

/**
 * We store the per-sector impound ledger as a JSON blob hidden inside a
 * single cell of the aux sheet (A1). This avoids introducing a database while
 * still giving each sector an independent, overwritable value.
 */
function readImpoundLedger(wb: ExcelJS.Workbook): ImpoundLedger {
  const aux = wb.getWorksheet(AUX_SHEET_NAME);
  if (!aux) return {};
  const cell = aux.getCell('Z1');
  if (!cell.value) return {};
  try {
    return JSON.parse(String(cell.value)) as ImpoundLedger;
  } catch {
    return {};
  }
}

function writeImpoundLedger(wb: ExcelJS.Workbook, ledger: ImpoundLedger): void {
  const aux = ensureAuxSheet(wb);
  const cell = aux.getCell('Z1');
  cell.value = JSON.stringify(ledger);
  cell.font = { color: { argb: 'FFFFFFFF' }, size: 1 };
}

const AUX_HEADERS: Array<{ header: string; key: string; width: number }> = [
  { header: 'القاطع', key: 'sector', width: 22 },
  { header: 'التاريخ', key: 'date', width: 14 },
  { header: 'التقاطعات', key: 'intersections', width: 12 },
  { header: 'بدون إشارة', key: 'noSignal', width: 14 },
  { header: 'إشارات سليمة', key: 'healthySignals', width: 14 },
  { header: 'إشارات معطلة', key: 'brokenSignals', width: 14 },
  { header: 'مجموع الإشارات', key: 'totalSignals', width: 14 },
  { header: 'حوادث دهس', key: 'hitRun', width: 12 },
  { header: 'حوادث سير', key: 'trafficAccident', width: 12 },
  { header: 'وفاة مدني', key: 'civilianDeath', width: 12 },
  { header: 'وفاة عسكري', key: 'militaryDeath', width: 12 },
  { header: 'إصابة مدني', key: 'civilianInjury', width: 12 },
  { header: 'إصابة عسكري', key: 'militaryInjury', width: 12 },
  { header: 'تدمير عجلة', key: 'vehicleDestruction', width: 12 },
  { header: 'تدمير دراجة', key: 'bikeDestruction', width: 12 },
  { header: 'اعتداء على عنصر مفرزة', key: 'assault', width: 18 },
];

function ensureAuxSheet(wb: ExcelJS.Workbook): ExcelJS.Worksheet {
  const existing = wb.getWorksheet(AUX_SHEET_NAME);
  if (existing) return existing;
  const ws = wb.addWorksheet(AUX_SHEET_NAME, { views: [{ rightToLeft: true }] });
  ws.columns = AUX_HEADERS;
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
  return ws;
}

async function writeAuxSheet(wb: ExcelJS.Workbook, sub: SectorSubmission): Promise<void> {
  const ws = ensureAuxSheet(wb);
  const sector = sectorById(sub.sectorId)!;
  let targetRow = -1;
  const lastRow = ws.rowCount;
  for (let r = 2; r <= lastRow; r++) {
    if (ws.getCell(`A${r}`).value === sector.nameAr) {
      targetRow = r;
      break;
    }
  }
  if (targetRow === -1) targetRow = lastRow + 1;

  const a = sub.aux ?? ({} as AuxiliaryData);
  ws.getRow(targetRow).values = [
    sector.nameAr,
    sub.date,
    a.intersections?.total ?? null,
    a.intersections?.withoutSignals ?? null,
    a.intersections?.healthySignals ?? null,
    a.intersections?.brokenSignals ?? null,
    a.intersections?.totalSignals ?? null,
    a.accidents?.hitRun ?? null,
    a.accidents?.trafficAccident ?? null,
    a.accidents?.civilianDeath ?? null,
    a.accidents?.militaryDeath ?? null,
    a.accidents?.civilianInjury ?? null,
    a.accidents?.militaryInjury ?? null,
    a.impoundsExtra?.vehicleDestruction ?? null,
    a.impoundsExtra?.bikeDestruction ?? null,
    a.impoundsExtra?.assaultOnOfficer ?? null,
  ];
  ws.getRow(targetRow).alignment = { vertical: 'middle', horizontal: 'center' };
}

/** Read the raw (user-entered) value of a cell, ignoring formulas. */
function rawNumber(cell: ExcelJS.Cell): number {
  const v = cell.value as ExcelJS.CellValue;
  if (v == null) return 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }
  if (typeof v === 'object' && 'result' in v && typeof v.result === 'number') return v.result;
  if (typeof v === 'object' && 'formula' in v) return 0;
  return 0;
}

/**
 * Build the dashboard summary by summing raw values directly (we don't rely
 * on Excel's cached formula results, which ExcelJS may leave stale).
 */
export async function computeDashboardSummary(): Promise<DashboardSummary> {
  return withMasterLock(async () => {
    const wb = await loadMaster();
    const ws = getMainSheet(wb);

    const perSector = SECTORS.map((s) => {
      let count = 0;
      let amount = 0;
      for (const v of VIOLATIONS) {
        count += rawNumber(ws.getCell(`${s.countCol}${v.excelRow}`));
        amount += rawNumber(ws.getCell(`${s.amountCol}${v.excelRow}`));
      }
      return { sectorId: s.id, nameAr: s.nameAr, nameEn: s.nameEn, count, amount };
    });

    const perViolation = VIOLATIONS.map((v) => {
      let count = 0;
      let amount = 0;
      for (const s of SECTORS) {
        count += rawNumber(ws.getCell(`${s.countCol}${v.excelRow}`));
        amount += rawNumber(ws.getCell(`${s.amountCol}${v.excelRow}`));
      }
      return { index: v.index, nameAr: v.nameAr, nameEn: v.nameEn, count, amount };
    });

    const totalCount = perSector.reduce((a, b) => a + b.count, 0);
    const totalAmount = perSector.reduce((a, b) => a + b.amount, 0);

    const firstDataRow = VIOLATIONS[0].excelRow;
    const impoundVehicles = rawNumber(ws.getCell(`${IMPOUND_COLUMNS.vehicles.col}${firstDataRow}`));
    const impoundBikes = rawNumber(ws.getCell(`${IMPOUND_COLUMNS.bikes.col}${firstDataRow}`));

    return {
      totalCount,
      totalAmount,
      perSector,
      perViolationTop: perViolation
        .filter((v) => v.count > 0 || v.amount > 0)
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 10),
      impoundVehicles,
      impoundBikes,
    };
  });
}

/**
 * Read the currently-stored submission for a sector (used to prefill the
 * review UI when an operator re-opens a sector).
 */
export async function readSectorSubmission(sectorId: string): Promise<SectorSubmission | null> {
  const sector = sectorById(sectorId);
  if (!sector) return null;
  return withMasterLock(async () => {
    const wb = await loadMaster();
    const ws = getMainSheet(wb);
    const entries = VIOLATIONS.map((v) => ({
      index: v.index,
      count: rawNumber(ws.getCell(`${sector.countCol}${v.excelRow}`)),
      amount: rawNumber(ws.getCell(`${sector.amountCol}${v.excelRow}`)),
    }));

    const ledger = readImpoundLedger(wb);
    const mine = ledger[sectorId] ?? { vehicles: 0, bikes: 0 };

    const anyData = entries.some((e) => e.count > 0 || e.amount > 0) || mine.vehicles > 0 || mine.bikes > 0;
    if (!anyData) return null;

    return {
      sectorId,
      date: new Date().toISOString().slice(0, 10),
      entries,
      impoundVehicles: mine.vehicles,
      impoundBikes: mine.bikes,
    };
  });
}

export function masterFilePath(): string {
  return config.masterXlsx;
}
