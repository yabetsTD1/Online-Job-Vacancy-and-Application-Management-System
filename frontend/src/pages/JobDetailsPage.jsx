import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapPin, ArrowRight, ArrowLeft, CheckCircle2, Globe, Phone } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Breadcrumbs, LoadingSpinner, OrgAvatar, StatusBadge, formatDate } from '../components/UI';

export default function JobDetailsPage({ inDashboard = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api.get(`/jobs/${id}`)
      .then((res) => setJob(res.data))
      .catch((err) => setError(getApiErrorMessage(err, 'Job vacancy not found.')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading job details..." />;
  if (error || !job) {
    return (
      <div className="py-16 text-center">
        <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">Vacancy unavailable</h2>
        <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">{error}</p>
        <button type="button" onClick={() => navigate(-1)} className="btn-secondary mt-5"><ArrowLeft className="h-4 w-4" /> Go back</button>
      </div>
    );
  }

  const deadlinePassed = new Date(`${job.applicationDeadline}T23:59:59Z`) < new Date();
  const canApply = job.effectiveStatus === 'Published' && !deadlinePassed;

  return (
    <div className={inDashboard ? '' : 'mx-auto max-w-[1280px] px-4 py-10 sm:px-8 lg:px-12'}>
      <Breadcrumbs items={[{ label: 'Jobs', to: inDashboard ? '/seeker/jobs' : '/jobs' }, { label: job.jobTitle }]} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-start gap-4">
              <OrgAvatar name={job.employer.organizationName} logoUrl={job.employer.logoUrl} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={canApply ? 'Actively hiring' : job.effectiveStatus} />
                  <span className="rounded-full bg-[#DBEAFE] dark:bg-[#1E40AF]/40 px-3 py-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">{job.employmentTypeName}</span>
                </div>
                <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] sm:text-3xl">{job.jobTitle}</h1>
                <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">{job.employer.organizationName} · {job.location} · Posted {formatDate(job.postedAt)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-6 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
            <section><h2 className="mb-2 text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">About the role</h2><p className="whitespace-pre-line">{job.jobDescription}</p></section>
            <section><h2 className="mb-2 text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">Requirements</h2><p className="whitespace-pre-line">{job.requirements}</p></section>
          </div>
        </div>

        <div className="space-y-6">
          <div className="sticky top-24 rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
            {job.hasApplied ? (
              <div className="rounded-xl bg-[#ECFDF5] dark:bg-[#065F46]/50 p-4 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-[#16A34A] dark:text-[#4ADE80]" />
                <p className="mt-2 text-sm font-semibold text-[#15803D] dark:text-[#4ADE80]">Application submitted</p>
                <Link to="/seeker/applications" className="btn-secondary mt-3 w-full text-xs">View status history</Link>
              </div>
            ) : !canApply ? (
              <div className="rounded-xl bg-[#FEE2E2] dark:bg-[#991B1B]/50 p-4 text-sm font-medium text-[#DC2626] dark:text-[#F87171]">This vacancy is closed for new applications.</div>
            ) : !isAuthenticated ? (
              <Link to="/login" state={{ from: { pathname: `/seeker/apply/${job.vacancyId}` } }} className="btn-primary h-11 w-full rounded-xl">
                Apply for this role <ArrowRight className="h-4 w-4" />
              </Link>
            ) : user?.role === 'JobSeeker' ? (
              <Link to={`/seeker/apply/${job.vacancyId}`} className="btn-primary h-11 w-full rounded-xl">
                Apply for this role <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <div className="rounded-xl bg-slate-100 dark:bg-[#1E293B] p-3 text-xs text-slate-600 dark:text-slate-400">Signed in as <strong>{user?.role}</strong>. Only Job Seeker accounts can apply.</div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-[#1E293B] text-sm">
              <div className="flex justify-between py-2.5"><span className="text-[#64748B] dark:text-[#94A3B8]">Application deadline</span><span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{formatDate(job.applicationDeadline)}</span></div>
              <div className="flex justify-between py-2.5"><span className="text-[#64748B] dark:text-[#94A3B8]">Open positions</span><span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{job.numberOfPositions}</span></div>
              <div className="flex justify-between py-2.5"><span className="text-[#64748B] dark:text-[#94A3B8]">Category</span><span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{job.categoryName}</span></div>
              <div className="flex justify-between py-2.5"><span className="text-[#64748B] dark:text-[#94A3B8]">Applicants</span><span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{job.applicantCount}</span></div>
            </div>

            <div className="border-t border-slate-100 dark:border-[#1E293B] pt-4 text-xs text-[#64748B] dark:text-[#94A3B8] space-y-2">
              <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{job.employer.organizationName}</p>
              {job.employer.industry && <p>{job.employer.industry}</p>}
              {job.employer.organizationAddress && <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {job.employer.organizationAddress}</p>}
              {job.employer.websiteUrl && <a href={job.employer.websiteUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-brand-600 dark:text-brand-400 hover:underline"><Globe className="h-3.5 w-3.5" /> Company website</a>}
              {job.employer.organizationPhone && <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> {job.employer.organizationPhone}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
