import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Bike, Car, Coins, RefreshCw, Scale } from 'lucide-react';
import { api } from '../api/client';
import { useLanguage } from '../contexts/LanguageContext';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { formatAmount, formatInt } from '../utils/format';
import type { DashboardSummary } from '../types';

export function DashboardPage() {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const d = await api.get<DashboardSummary>('/api/dashboard');
      setData(d);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const hasData = (data?.totalCount ?? 0) > 0 || (data?.impoundBikes ?? 0) > 0 || (data?.impoundVehicles ?? 0) > 0;
  const perSector = useMemo(() => data?.perSector ?? [], [data]);

  return (
    <div>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
        actions={
          <button className="btn-secondary" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {t('dashboard.refresh')}
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('dashboard.totalViolations')}
          value={formatInt(data?.totalCount ?? 0, lang)}
          icon={AlertTriangle}
          accent="amber"
        />
        <StatCard
          label={t('dashboard.totalAmount')}
          value={`${formatAmount(data?.totalAmount ?? 0, lang)} ${t('dashboard.iqd')}`}
          icon={Coins}
          accent="sky"
          delay={0.05}
        />
        <StatCard
          label={t('dashboard.impoundVehicles')}
          value={formatInt(data?.impoundVehicles ?? 0, lang)}
          icon={Car}
          accent="rose"
          delay={0.1}
        />
        <StatCard
          label={t('dashboard.impoundBikes')}
          value={formatInt(data?.impoundBikes ?? 0, lang)}
          icon={Bike}
          accent="violet"
          delay={0.15}
        />
      </div>

      {!loading && !hasData && (
        <div className="card mt-4 p-4 text-sm text-ink-600 dark:text-ink-300">{t('dashboard.noData')}</div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="card overflow-hidden xl:col-span-2">
          <div className="border-b border-ink-200 px-4 py-3 dark:border-ink-800">
            <h3 className="text-sm font-bold">{t('dashboard.perSector')}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-ink-100 text-ink-700 dark:bg-ink-800 dark:text-ink-200">
                <tr>
                  <th className="px-3 py-2 text-start">#</th>
                  <th className="px-3 py-2 text-start">{t('review.sector')}</th>
                  <th className="px-3 py-2 text-end">{t('dashboard.count')}</th>
                  <th className="px-3 py-2 text-end">{t('dashboard.amount')}</th>
                </tr>
              </thead>
              <tbody>
                {perSector.map((s, i) => (
                  <tr key={s.sectorId} className="border-t border-ink-100 dark:border-ink-800">
                    <td className="px-3 py-2 text-ink-500">{i + 1}</td>
                    <td className="px-3 py-2 font-medium">{lang === 'ar' ? s.nameAr : s.nameEn}</td>
                    <td className="tabnum px-3 py-2 text-end">{formatInt(s.count, lang)}</td>
                    <td className="tabnum px-3 py-2 text-end font-semibold">
                      {formatAmount(s.amount, lang)} {t('dashboard.iqd')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card overflow-hidden">
          <div className="border-b border-ink-200 px-4 py-3 dark:border-ink-800">
            <h3 className="text-sm font-bold">{t('dashboard.topViolations')}</h3>
          </div>
          <div className="space-y-2 p-3">
            {(data?.perViolationTop ?? []).length === 0 ? (
              <div className="text-sm text-ink-500">{t('common.none')}</div>
            ) : (
              data!.perViolationTop.map((v) => (
                <div
                  key={v.index}
                  className="rounded-xl border border-ink-200 bg-white p-3 dark:border-ink-800 dark:bg-ink-900"
                >
                  <div className="line-clamp-2 text-xs font-semibold text-ink-700 dark:text-ink-200">
                    {lang === 'ar' ? v.nameAr : v.nameEn}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-ink-500">
                    <span className="chip">
                      <Scale className="h-3 w-3" />
                      {t('dashboard.count')}: {formatInt(v.count, lang)}
                    </span>
                    <span className="tabnum font-bold text-sky-700 dark:text-sky-300">
                      {formatAmount(v.amount, lang)} {t('dashboard.iqd')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
