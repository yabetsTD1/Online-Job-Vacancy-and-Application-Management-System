import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search, Edit, Eye, Trash2, CheckCircle2, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { Breadcrumbs, ConfirmDialog, EmptyState, LoadingSpinner, Pagination, StatusBadge, formatDate } from '../../components/UI';

export default function EmployerJobsPage() {
  const [data, setData] = useState({ items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/employer/jobs', { params: { q: q.trim() || undefined, status: status || undefined, page, pageSize: 10 } });
      setData(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [q, status, page]);

  useEffect(() => { load(); }, [load]);

  const handlePublish = async (id) => {
    try { await api.patch(`/jobs/${id}/publish`); toast.success('Vacancy published.'); load(); }
    catch (err) { toast.error(getApiErrorMessage(err)); }
  };
  const handleClose = async (id) => {
    try { await api.patch(`/jobs/${id}/close`); toast.success('Vacancy closed.'); load(); }
    catch (err) { toast.error(getApiErrorMessage(err)); }
  };
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try { await api.delete(`/jobs/${deleteTarget.vacancyId}`); toast.success('Vacancy removed.'); setDeleteTarget(null); load(); }
    catch (err) { toast.error(getApiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/employer/dashboard' }, { label: 'My Vacancies' }]} />
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">My Vacancies</h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Create, edit, publish, close, and monitor your job openings.</p>
        </div>
        <Link to="/employer/jobs/new" className="btn-primary rounded-xl"><PlusCircle className="h-4 w-4" /> Create vacancy</Link>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative md:col-span-2"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search title or location..." className="input-field pl-9" /></div>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-field"><option value="">All Statuses</option><option>Published</option><option>Draft</option><option>Closed</option></select>
        </div>
      </div>

      {loading ? <LoadingSpinner label="Loading your vacancies..." /> : data.items.length === 0 ? (
        <EmptyState title="No vacancies yet" description="Create your first job vacancy to start receiving applications." action={<Link to="/employer/jobs/new" className="btn-primary"><PlusCircle className="h-4 w-4" /> Create vacancy</Link>} />
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                <tr><th className="px-5 py-3">Job Title</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Applicants</th><th className="px-5 py-3">Deadline</th><th className="px-5 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {data.items.map((v) => (
                  <tr key={v.vacancyId} className="hover:bg-slate-50/70 dark:hover:bg-[#0F172A]/70">
                    <td className="px-5 py-3.5"><Link to={`/employer/jobs/${v.vacancyId}`} className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-brand-600 dark:hover:text-brand-400">{v.jobTitle}</Link><p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{v.categoryName} · {v.location}</p></td>
                    <td className="px-5 py-3.5 text-xs text-[#475569] dark:text-[#CBD5E1]">{v.employmentTypeName}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={v.effectiveStatus} /></td>
                    <td className="px-5 py-3.5"><Link to={`/employer/applications?vacancyId=${v.vacancyId}`} className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">{v.applicantCount} applicants</Link></td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{formatDate(v.applicationDeadline)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link to={`/employer/jobs/${v.vacancyId}`} className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E293B]"><Eye className="h-4 w-4" /></Link>
                        <Link to={`/employer/jobs/${v.vacancyId}/edit`} className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E293B] hover:text-brand-600 dark:hover:text-brand-400"><Edit className="h-4 w-4" /></Link>
                        {v.statusName === 'Draft' && <button type="button" onClick={() => handlePublish(v.vacancyId)} className="rounded-lg p-1.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60"><CheckCircle2 className="h-4 w-4" /></button>}
                        {v.effectiveStatus === 'Published' && <button type="button" onClick={() => handleClose(v.vacancyId)} className="rounded-lg p-1.5 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/60"><Lock className="h-4 w-4" /></button>}
                        <button type="button" onClick={() => setDeleteTarget(v)} className="rounded-lg p-1.5 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60"><Trash2 className="h-4 w-4" /></button>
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
      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} loading={busy} title="Delete or archive vacancy?" message={`"${deleteTarget?.jobTitle}" will be removed.`} confirmLabel="Confirm Delete" />
    </div>
  );
}
