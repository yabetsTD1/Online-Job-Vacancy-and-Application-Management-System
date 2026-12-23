import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Briefcase, X } from 'lucide-react';
import { api } from '../services/api';
import JobCard from '../components/JobCard';
import { Breadcrumbs, EmptyState, Pagination, SkeletonCard } from '../components/UI';

export default function JobsListPage({ inDashboard = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [empTypes, setEmpTypes] = useState([]);
  const [result, setResult] = useState({ items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 0 });
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [employmentTypeId, setEmploymentTypeId] = useState(searchParams.get('employmentTypeId') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/employment-types')])
      .then(([c, t]) => {
        setCategories(c.data || []);
        setEmpTypes(t.data || []);
      })
      .catch(() => {});
  }, []);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/jobs', {
        params: {
          q: q.trim() || undefined,
          location: location.trim() || undefined,
          categoryId: categoryId || undefined,
          employmentTypeId: employmentTypeId || undefined,
          sortBy,
          page,
          pageSize: 10,
        },
      });
      setResult(data);
    } catch {
      setResult({ items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  }, [q, location, categoryId, employmentTypeId, sortBy, page]);

  useEffect(() => {
    fetchJobs();
    const next = new URLSearchParams();
    if (q.trim()) next.set('q', q.trim());
    if (location.trim()) next.set('location', location.trim());
    if (categoryId) next.set('categoryId', categoryId);
    if (employmentTypeId) next.set('employmentTypeId', employmentTypeId);
    if (sortBy !== 'newest') next.set('sortBy', sortBy);
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [fetchJobs, q, location, categoryId, employmentTypeId, sortBy, page, setSearchParams]);

  const clearFilters = () => {
    setQ(''); setLocation(''); setCategoryId(''); setEmploymentTypeId(''); setSortBy('newest'); setPage(1);
  };

  const hasFilters = Boolean(q || location || categoryId || employmentTypeId || sortBy !== 'newest');

  return (
    <div className={inDashboard ? 'space-y-6' : 'mx-auto max-w-[1280px] px-4 py-10 sm:px-8 lg:px-12'}>
      {inDashboard && <Breadcrumbs items={[{ label: 'Dashboard', to: '/seeker/dashboard' }, { label: 'Browse Jobs' }]} />}

      <div className={inDashboard ? '' : 'text-center'}>
        <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-brand-600 dark:text-brand-400">YOUR NEXT CHAPTER STARTS HERE</p>
        <h1 className="mt-1.5 text-[30px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9] sm:text-[34px]">Find your next opportunity</h1>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); setPage(1); fetchJobs(); }}
        className="mt-6 grid gap-2 rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-2 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.08)] md:grid-cols-12"
      >
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search job title, keyword, or company" className="h-11 w-full rounded-xl border-0 bg-transparent pl-10 pr-3 text-sm focus:outline-none" />
        </div>
        <select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }} className="h-11 rounded-xl border-slate-200 dark:border-[#263554] bg-transparent px-3 text-sm text-slate-700 dark:text-slate-300 md:col-span-3 md:border-l">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}
        </select>
        <select value={employmentTypeId} onChange={(e) => { setEmploymentTypeId(e.target.value); setPage(1); }} className="h-11 rounded-xl border-slate-200 dark:border-[#263554] bg-transparent px-3 text-sm text-slate-700 dark:text-slate-300 md:col-span-2 md:border-l">
          <option value="">All job types</option>
          {empTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <button type="submit" className="btn-primary h-11 rounded-xl md:col-span-2">Search</button>
      </form>

      <div className="mt-8 grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="h-fit rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">Filters</h2>
            {hasFilters && <button type="button" onClick={clearFilters} className="inline-flex items-center gap-0.5 text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"><X className="h-3 w-3" /> Reset</button>}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">Location</label>
            <input value={location} onChange={(e) => { setLocation(e.target.value); setPage(1); }} placeholder="City or Remote" className="input-field py-2 text-xs" />
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">Employment Type</p>
            <div className="space-y-2">
              {empTypes.map((t) => (
                <label key={t.id} className="flex cursor-pointer items-center gap-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
                  <input type="radio" name="empType" checked={String(employmentTypeId) === String(t.id)} onChange={() => { setEmploymentTypeId(String(t.id)); setPage(1); }} />
                  {t.name}
                </label>
              ))}
              {employmentTypeId && <button type="button" onClick={() => { setEmploymentTypeId(''); setPage(1); }} className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline">Show all types</button>}
            </div>
          </div>
        </aside>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{loading ? 'Loading...' : `${result.totalCount} ${result.totalCount === 1 ? 'opportunity' : 'opportunities'}`}</p>
            <select value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1); }} className="rounded-lg border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#131D31] px-3 py-1.5 text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
              <option value="newest">Newest first</option>
              <option value="deadline">Closing soonest</option>
            </select>
          </div>

          {loading ? (
            <div className="space-y-4">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>
          ) : result.items.length === 0 ? (
            <EmptyState icon={Briefcase} title="No matching opportunities" description="Try clearing filters or searching another keyword." action={hasFilters && <button type="button" onClick={clearFilters} className="btn-primary">Clear filters</button>} />
          ) : (
            <>
              <div className="space-y-4">{result.items.map((job) => <JobCard key={job.vacancyId} job={job} detailsPrefix={inDashboard ? '/seeker/jobs' : '/jobs'} />)}</div>
              <Pagination page={result.page} totalPages={result.totalPages} totalCount={result.totalCount} pageSize={result.pageSize} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
