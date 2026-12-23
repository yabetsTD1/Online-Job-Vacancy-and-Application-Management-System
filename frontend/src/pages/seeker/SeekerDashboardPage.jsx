import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, FileText, Clock, Star, Search, Upload, ClipboardList, Plus } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import JobCard from '../../components/JobCard';
import { Breadcrumbs, LoadingSpinner, QuickActionCard, StatCard, StatusBadge, formatDate } from '../../components/UI';

function ProfileStrengthRing({ percent }) {
  const r = 42;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, percent)) / 100) * circ;
  return (
    <div className="relative flex h-28 w-28 items-center justify-center">
      <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#E2E8F0" strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="#1D5BFF" strokeWidth="9" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset} className="transition-all duration-500" />
      </svg>
      <span className="absolute text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">{percent}%</span>
    </div>
  );
}

export default function SeekerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/seeker/dashboard').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;
  if (!data) return <p className="text-sm text-red-600 dark:text-red-400">Unable to load dashboard.</p>;

  const strength =
    (data.isProfileComplete ? 45 : 20) +
    (data.hasCv ? 35 : 0) +
    (data.documentCount > 1 ? 10 : 0) +
    (data.totalApplications > 0 ? 10 : 0);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard' }]} />

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Good morning, {user?.firstName}!</h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Here’s what’s happening with your job search today.</p>
        </div>
        <Link to="/seeker/jobs" className="btn-primary rounded-xl"><Plus className="h-4 w-4" /> Browse jobs</Link>
      </div>

      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">Quick actions</p>
        <div className="grid gap-4 md:grid-cols-3">
          <QuickActionCard to="/seeker/jobs" icon={Search} title="Browse jobs" subtitle={`${data.availableOpportunities} active openings`} />
          <QuickActionCard to="/seeker/documents" icon={Upload} title="Upload CV" subtitle={data.hasCv ? 'CV ready' : 'PDF or DOCX required'} />
          <QuickActionCard to="/seeker/applications" icon={ClipboardList} title="Applications" subtitle={`${data.totalApplications} submitted`} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Applications" value={data.totalApplications} trend="All submitted roles" icon={FileText} accent="blue" />
        <StatCard title="Submitted" value={data.submittedApplications} trend="Awaiting initial review" icon={Briefcase} accent="blue" />
        <StatCard title="Under Review" value={data.underReviewApplications} trend="Being evaluated" icon={Clock} accent="amber" />
        <StatCard title="Shortlisted" value={data.shortlistedApplications} trend={`${data.acceptedApplications} accepted`} icon={Star} accent="violet" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Recent applications</h2>
            <Link to="/seeker/applications" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">View all</Link>
          </div>
          {data.recentApplications.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">No applications submitted yet.</p>
              <Link to="/seeker/jobs" className="btn-primary mt-4 text-xs">Explore vacancies</Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  <tr>
                    <th className="rounded-l-lg px-4 py-2.5">Position</th>
                    <th className="px-4 py-2.5">Employer</th>
                    <th className="px-4 py-2.5">Applied</th>
                    <th className="rounded-r-lg px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                  {data.recentApplications.map((a) => (
                    <tr key={a.applicationId} className="hover:bg-slate-50/70 dark:hover:bg-[#0F172A]/70">
                      <td className="px-4 py-3 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        <Link to={`/seeker/applications/${a.applicationId}`} className="hover:text-brand-600 dark:hover:text-brand-400">{a.jobTitle}</Link>
                      </td>
                      <td className="px-4 py-3 text-[#64748B] dark:text-[#94A3B8]">{a.organizationName}</td>
                      <td className="px-4 py-3 text-xs text-[#64748B] dark:text-[#94A3B8]">{formatDate(a.appliedAt)}</td>
                      <td className="px-4 py-3 text-right"><StatusBadge status={a.statusName} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex flex-col items-center justify-between rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 text-center shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <h2 className="self-start text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Profile strength</h2>
          <div className="my-4"><ProfileStrengthRing percent={Math.min(100, strength)} /></div>
          <div>
            <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{strength >= 90 ? 'Profile looking great!' : 'You’re almost there'}</p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {!data.hasCv ? 'Upload your CV to start applying.' : !data.isProfileComplete ? 'Add your phone and address in Account Settings.' : 'Keep your profile and CV up to date.'}
            </p>
          </div>
          <Link to={!data.hasCv ? '/seeker/documents' : '/seeker/settings'} className="btn-secondary mt-5 w-full rounded-xl font-semibold">
            {!data.hasCv ? 'Upload CV' : 'Complete profile'}
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Relevant vacancies</h2>
          <Link to="/seeker/jobs" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">See all</Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {data.latestJobs.slice(0, 3).map((job) => <JobCard key={job.vacancyId} job={job} detailsPrefix="/seeker/jobs" compact />)}
        </div>
      </div>
    </div>
  );
}
