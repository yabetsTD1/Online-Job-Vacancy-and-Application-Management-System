import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, FileText, Users, CheckCircle2, PlusCircle, Building2, Plus } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Breadcrumbs, LoadingSpinner, OrgAvatar, QuickActionCard, StatCard, StatusBadge, formatDate } from '../../components/UI';

const DONUT_COLORS = ['#2563EB', '#7C3AED', '#16A34A', '#DC2626', '#64748B'];

export default function EmployerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/employer/dashboard').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading employer dashboard..." />;
  if (!data) return <p className="text-sm text-red-600 dark:text-red-400">Unable to load dashboard statistics.</p>;

  const donutData = data.applicationsByStatus.filter((x) => x.count > 0);
  const greetingName = user?.organizationName?.split(/\s+/)[0] || user?.firstName || 'Team';

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard' }]} />
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Good morning, {greetingName}!</h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Overview of your vacancies, incoming applicants, and hiring pipeline.</p>
        </div>
        <Link to="/employer/jobs/new" className="btn-primary rounded-xl"><Plus className="h-4 w-4" /> Create vacancy</Link>
      </div>

      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">Quick actions</p>
        <div className="grid gap-4 md:grid-cols-3">
          <QuickActionCard to="/employer/jobs/new" icon={PlusCircle} title="Create vacancy" subtitle="Publish a new open role" />
          <QuickActionCard to="/employer/applications" icon={Users} title="Review applicants" subtitle={`${data.pendingApplications} awaiting review`} />
          <QuickActionCard to="/employer/profile" icon={Building2} title="Company profile" subtitle="Update branding & details" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Vacancies" value={data.totalVacancies} trend={`${data.closedVacancies} closed`} icon={Briefcase} accent="blue" />
        <StatCard title="Published" value={data.publishedVacancies} trend="Accepting applications" icon={CheckCircle2} accent="green" />
        <StatCard title="Draft Vacancies" value={data.draftVacancies} trend="Ready to publish" icon={FileText} accent="amber" />
        <StatCard title="Total Applicants" value={data.totalApplicants} trend={`${data.shortlistedApplicants} shortlisted`} icon={Users} accent="violet" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Vacancy performance</h2>
            <Link to="/employer/jobs" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">Manage all</Link>
          </div>
          {data.recentVacancies.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">No vacancies posted yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  <tr>
                    <th className="rounded-l-lg px-4 py-2.5">Vacancy</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Applicants</th>
                    <th className="rounded-r-lg px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                  {data.recentVacancies.map((v) => (
                    <tr key={v.vacancyId} className="hover:bg-slate-50/70 dark:hover:bg-[#0F172A]/70">
                      <td className="px-4 py-3 font-semibold text-[#0F172A] dark:text-[#F1F5F9]"><Link to={`/employer/jobs/${v.vacancyId}`} className="hover:text-brand-600 dark:hover:text-brand-400">{v.jobTitle}</Link></td>
                      <td className="px-4 py-3 text-xs text-[#64748B] dark:text-[#94A3B8]">{v.categoryName}</td>
                      <td className="px-4 py-3 font-medium text-[#0F172A] dark:text-[#F1F5F9]">{v.applicantCount}</td>
                      <td className="px-4 py-3 text-right"><StatusBadge status={v.effectiveStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Applications by status</h2>
          <div className="relative my-3 h-48">
            {donutData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#64748B] dark:text-[#94A3B8]">No applications yet</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={donutData} dataKey="count" nameKey="label" cx="50%" cy="50%" innerRadius={52} outerRadius={78} paddingAngle={2}>
                      {donutData.map((entry, idx) => <Cell key={entry.label} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">{data.totalApplicants}</span>
                  <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">Total</span>
                </div>
              </>
            )}
          </div>
          <div className="mt-auto space-y-1.5 text-xs">
            {data.applicationsByStatus.map((s, idx) => (
              <div key={s.label} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#475569] dark:text-[#CBD5E1]"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }} />{s.label}</span>
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{s.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Recent applicants</h2>
          <Link to="/employer/applications" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">See all</Link>
        </div>
        {data.recentApplications.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">No applicants received yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {data.recentApplications.slice(0, 3).map((a) => (
              <Link key={a.applicationId} to={`/employer/applications/${a.applicationId}`} className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] dark:border-[#263554] p-4 transition-all hover:border-brand-200 dark:hover:border-brand-500/60 hover:shadow-soft">
                <div className="flex items-start gap-3">
                  <OrgAvatar name={a.applicantName} size="sm" square={false} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{a.applicantName}</p>
                    <p className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">{a.jobTitle}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{formatDate(a.appliedAt)}</span>
                  <StatusBadge status={a.statusName} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
