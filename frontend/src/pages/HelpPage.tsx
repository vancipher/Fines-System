import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/PageHeader';

export function HelpPage() {
  const { t } = useTranslation();

  const sections = [1, 2, 3, 4, 5, 6].map((i) => ({
    title: t(`help.section${i}.title`),
    body: t(`help.section${i}.body`),
  }));

  return (
    <div>
      <PageHeader title={t('help.title')} subtitle={t('help.subtitle')} />
      <div className="grid grid-cols-1 gap-4">
        {sections.map((s, idx) => (
          <section key={idx} className="card p-5">
            <h3 className="text-base font-extrabold text-ink-900 dark:text-ink-100">{s.title}</h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-7 text-ink-700 dark:text-ink-300">
              {s.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
