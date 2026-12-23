import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Building2, UserCheck, Briefcase, Activity, Plus } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from 'recharts';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Breadcrumbs, LoadingSpinner, OrgAvatar, QuickActionCard, StatCard, StatusBadge, formatDate } from '../../components/UI';

const DONUT_COLORS = ['#2563EB', '#7C3AED', '#16A34A', '#DC2626', '#64748B'];

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading platform overview..." />;
  if (!data) return <p className="text-sm text-red-600 dark:text-red-400">Failed to load admin dashboard.</p>;

  const donutData = data.applicationsByStatus.filter((x) => x.count > 0);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard' }]} />
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Good morning, {user?.firstName || 'Admin'}!</h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Platform health, registrations, vacancies, and audit activity.</p>
        </div>
        <Link to="/admin/users" className="btn-primary rounded-xl"><Plus className="h-4 w-4" /> Manage users</Link>
      </div>

      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">Quick actions</p>
        <div className="grid gap-4 md:grid-cols-3">
          <QuickActionCard to="/admin/users" icon={Users} title="Manage users" subtitle={`${data.totalUsers} total accounts`} />
          <QuickActionCard to="/admin/jobs" icon={Briefcase} title="Review vacancies" subtitle={`${data.activeVacancies} active roles`} />
          <QuickActionCard to="/admin/activity-logs" icon={Activity} title="Audit logs" subtitle="Inspect system events" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Users" value={data.totalUsers} trend={`${data.activeUsers} active · ${data.disabledUsers} disabled`} icon={Users} accent="blue" />
        <StatCard title="Employers" value={data.totalEmployers} trend="Registered organizations" icon={Building2} accent="violet" />
        <StatCard title="Job Seekers" value={data.totalSeekers} trend="Registered applicants" icon={UserCheck} accent="green" />
        <StatCard title="Total Vacancies" value={data.totalVacancies} trend={`${data.activeVacancies} active · ${data.closedVacancies} closed`} icon={Briefcase} accent="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:col-span-2">
          <div className="mb-4"><h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Platform activity</h2><p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Applications trend · past 6 months</p></div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyTrend}>
                <defs><linearGradient id="jobConnectBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3B82F6" /><stop offset="100%" stopColor="#1D5BFF" /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="applications" fill="url(#jobConnectBar)" radius={[8, 8, 0, 0]} maxBarSize={44} name="Applications" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Applications by status</h2>
          <div className="relative my-3 h-48">
            {donutData.length === 0 ? <div className="flex h-full items-center justify-center text-xs text-[#64748B] dark:text-[#94A3B8]">No applications yet</div> : (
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
                  <span className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">{data.totalApplications}</span>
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
        <div className="mb-4 flex items-center justify-between"><h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Recent registrations</h2><Link to="/admin/users" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">See all</Link></div>
        <div className="grid gap-4 md:grid-cols-3">
          {data.recentRegistrations.slice(0, 3).map((u) => (
            <Link key={u.userId} to={`/admin/users/${u.userId}`} className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] dark:border-[#263554] p-4 transition-all hover:border-brand-200 dark:hover:border-brand-500/60 hover:shadow-soft">
              <div className="flex items-start gap-3">
                <OrgAvatar name={u.fullName} size="sm" square={false} />
                <div className="min-w-0"><p className="truncate text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{u.fullName}</p><p className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">{u.organizationName || u.email}</p></div>
              </div>
              <div className="mt-3 flex items-center justify-between"><span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{formatDate(u.createdAt)}</span><StatusBadge status={u.role} /></div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
