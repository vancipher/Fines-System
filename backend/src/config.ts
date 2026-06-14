import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config();

const rootDir = path.resolve(__dirname, '..');

function abs(p: string): string {
  return path.isAbsolute(p) ? p : path.resolve(rootDir, p);
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '12h',

  templateXlsx: abs(process.env.TEMPLATE_XLSX ?? '../Assets/demo-traffic-registry.xlsx'),
  masterXlsx: abs(process.env.MASTER_XLSX ?? 'data/master.xlsx'),
  usersFile: abs(process.env.USERS_FILE ?? 'data/users.json'),
  uploadsDir: abs(process.env.UPLOADS_DIR ?? 'data/uploads'),
  exportsDir: abs(process.env.EXPORTS_DIR ?? 'data/exports'),

  ocrEngine: (process.env.OCR_ENGINE ?? 'tesseract') as 'tesseract' | 'none',

  adminUsername: process.env.ADMIN_USERNAME ?? 'admin',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'ChangeMe-Demo-2026!',

  corsOrigin: (process.env.CORS_ORIGIN ?? '*')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};

export function ensureDataDirs(): void {
  for (const d of [
    path.dirname(config.masterXlsx),
    path.dirname(config.usersFile),
    config.uploadsDir,
    config.exportsDir,
  ]) {
    fs.mkdirSync(d, { recursive: true });
  }
}
