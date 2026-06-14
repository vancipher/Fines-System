import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="card max-w-md p-8 text-center">
        <div className="text-5xl font-black text-sky-600">404</div>
        <h1 className="mt-2 text-xl font-bold">{t('common.notFound')}</h1>
        <Link className="btn-primary mt-4 inline-flex" to="/">
          {t('common.goHome')}
        </Link>
      </div>
    </div>
  );
}
