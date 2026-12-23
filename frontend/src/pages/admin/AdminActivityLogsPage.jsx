import React, { useCallback, useEffect, useState } from 'react';
import { Search, Activity } from 'lucide-react';
import { api } from '../../services/api';
import { Breadcrumbs, EmptyState, LoadingSpinner, Pagination, StatusBadge, formatDateTime } from '../../components/UI';

export default function AdminActivityLogsPage() {
  const [data, setData] = useState({ items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get('/admin/activity-logs', { params: { q: q.trim() || undefined, page, pageSize: 20 } }); setData(res.data); }
    finally { setLoading(false); }
  }, [q, page]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Audit Logs' }]} />
      <div><h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A]">Audit Logs</h1><p className="mt-1 text-sm text-[#64748B]">Chronological record of system operations, logins, vacancies, and admin actions.</p></div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4"><div className="relative max-w-md"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Filter by action, entity, or details..." className="input-field pl-9" /></div></div>

      {loading ? <LoadingSpinner label="Loading audit logs..." /> : data.items.length === 0 ? <EmptyState icon={Activity} title="No audit logs found" description="No recorded events match your filter." /> : (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-[#F8FAFC] text-xs font-semibold text-[#64748B]"><tr><th className="px-5 py-3">Action Type</th><th className="px-5 py-3">User</th><th className="px-5 py-3">Details</th><th className="px-5 py-3">Entity</th><th className="px-5 py-3">Timestamp</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((l) => (
                  <tr key={l.auditLogId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5"><span className="rounded-md bg-[#EFF6FF] px-2 py-1 text-xs font-semibold text-[#1D4ED8]">{l.actionType}</span></td>
                    <td className="px-5 py-3.5"><p className="font-medium text-[#0F172A]">{l.userName}</p>{l.userRole && <StatusBadge status={l.userRole} className="mt-0.5 text-[10px]" />}</td>
                    <td className="px-5 py-3.5 text-[#475569]">{l.actionDetails}</td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B]">{l.entityName}{l.entityId ? ` #${l.entityId}` : ''}</td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B] whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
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
