import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye, UserCheck, UserX } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Breadcrumbs, ConfirmDialog, EmptyState, LoadingSpinner, Pagination, StatusBadge, formatDate } from '../../components/UI';

export default function AdminUsersPage({ defaultRole = '', title = 'Users' }) {
  const { user: currentUser } = useAuth();
  const [data, setData] = useState({ items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [role, setRole] = useState(defaultRole);
  const [accountStatus, setAccountStatus] = useState('');
  const [page, setPage] = useState(1);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => { setRole(defaultRole); setPage(1); }, [defaultRole]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users', { params: { q: q.trim() || undefined, role: role || undefined, accountStatus: accountStatus || undefined, page, pageSize: 10 } });
      setData(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [q, role, accountStatus, page]);

  useEffect(() => { load(); }, [load]);

  const handleToggle = async () => {
    if (!confirmTarget) return;
    setUpdating(true);
    const nextStatus = confirmTarget.accountStatus === 'Active' ? 'Disabled' : 'Active';
    try {
      await api.patch(`/admin/users/${confirmTarget.userId}/status`, { accountStatus: nextStatus });
      toast.success(`Account set to ${nextStatus}.`);
      setConfirmTarget(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', to: '/admin/dashboard' }, { label: title }]} />
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">{title}</h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Search registered accounts, filter by role or status, and enable or disable access.</p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-4 grid gap-3 md:grid-cols-4">
        <div className="relative md:col-span-2"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name, email, or organization..." className="input-field pl-9" /></div>
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className="input-field"><option value="">All Roles</option><option value="JobSeeker">JobSeeker</option><option value="Employer">Employer</option><option value="Administrator">Administrator</option></select>
        <select value={accountStatus} onChange={(e) => { setAccountStatus(e.target.value); setPage(1); }} className="input-field"><option value="">All Statuses</option><option>Active</option><option>Disabled</option><option>Pending</option></select>
      </div>

      {loading ? <LoadingSpinner label="Loading users..." /> : data.items.length === 0 ? <EmptyState title="No users found" description="Try adjusting your filters." /> : (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                <tr><th className="px-5 py-3">User</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Details</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Registered</th><th className="px-5 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {data.items.map((u) => (
                  <tr key={u.userId} className="hover:bg-slate-50/70 dark:hover:bg-[#0F172A]/70">
                    <td className="px-5 py-3.5"><p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{u.fullName}</p><p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{u.email}</p></td>
                    <td className="px-5 py-3.5"><StatusBadge status={u.role} /></td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{u.role === 'Employer' ? `${u.organizationName || '—'} (${u.vacancyCount} jobs)` : u.role === 'JobSeeker' ? `${u.applicationCount} applications` : 'Platform Admin'}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={u.accountStatus} /></td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link to={`/admin/users/${u.userId}`} className="btn-secondary px-2.5 py-1.5 text-xs"><Eye className="h-3.5 w-3.5" /> Details</Link>
                        {u.userId !== currentUser?.userId && (
                          <button type="button" onClick={() => setConfirmTarget(u)} className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${u.accountStatus === 'Active' ? 'border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60' : 'border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'}`}>
                            {u.accountStatus === 'Active' ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                            {u.accountStatus === 'Active' ? 'Disable' : 'Enable'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 pb-4"><Pagination page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} pageSize={data.pageSize} onPageChange={setPage} /></div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleToggle}
        loading={updating}
        variant={confirmTarget?.accountStatus === 'Active' ? 'danger' : 'primary'}
        title={confirmTarget?.accountStatus === 'Active' ? 'Disable account?' : 'Enable account?'}
        message={`Set status for ${confirmTarget?.fullName} (${confirmTarget?.email}) to ${confirmTarget?.accountStatus === 'Active' ? 'Disabled' : 'Active'}?`}
        confirmLabel={confirmTarget?.accountStatus === 'Active' ? 'Disable Account' : 'Enable Account'}
      />
    </div>
  );
}
