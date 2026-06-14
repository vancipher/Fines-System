import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Trash2, UserPlus, RotateCcw } from 'lucide-react';
import { api } from '../api/client';
import { PageHeader } from '../components/PageHeader';
import type { Role, User } from '../types';

export function AdminPage() {
  const { t } = useTranslation();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    username: '',
    password: '',
    role: 'operator' as Role,
    fullNameAr: '',
    fullNameEn: '',
  });

  const loadUsers = async () => {
    setLoading(true);
    try {
      const r = await api.get<{ users: User[] }>('/api/admin/users');
      setUsers(r.users);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const createUser = async () => {
    try {
      await api.post('/api/admin/users', form);
      toast.success(t('admin.create'));
      setForm({ username: '', password: '', role: 'operator', fullNameAr: '', fullNameEn: '' });
      await loadUsers();
    } catch {
      toast.error(t('common.error'));
    }
  };

  const remove = async (id: string) => {
    if (!confirm(t('admin.confirmDelete'))) return;
    try {
      await api.del(`/api/admin/users/${id}`);
      await loadUsers();
    } catch {
      toast.error(t('common.error'));
    }
  };

  const resetMaster = async () => {
    if (!confirm(t('admin.resetMasterConfirm'))) return;
    try {
      await api.post('/api/master/reset');
      toast.success(t('admin.resetMasterDone'));
    } catch {
      toast.error(t('common.error'));
    }
  };

  return (
    <div>
      <PageHeader title={t('admin.title')} subtitle={t('admin.subtitle')} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="card space-y-3 p-4 lg:col-span-1">
          <h3 className="text-sm font-bold">{t('admin.addUser')}</h3>
          <div>
            <label className="label">{t('admin.username')}</label>
            <input className="input" value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} />
          </div>
          <div>
            <label className="label">{t('admin.password')}</label>
            <input className="input" type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
          </div>
          <div>
            <label className="label">{t('admin.fullNameAr')}</label>
            <input className="input" value={form.fullNameAr} onChange={(e) => setForm((f) => ({ ...f, fullNameAr: e.target.value }))} />
          </div>
          <div>
            <label className="label">{t('admin.fullNameEn')}</label>
            <input className="input" value={form.fullNameEn} onChange={(e) => setForm((f) => ({ ...f, fullNameEn: e.target.value }))} />
          </div>
          <div>
            <label className="label">{t('admin.role')}</label>
            <select className="input" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}>
              <option value="admin">{t('auth.roles.admin')}</option>
              <option value="operator">{t('auth.roles.operator')}</option>
              <option value="viewer">{t('auth.roles.viewer')}</option>
            </select>
          </div>
          <button className="btn-primary w-full" onClick={() => void createUser()}>
            <UserPlus className="h-4 w-4" />
            {t('admin.create')}
          </button>
          <button className="btn-danger w-full" onClick={() => void resetMaster()}>
            <RotateCcw className="h-4 w-4" />
            {t('admin.resetMaster')}
          </button>
        </section>

        <section className="card overflow-hidden lg:col-span-2">
          <div className="border-b border-ink-200 px-4 py-3 dark:border-ink-800">
            <h3 className="text-sm font-bold">{t('admin.title')}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-ink-100 dark:bg-ink-800">
                <tr>
                  <th className="px-3 py-2 text-start">{t('admin.username')}</th>
                  <th className="px-3 py-2 text-start">{t('admin.fullNameAr')}</th>
                  <th className="px-3 py-2 text-start">{t('admin.role')}</th>
                  <th className="px-3 py-2 text-end">{t('admin.delete')}</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td className="px-3 py-3 text-ink-500" colSpan={4}>{t('common.loading')}</td></tr>
                ) : users.map((u) => (
                  <tr key={u.id} className="border-t border-ink-100 dark:border-ink-800">
                    <td className="px-3 py-2">{u.username}</td>
                    <td className="px-3 py-2">{u.fullNameAr || u.fullNameEn || t('common.none')}</td>
                    <td className="px-3 py-2">{t(`auth.roles.${u.role}`)}</td>
                    <td className="px-3 py-2 text-end">
                      <button className="btn-ghost !px-2 text-red-600" onClick={() => void remove(u.id)}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
