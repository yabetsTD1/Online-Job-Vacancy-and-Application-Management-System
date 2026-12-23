import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Eye, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { Breadcrumbs, EmptyState, LoadingSpinner, Pagination, StatusBadge, formatDate } from '../../components/UI';

const STATUSES = ['Submitted', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected'];

export default function EmployerApplicationsPage() {
  const [searchParams] = useSearchParams();
  const [vacancies, setVacancies] = useState([]);
  const [data, setData] = useState({ items: [], totalCount: 0, page: 1, pageSize: 15, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [vacancyId, setVacancyId] = useState(searchParams.get('vacancyId') || '');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get('/employer/jobs', { params: { pageSize: 100 } }).then((res) => setVacancies(res.data?.items || [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/employer/applications', { params: { vacancyId: vacancyId || undefined, status: status || undefined, q: q.trim() || undefined, page, pageSize: 15 } });
      setData(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [vacancyId, status, q, page]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/employer/dashboard' }, { label: 'Applicants' }]} />
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Applicants</h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Review candidates, download submitted CVs, and record status updates.</p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-4 grid gap-3 md:grid-cols-3">
        <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search candidate..." className="input-field pl-9" /></div>
        <select value={vacancyId} onChange={(e) => { setVacancyId(e.target.value); setPage(1); }} className="input-field"><option value="">All My Vacancies</option>{vacancies.map((v) => <option key={v.vacancyId} value={v.vacancyId}>{v.jobTitle}</option>)}</select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-field"><option value="">All Statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      </div>

      {loading ? <LoadingSpinner label="Loading applicants..." /> : data.items.length === 0 ? (
        <EmptyState icon={FileText} title="No applications found" description="No candidate applications match your filters." />
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                <tr><th className="px-5 py-3">Candidate</th><th className="px-5 py-3">Vacancy</th><th className="px-5 py-3">CV</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Applied</th><th className="px-5 py-3 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {data.items.map((a) => (
                  <tr key={a.applicationId} className="hover:bg-slate-50/70 dark:hover:bg-[#0F172A]/70">
                    <td className="px-5 py-3.5"><p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{a.applicantName}</p><p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{a.applicantEmail}</p></td>
                    <td className="px-5 py-3.5 text-[#475569] dark:text-[#CBD5E1]">{a.jobTitle}</td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{a.hasCv ? 'Attached' : 'None'}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={a.statusName} /></td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{formatDate(a.appliedAt)}</td>
                    <td className="px-5 py-3.5 text-right"><Link to={`/employer/applications/${a.applicationId}`} className="btn-secondary px-3 py-1.5 text-xs"><Eye className="h-3.5 w-3.5" /> Review</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 pb-4"><Pagination page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} pageSize={data.pageSize} onPageChange={setPage} /></div>
        </div>
      )}
    </div>
  );
}
