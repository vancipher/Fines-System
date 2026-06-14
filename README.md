# Demo Traffic Fines System (Nineveh-themed)

**نظام تجريبي لإدارة المخالفات المرورية — بيانات وهمية للعرض العام**

> **Disclaimer:** This public repository uses **fictional demo data only** (5 sectors, 10 common violation types, custom Excel layout). It is **not** affiliated with any government directorate and does **not** contain official forms, sector names, or operational records.

Default language: **Arabic (RTL)** — English supported in-app.

## Features (demo)

- **5 demo sectors** inspired by Mosul/Nineveh neighborhoods (not official directorate names).
- **10 common traffic violations** with publicly known wording.
- **OCR** (Tesseract.js, Arabic) with mandatory human review.
- **Excel export** builds from `Assets/demo-traffic-registry.xlsx` — sheet `سجل المخالفات التجريبي`.
- Dashboard, multi-user RBAC (admin / operator / viewer), light/dark themes.

## Quick start

```bash
cd backend && npm install
cd ../frontend && npm install

# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:4000
- Default admin (change in `backend/.env`): **admin / ChangeMe-Demo-2026!**

Generate the empty demo workbook (if missing):

```bash
node scripts/generate-demo-template.mjs
```

## Docker

```bash
docker compose up -d
```

Change `JWT_SECRET` and `ADMIN_PASSWORD` in `docker-compose.yml` before production use.

## Project layout

```
Assets/demo-traffic-registry.xlsx   Empty demo template
backend/src/data/                   Demo sectors & violations
backend/src/services/excel/         Read/write demo workbook
frontend/src/                       React UI (Vite)
```

## Environment

Copy `backend/.env.example` → `backend/.env` and set at minimum:

```env
JWT_SECRET=change-me-to-a-long-random-string
ADMIN_PASSWORD=ChangeMe-Demo-2026!
TEMPLATE_XLSX=../Assets/demo-traffic-registry.xlsx
```

## License

MIT — demo/educational use only.
