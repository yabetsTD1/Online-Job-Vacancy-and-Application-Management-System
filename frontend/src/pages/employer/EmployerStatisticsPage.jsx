import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Briefcase, Users, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../../services/api';
import { Breadcrumbs, LoadingSpinner, StatCard } from '../../components/UI';

const COLORS = ['#2563EB', '#4F46E5', '#7C3AED', '#DC2626', '#16A34A'];

export default function EmployerStatisticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/employer/dashboard').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Calculating recruitment statistics..." />;
  if (!data) return null;

  const pieData = data.applicationsByStatus.filter((x) => x.count > 0);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Employer', to: '/employer/dashboard' }, { label: 'Recruitment Statistics' }]} />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Recruitment Statistics</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Live hiring funnel metrics computed from your posted vacancies and candidate applications.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Published Roles" value={data.publishedVacancies} icon={Briefcase} accent="blue" />
        <StatCard title="Total Applicants" value={data.totalApplicants} icon={Users} accent="violet" />
        <StatCard title="Accepted Offers" value={data.acceptedApplicants} icon={CheckCircle2} accent="green" />
        <StatCard title="Rejected" value={data.rejectedApplicants} icon={XCircle} accent="red" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Status Distribution</h2>
          <div className="mt-4 h-72">
            {pieData.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-slate-400 dark:text-slate-500">No applications yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="count" nameKey="label" cx="50%" cy="50%" outerRadius={95} label>
                    {pieData.map((entry, idx) => (
                      <Cell key={entry.label} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Applicants per Vacancy</h2>
          <div className="mt-4 h-72">
            {data.applicantsPerVacancy.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-slate-400 dark:text-slate-500">No vacancies yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.applicantsPerVacancy}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} name="Applicants" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
