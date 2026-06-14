import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { config, ensureDataDirs } from './config';
import { seedDefaultAdmin } from './services/auth/userStore';
import { ensureMasterExists } from './services/excel/excelService';
import authRoutes from './routes/auth';
import catalogRoutes from './routes/catalog';
import uploadRoutes from './routes/upload';
import entryRoutes from './routes/entries';
import adminRoutes from './routes/admin';

async function main(): Promise<void> {
  ensureDataDirs();
  await ensureMasterExists();
  seedDefaultAdmin();

  const app = express();

  app.use(
    cors({
      origin:
        config.corsOrigin.length === 1 && config.corsOrigin[0] === '*'
          ? true
          : config.corsOrigin,
      credentials: false,
    }),
  );
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      ocrEngine: config.ocrEngine,
      templateExists: fs.existsSync(config.templateXlsx),
      masterExists: fs.existsSync(config.masterXlsx),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api', catalogRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api', entryRoutes);
  app.use('/api/admin', adminRoutes);

  // Serve the built frontend in production (single-service deploy).
  const publicDir = path.resolve(__dirname, '../public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));
    app.get(/^\/(?!api).*/, (_req, res) => {
      res.sendFile(path.join(publicDir, 'index.html'));
    });
  }

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    // eslint-disable-next-line no-console
    console.error('[error]', err);
    res.status(500).json({ error: 'INTERNAL', message: err.message });
  });

  app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(
      `\n  نظام إدارة المخالفات المرورية — خادم مُشغّل\n` +
        `  Fines System backend listening on http://localhost:${config.port}\n` +
        `  OCR engine: ${config.ocrEngine}\n`,
    );
  });
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Fatal:', err);
  process.exit(1);
});
