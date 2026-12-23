import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, ClipboardList } from 'lucide-react';
import { api } from '../../services/api';
import { Breadcrumbs, EmptyState, LoadingSpinner, OrgAvatar, Pagination, StatusBadge, formatDate } from '../../components/UI';

const STATUSES = ['Submitted', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected'];

export default function SeekerApplicationsPage() {
  const [data, setData] = useState({ items: [], totalCount: 0, page: 1, pageSize: 15, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/seeker/applications', { params: { status: status || undefined, page, pageSize: 15 } });
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/seeker/dashboard' }, { label: 'My Applications' }]} />
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">My Applications</h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Track every submitted application and review employer decisions.</p>
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-field sm:w-48">
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your applications..." />
      ) : data.items.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No applications yet" description="Browse published vacancies and apply to track your progress." action={<Link to="/seeker/jobs" className="btn-primary">Browse Open Jobs</Link>} />
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                <tr>
                  <th className="px-5 py-3">Vacancy</th>
                  <th className="px-5 py-3">Employer</th>
                  <th className="px-5 py-3">Applied</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {data.items.map((a) => (
                  <tr key={a.applicationId} className="hover:bg-slate-50/70 dark:hover:bg-[#0F172A]/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{a.jobTitle}</p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{a.location} · {a.employmentTypeName}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5"><OrgAvatar name={a.organizationName} logoUrl={a.organizationLogoUrl} size="sm" /><span className="text-[#475569] dark:text-[#CBD5E1]">{a.organizationName}</span></div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{formatDate(a.appliedAt)}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={a.statusName} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <Link to={`/seeker/applications/${a.applicationId}`} className="btn-secondary px-3 py-1.5 text-xs"><Eye className="h-3.5 w-3.5" /> Track</Link>
                    </td>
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
