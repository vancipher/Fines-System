import { Router } from 'express';
import { SECTORS } from '../data/sectors';
import { VIOLATIONS } from '../data/violations';

const router = Router();

router.get('/sectors', (_req, res) => {
  res.json({
    sectors: SECTORS.map((s) => ({
      id: s.id,
      nameAr: s.nameAr,
      nameEn: s.nameEn,
    })),
  });
});

router.get('/violations', (_req, res) => {
  res.json({
    violations: VIOLATIONS.map((v) => ({
      index: v.index,
      nameAr: v.nameAr,
      nameEn: v.nameEn,
    })),
  });
});

export default router;
