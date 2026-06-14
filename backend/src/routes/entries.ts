import { Router } from 'express';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import { requireAuth, requireRole } from '../middleware/auth';
import {
  computeDashboardSummary,
  masterFilePath,
  readSectorSubmission,
  resetMaster,
  writeSectorSubmission,
} from '../services/excel/excelService';
import { sectorById } from '../data/sectors';
import { DEMO_VIOLATION_COUNT } from '../data/violations';

const router = Router();

const ViolationEntrySchema = z.object({
  index: z.number().int().min(1).max(DEMO_VIOLATION_COUNT),
  count: z.number().int().min(0).max(100000).default(0),
  amount: z.number().int().min(0).max(1_000_000_000).default(0),
});

const AuxSchema = z
  .object({
    intersections: z
      .object({
        total: z.number().int().min(0).optional(),
        withoutSignals: z.number().int().min(0).optional(),
        healthySignals: z.number().int().min(0).optional(),
        brokenSignals: z.number().int().min(0).optional(),
        totalSignals: z.number().int().min(0).optional(),
      })
      .optional(),
    accidents: z
      .object({
        hitRun: z.number().int().min(0).optional(),
        trafficAccident: z.number().int().min(0).optional(),
        civilianDeath: z.number().int().min(0).optional(),
        militaryDeath: z.number().int().min(0).optional(),
        civilianInjury: z.number().int().min(0).optional(),
        militaryInjury: z.number().int().min(0).optional(),
      })
      .optional(),
    impoundsExtra: z
      .object({
        vehicleDestruction: z.number().int().min(0).optional(),
        bikeDestruction: z.number().int().min(0).optional(),
        assaultOnOfficer: z.number().int().min(0).optional(),
        vehicleOverturn: z.number().int().min(0).optional(),
      })
      .optional(),
  })
  .optional();

const SubmissionSchema = z.object({
  sectorId: z.string().min(1),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'DATE_MUST_BE_YYYY_MM_DD'),
  dayAr: z.string().optional(),
  entries: z.array(ViolationEntrySchema).length(DEMO_VIOLATION_COUNT),
  impoundVehicles: z.number().int().min(0).optional(),
  impoundBikes: z.number().int().min(0).optional(),
  aux: AuxSchema,
  notes: z.string().max(2000).optional(),
});

router.post(
  '/submissions',
  requireAuth,
  requireRole('admin', 'operator'),
  async (req, res, next) => {
    try {
      const parsed = SubmissionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'BAD_REQUEST', details: parsed.error.issues });
        return;
      }
      if (!sectorById(parsed.data.sectorId)) {
        res.status(400).json({ error: 'UNKNOWN_SECTOR' });
        return;
      }
      await writeSectorSubmission(parsed.data);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);

router.get('/submissions/:sectorId', requireAuth, async (req, res, next) => {
  try {
    const sub = await readSectorSubmission(req.params.sectorId);
    res.json({ submission: sub });
  } catch (err) {
    next(err);
  }
});

router.get('/dashboard', requireAuth, async (_req, res, next) => {
  try {
    const summary = await computeDashboardSummary();
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

router.get('/master.xlsx', requireAuth, (_req, res, next) => {
  try {
    const p = masterFilePath();
    if (!fs.existsSync(p)) {
      res.status(404).json({ error: 'MASTER_NOT_FOUND' });
      return;
    }
    const filename = `demo-traffic-fines-${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
    );
    res.sendFile(path.resolve(p));
  } catch (err) {
    next(err);
  }
});

router.post('/master/reset', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    await resetMaster();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
