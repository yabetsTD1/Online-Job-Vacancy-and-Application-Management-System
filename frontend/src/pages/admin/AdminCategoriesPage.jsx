import React, { useEffect, useState } from 'react';
import { Tags, Search } from 'lucide-react';
import { api } from '../../services/api';
import { Breadcrumbs, EmptyState, LoadingSpinner } from '../../components/UI';

export default function AdminCategoriesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  useEffect(() => {
    api.get('/categories').then((res) => setItems(res.data || [])).finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((c) =>
    c.categoryName.toLowerCase().includes(q.toLowerCase()) ||
    (c.description || '').toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Job Categories' }]} />
      <div><h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A]">Job Categories</h1><p className="mt-1 text-sm text-[#64748B]">Overview of all 3NF job category lookups and active openings.</p></div>

      {loading ? <LoadingSpinner label="Loading categories..." /> : filtered.length === 0 ? <EmptyState icon={Tags} title="No categories found" description="Try another search query." /> : (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="border-b border-slate-100 p-4"><div className="relative max-w-sm"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search categories..." className="input-field py-2 pl-9 text-xs" /></div></div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-[#F8FAFC] text-xs font-semibold text-[#64748B]"><tr><th className="px-5 py-3">ID</th><th className="px-5 py-3">Category Name</th><th className="px-5 py-3">Description</th><th className="px-5 py-3 text-right">Active Openings</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.categoryId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs text-[#64748B]">#{c.categoryId}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#0F172A]">{c.categoryName}</td>
                    <td className="px-5 py-3.5 text-xs text-[#475569]">{c.description}</td>
                    <td className="px-5 py-3.5 text-right"><span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">{c.activeVacancyCount}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
