import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { Breadcrumbs, ConfirmDialog, EmptyState, LoadingSpinner, Pagination, StatusBadge, formatDate } from '../../components/UI';

export default function AdminJobsPage() {
  const [data, setData] = useState({ items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get('/admin/jobs', { params: { q: q.trim() || undefined, status: status || undefined, page, pageSize: 10 } }); setData(res.data); }
    catch (err) { toast.error(getApiErrorMessage(err)); }
    finally { setLoading(false); }
  }, [q, status, page]);

  useEffect(() => { load(); }, [load]);

  const handleRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try { await api.delete(`/admin/jobs/${removeTarget.vacancyId}`, { data: { reason: reason.trim() || undefined } }); toast.success('Vacancy removed.'); setRemoveTarget(null); setReason(''); load(); }
    catch (err) { toast.error(getApiErrorMessage(err)); }
    finally { setRemoving(false); }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Vacancies' }]} />
      <div><h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Vacancies</h1><p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Monitor all job advertisements and remove inappropriate listings.</p></div>

      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-4 grid gap-3 md:grid-cols-3">
        <div className="relative md:col-span-2"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search title, organization, or location..." className="input-field pl-9" /></div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-field"><option value="">All Statuses</option><option>Published</option><option>Draft</option><option>Closed</option><option>Removed</option></select>
      </div>

      {loading ? <LoadingSpinner label="Loading vacancies..." /> : data.items.length === 0 ? <EmptyState title="No vacancies found" description="No vacancies match your current filters." /> : (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                <tr><th className="px-5 py-3">Vacancy</th><th className="px-5 py-3">Organization</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Applicants</th><th className="px-5 py-3">Deadline</th><th className="px-5 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {data.items.map((v) => (
                  <tr key={v.vacancyId} className="hover:bg-slate-50/70 dark:hover:bg-[#0F172A]/70">
                    <td className="px-5 py-3.5"><p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{v.jobTitle}</p><p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{v.categoryName} · {v.location}</p></td>
                    <td className="px-5 py-3.5 text-[#475569] dark:text-[#CBD5E1]">{v.organizationName}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={v.effectiveStatus} /></td>
                    <td className="px-5 py-3.5 font-medium text-[#0F172A] dark:text-[#F1F5F9]">{v.applicantCount}</td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{formatDate(v.applicationDeadline)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <Link to={`/jobs/${v.vacancyId}`} className="btn-secondary px-2.5 py-1.5 text-xs"><Eye className="h-3.5 w-3.5" /> View</Link>
                        {v.effectiveStatus !== 'Removed' && <button type="button" onClick={() => { setRemoveTarget(v); setReason(''); }} className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-2.5 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60"><Trash2 className="h-3.5 w-3.5" /> Remove</button>}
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

      <ConfirmDialog open={Boolean(removeTarget)} onClose={() => setRemoveTarget(null)} onConfirm={handleRemove} loading={removing} title="Remove inappropriate vacancy?" message={`"${removeTarget?.jobTitle}" will be hidden from public listings.`} confirmLabel="Remove Vacancy">
        <label className="label-text text-xs">Reason</label>
        <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="input-field text-xs" placeholder="Optional moderation reason..." />
      </ConfirmDialog>
    </div>
  );
}
