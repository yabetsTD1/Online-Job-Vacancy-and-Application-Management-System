import React, { useCallback, useEffect, useState } from 'react';
import { Search, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { Breadcrumbs, EmptyState, LoadingSpinner, Pagination, StatusBadge, formatDate } from '../../components/UI';

const STATUSES = ['Submitted', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected'];

export default function AdminApplicationsPage() {
  const [data, setData] = useState({ items: [], totalCount: 0, page: 1, pageSize: 15, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get('/admin/applications', { params: { q: q.trim() || undefined, status: status || undefined, page, pageSize: 15 } }); setData(res.data); }
    catch (err) { toast.error(getApiErrorMessage(err)); }
    finally { setLoading(false); }
  }, [q, status, page]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Applications' }]} />
      <div><h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Applications</h1><p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">System-wide monitoring of submitted applications.</p></div>

      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 dark:border-[#1E293B] p-4 sm:flex-row">
          <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search applicant, vacancy, or organization..." className="input-field py-2 pl-9 text-xs" /></div>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-field py-2 text-xs sm:w-48"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        </div>

        {loading ? <LoadingSpinner label="Loading applications..." /> : data.items.length === 0 ? <div className="p-6"><EmptyState icon={FileText} title="No applications found" description="Try adjusting your filters." /></div> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]"><tr><th className="px-5 py-3">Vacancy</th><th className="px-5 py-3">Organization</th><th className="px-5 py-3">Applicant</th><th className="px-5 py-3">Applied</th><th className="px-5 py-3 text-right">Status</th></tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                  {data.items.map((a) => (
                    <tr key={a.applicationId} className="hover:bg-slate-50/70 dark:hover:bg-[#0F172A]/70">
                      <td className="px-5 py-3.5 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{a.jobTitle}</td>
                      <td className="px-5 py-3.5 text-[#475569] dark:text-[#CBD5E1]">{a.organizationName}</td>
                      <td className="px-5 py-3.5"><p className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{a.applicantName}</p><p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{a.applicantEmail}</p></td>
                      <td className="px-5 py-3.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{formatDate(a.appliedAt)}</td>
                      <td className="px-5 py-3.5 text-right"><StatusBadge status={a.statusName} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-5 pb-4"><Pagination page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} pageSize={data.pageSize} onPageChange={setPage} /></div>
          </>
        )}
      </div>
    </div>
  );
}
