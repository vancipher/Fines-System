import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

export function StatCard({
  label,
  value,
  icon: Icon,
  accent = 'sky',
  delay = 0,
}: {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  accent?: 'sky' | 'emerald' | 'amber' | 'rose' | 'violet';
  delay?: number;
}) {
  const accentMap: Record<typeof accent, string> = {
    sky: 'from-sky-500 to-sky-700',
    emerald: 'from-emerald-500 to-emerald-700',
    amber: 'from-amber-500 to-amber-700',
    rose: 'from-rose-500 to-rose-700',
    violet: 'from-violet-500 to-violet-700',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className="card flex items-center gap-4 p-5"
    >
      {Icon && (
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${accentMap[accent]}`}
        >
          <Icon className="h-6 w-6" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-medium text-ink-500 dark:text-ink-400">{label}</div>
        <div className="tabnum text-2xl font-extrabold text-ink-900 dark:text-ink-100">{value}</div>
      </div>
    </motion.div>
  );
}
