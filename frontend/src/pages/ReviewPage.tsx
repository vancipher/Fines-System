import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AlertTriangle, Save, Search } from 'lucide-react';
import { api } from '../api/client';
import type { AuxiliaryData, Sector, SectorSubmission, Violation, ViolationEntry } from '../types';
import { useReviewDraft } from '../state/reviewDraft';
import { useLanguage } from '../contexts/LanguageContext';
import { PageHeader } from '../components/PageHeader';
import { formatAmount, formatInt } from '../utils/format';

function toInt(v: string): number {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

export function ReviewPage() {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const nav = useNavigate();
  const { draft, clearDraft } = useReviewDraft();

  const [sectors, setSectors] = useState<Sector[]>([]);
  const [violations, setViolations] = useState<Violation[]>([]);
  const [sectorId, setSectorId] = useState(draft?.sectorId ?? '');
  const [date, setDate] = useState(draft?.date ?? new Date().toISOString().slice(0, 10));
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const [entries, setEntries] = useState<ViolationEntry[]>(
    draft?.ocrDraft?.entries ??
      Array.from({ length: 10 }, (_, i) => ({ index: i + 1, count: 0, amount: 0 })),
  );
  const [impoundVehicles, setImpoundVehicles] = useState(draft?.ocrDraft?.impoundVehicles ?? 0);
  const [impoundBikes, setImpoundBikes] = useState(draft?.ocrDraft?.impoundBikes ?? 0);
  const [aux, setAux] = useState<AuxiliaryData>(draft?.ocrDraft?.aux ?? {});

  useEffect(() => {
    Promise.all([
      api.get<{ sectors: Sector[] }>('/api/sectors'),
      api.get<{ violations: Violation[] }>('/api/violations'),
    ])
      .then(([s, v]) => {
        setSectors(s.sectors);
        setViolations(v.violations);
      })
      .catch(() => toast.error(t('common.error')));
  }, [t]);

  if (!draft) return <Navigate to="/upload" replace />;

  const confidence = draft.ocrDraft?.confidenceByIndex ?? {};
  const violationMap = useMemo(() => new Map(violations.map((v) => [v.index, v])), [violations]);
  const sector = sectors.find((s) => s.id === sectorId);

  const filteredEntries = entries.filter((e) => {
    const v = violationMap.get(e.index);
    const text = `${v?.nameAr ?? ''} ${v?.nameEn ?? ''}`.toLowerCase();
    return text.includes(search.toLowerCase()) || String(e.index).includes(search);
  });

  const totalCount = entries.reduce((a, b) => a + (b.count || 0), 0);
  const totalAmount = entries.reduce((a, b) => a + (b.amount || 0), 0);

  const updateEntry = (index: number, patch: Partial<ViolationEntry>) => {
    setEntries((prev) =>
      prev.map((e) => (e.index === index ? { ...e, ...patch } : e)),
    );
  };

  const setAuxField = (path: string, value: number) => {
    setAux((prev) => {
      const next = { ...prev };
      const parts = path.split('.');
      if (parts.length !== 2) return next;
      const [group, key] = parts;
      (next as Record<string, unknown>)[group] = {
        ...((next as Record<string, any>)[group] ?? {}),
        [key]: value || undefined,
      };
      return next;
    });
  };

  const save = async () => {
    if (!sectorId) {
      toast.error(t('upload.missingSector'));
      return;
    }
    const payload: SectorSubmission = {
      sectorId,
      date,
      entries,
      impoundVehicles,
      impoundBikes,
      aux,
    };
    setSaving(true);
    try {
      await api.post('/api/submissions', payload);
      toast.success(t('review.saved'));
      clearDraft();
      nav('/');
    } catch {
      toast.error(t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('review.title')}
        subtitle={t('review.subtitle')}
        actions={
          <button className="btn-secondary" onClick={() => nav('/upload')}>
            {t('review.backToUpload')}
          </button>
        }
      />

      <div className="card mb-4 p-3">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="chip">
            {t('review.sector')}: {sector ? (lang === 'ar' ? sector.nameAr : sector.nameEn) : t('common.none')}
          </span>
          <span className="chip tabnum">
            {t('review.date')}: {date}
          </span>
          <span className="chip">
            <AlertTriangle className="h-3 w-3" />
            {t('review.lowConfidenceHint')}
          </span>
        </div>
      </div>

      <section className="card p-4">
        <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="label">{t('review.sector')}</label>
            <select className="input" value={sectorId} onChange={(e) => setSectorId(e.target.value)}>
              <option value="">{t('common.none')}</option>
              {sectors.map((s) => (
                <option key={s.id} value={s.id}>
                  {lang === 'ar' ? s.nameAr : s.nameEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{t('review.date')}</label>
            <input
              className="input tabnum"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="label">{t('review.search')}</label>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-ink-400" />
              <input
                className="input ps-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('review.search')}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-ink-200 dark:border-ink-800">
          <table className="min-w-full text-sm">
            <thead className="bg-ink-100 dark:bg-ink-800">
              <tr>
                <th className="px-2 py-2 text-start">{t('review.index')}</th>
                <th className="px-2 py-2 text-start">{t('review.name')}</th>
                <th className="px-2 py-2 text-end">{t('review.count')}</th>
                <th className="px-2 py-2 text-end">{t('review.amount')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((e) => {
                const v = violationMap.get(e.index);
                const low = confidence[e.index] !== undefined && confidence[e.index] < 0.55;
                return (
                  <tr key={e.index} className="border-t border-ink-100 dark:border-ink-800">
                    <td className="px-2 py-1.5 text-ink-500 tabnum">{e.index}</td>
                    <td className="px-2 py-1.5 text-xs font-semibold">
                      {lang === 'ar' ? v?.nameAr : v?.nameEn}
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        className={`input tabnum h-9 text-end ${low ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/20' : ''}`}
                        inputMode="numeric"
                        value={e.count}
                        onChange={(ev) => updateEntry(e.index, { count: toInt(ev.target.value) })}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        className={`input tabnum h-9 text-end ${low ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/20' : ''}`}
                        inputMode="numeric"
                        value={e.amount}
                        onChange={(ev) => updateEntry(e.index, { amount: toInt(ev.target.value) })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card space-y-3 p-4">
          <h3 className="text-sm font-bold">{t('review.totals')}</h3>
          <div className="rounded-xl bg-ink-100 p-3 text-sm dark:bg-ink-800">
            {t('review.totalCount')}: <b className="tabnum">{formatInt(totalCount, lang)}</b>
          </div>
          <div className="rounded-xl bg-ink-100 p-3 text-sm dark:bg-ink-800">
            {t('review.totalAmount')}: <b className="tabnum">{formatAmount(totalAmount, lang)}</b> {t('dashboard.iqd')}
          </div>
          <div>
            <label className="label">{t('review.impoundVehicles')}</label>
            <input
              className="input tabnum text-end"
              value={impoundVehicles}
              onChange={(e) => setImpoundVehicles(toInt(e.target.value))}
              inputMode="numeric"
            />
          </div>
          <div>
            <label className="label">{t('review.impoundBikes')}</label>
            <input
              className="input tabnum text-end"
              value={impoundBikes}
              onChange={(e) => setImpoundBikes(toInt(e.target.value))}
              inputMode="numeric"
            />
          </div>
          <button className="btn-primary w-full" onClick={() => void save()} disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? t('review.saving') : t('review.save')}
          </button>
        </div>

        <div className="card space-y-3 p-4 lg:col-span-2">
          <h3 className="text-sm font-bold">{t('review.aux.title')}</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <AuxInput label={t('review.aux.total')} onChange={(v) => setAuxField('intersections.total', v)} />
            <AuxInput label={t('review.aux.withoutSignals')} onChange={(v) => setAuxField('intersections.withoutSignals', v)} />
            <AuxInput label={t('review.aux.healthySignals')} onChange={(v) => setAuxField('intersections.healthySignals', v)} />
            <AuxInput label={t('review.aux.brokenSignals')} onChange={(v) => setAuxField('intersections.brokenSignals', v)} />
            <AuxInput label={t('review.aux.totalSignals')} onChange={(v) => setAuxField('intersections.totalSignals', v)} />
            <AuxInput label={t('review.aux.hitRun')} onChange={(v) => setAuxField('accidents.hitRun', v)} />
            <AuxInput label={t('review.aux.trafficAccident')} onChange={(v) => setAuxField('accidents.trafficAccident', v)} />
            <AuxInput label={t('review.aux.civilianDeath')} onChange={(v) => setAuxField('accidents.civilianDeath', v)} />
            <AuxInput label={t('review.aux.militaryDeath')} onChange={(v) => setAuxField('accidents.militaryDeath', v)} />
            <AuxInput label={t('review.aux.civilianInjury')} onChange={(v) => setAuxField('accidents.civilianInjury', v)} />
            <AuxInput label={t('review.aux.militaryInjury')} onChange={(v) => setAuxField('accidents.militaryInjury', v)} />
            <AuxInput label={t('review.aux.vehicleDestruction')} onChange={(v) => setAuxField('impoundsExtra.vehicleDestruction', v)} />
            <AuxInput label={t('review.aux.bikeDestruction')} onChange={(v) => setAuxField('impoundsExtra.bikeDestruction', v)} />
            <AuxInput label={t('review.aux.assaultOnOfficer')} onChange={(v) => setAuxField('impoundsExtra.assaultOnOfficer', v)} />
          </div>
        </div>
      </section>
    </div>
  );
}

function AuxInput({
  label,
  onChange,
}: {
  label: string;
  onChange: (v: number) => void;
}) {
  const [value, setValue] = useState('');
  return (
    <div>
      <label className="label">{label}</label>
      <input
        className="input tabnum text-end"
        inputMode="numeric"
        value={value}
        onChange={(e) => {
          const next = e.target.value.replace(/[^\d]/g, '');
          setValue(next);
          onChange(next ? Number(next) : 0);
        }}
      />
    </div>
  );
}
