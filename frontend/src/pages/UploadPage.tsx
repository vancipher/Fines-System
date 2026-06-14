import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, UploadCloud, WandSparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../api/client';
import type { OcrDraft, Sector } from '../types';
import { PageHeader } from '../components/PageHeader';
import { useLanguage } from '../contexts/LanguageContext';
import { useReviewDraft } from '../state/reviewDraft';

interface UploadResp {
  imageId: string;
}

export function UploadPage() {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const nav = useNavigate();
  const { setDraft } = useReviewDraft();

  const [sectors, setSectors] = useState<Sector[]>([]);
  const [sectorId, setSectorId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<{ sectors: Sector[] }>('/api/sectors').then((r) => setSectors(r.sectors)).catch(() => {
      toast.error(t('common.error'));
    });
  }, [t]);

  const selectedSector = useMemo(
    () => sectors.find((s) => s.id === sectorId),
    [sectors, sectorId],
  );

  const doManual = () => {
    if (!sectorId) {
      toast.error(t('upload.missingSector'));
      return;
    }
    setDraft({
      sectorId,
      date,
      ocrDraft: {
        imageId: 'manual-entry',
        sectorId,
        entries: Array.from({ length: 10 }, (_, i) => ({ index: i + 1, count: 0, amount: 0 })),
        impoundVehicles: 0,
        impoundBikes: 0,
      },
    });
    nav('/review');
  };

  const doUpload = async () => {
    if (!sectorId) {
      toast.error(t('upload.missingSector'));
      return;
    }
    if (!file) {
      toast.error(t('upload.missingImage'));
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const up = await api.upload<UploadResp>('/api/upload/image', fd);
      const ocr = await api.post<{ engine: string; draft: OcrDraft }>('/api/upload/ocr', {
        imageId: up.imageId,
        sectorId,
      });
      setDraft({
        sectorId,
        date,
        imageId: up.imageId,
        ocrDraft: ocr.draft,
      });
      nav('/review');
    } catch {
      toast.error(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader title={t('upload.title')} subtitle={t('upload.subtitle')} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="card space-y-4 p-5 lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="label">{t('upload.selectSector')}</label>
              <select
                className="input"
                value={sectorId}
                onChange={(e) => setSectorId(e.target.value)}
              >
                <option value="">{t('common.none')}</option>
                {sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {lang === 'ar' ? s.nameAr : s.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">{t('upload.date')}</label>
              <input
                className="input tabnum"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <label className="label">{t('upload.pickImage')}</label>
          <label className="flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50 p-6 text-center transition hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/30 dark:hover:bg-sky-950/50">
            <UploadCloud className="h-10 w-10 text-sky-600 dark:text-sky-300" />
            <div className="font-semibold text-ink-700 dark:text-ink-200">{t('upload.dropHere')}</div>
            <div className="text-xs text-ink-500">{t('upload.supported')}</div>
            <input
              type="file"
              className="hidden"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>

          {file && (
            <div className="chip">
              <ImagePlus className="h-3 w-3" />
              {file.name}
            </div>
          )}

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            {t('upload.reviewBanner')}
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => void doUpload()} disabled={loading}>
              <WandSparkles className="h-4 w-4" />
              {loading ? t('upload.processing') : t('upload.continue')}
            </button>
            <button className="btn-secondary" onClick={doManual} disabled={loading}>
              {t('upload.skipOcr')}
            </button>
          </div>
        </section>

        <aside className="card p-5">
          <h3 className="text-sm font-bold">{t('review.sector')}</h3>
          <div className="mt-2 rounded-xl bg-ink-100 p-3 text-sm dark:bg-ink-800">
            {selectedSector ? (lang === 'ar' ? selectedSector.nameAr : selectedSector.nameEn) : t('common.none')}
          </div>

          <h3 className="mt-4 text-sm font-bold">{t('review.date')}</h3>
          <div className="mt-2 rounded-xl bg-ink-100 p-3 text-sm tabnum dark:bg-ink-800">{date}</div>

          <p className="mt-4 text-xs text-ink-500 dark:text-ink-400">
            {t('upload.subtitle')}
          </p>
        </aside>
      </div>
    </div>
  );
}
