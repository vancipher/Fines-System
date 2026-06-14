import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuid } from 'uuid';
import { config } from '../config';
import { requireAuth, requireRole } from '../middleware/auth';
import { getOcrEngine } from '../services/ocr';

const router = Router();

fs.mkdirSync(config.uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, config.uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `${Date.now()}-${uuid()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!/^image\/(jpeg|jpg|png|webp)$/.test(file.mimetype)) {
      cb(new Error('UNSUPPORTED_IMAGE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

router.post(
  '/image',
  requireAuth,
  requireRole('admin', 'operator'),
  upload.single('image'),
  (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'NO_FILE' });
      return;
    }
    res.json({
      imageId: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
    });
  },
);

router.post('/ocr', requireAuth, requireRole('admin', 'operator'), async (req, res, next) => {
  try {
    const { imageId, sectorId } = req.body as { imageId?: string; sectorId?: string };
    if (!imageId) {
      res.status(400).json({ error: 'IMAGE_ID_REQUIRED' });
      return;
    }
    const safe = path.basename(imageId);
    const full = path.join(config.uploadsDir, safe);
    if (!fs.existsSync(full)) {
      res.status(404).json({ error: 'IMAGE_NOT_FOUND' });
      return;
    }
    const engine = getOcrEngine();
    const draft = await engine.extract(full, { sectorId });
    res.json({ engine: engine.name, draft });
  } catch (err) {
    next(err);
  }
});

export default router;
