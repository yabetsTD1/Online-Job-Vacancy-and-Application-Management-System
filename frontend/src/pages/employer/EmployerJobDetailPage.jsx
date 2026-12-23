import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Edit, Users, ArrowLeft, Calendar, MapPin } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { Breadcrumbs, LoadingSpinner, StatusBadge, formatDate } from '../../components/UI';

export default function EmployerJobDetailPage() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/jobs/${id}`).then((res) => setJob(res.data)).catch((err) => setError(getApiErrorMessage(err))).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading vacancy..." />;
  if (error || !job) return <p className="text-sm text-red-600 dark:text-red-400">{error || 'Vacancy not found.'}</p>;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'My Vacancies', to: '/employer/jobs' }, { label: job.jobTitle }]} />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2"><StatusBadge status={job.effectiveStatus} /><span className="rounded-full bg-[#DBEAFE] dark:bg-[#1E40AF]/40 px-2.5 py-0.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">{job.employmentTypeName}</span></div>
          <h1 className="mt-2 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">{job.jobTitle}</h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{job.categoryName}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/employer/jobs" className="btn-secondary text-xs"><ArrowLeft className="h-3.5 w-3.5" /> Back</Link>
          <Link to={`/employer/applications?vacancyId=${job.vacancyId}`} className="btn-secondary text-xs"><Users className="h-3.5 w-3.5" /> Applicants ({job.applicantCount})</Link>
          <Link to={`/employer/jobs/${job.vacancyId}/edit`} className="btn-primary text-xs"><Edit className="h-3.5 w-3.5" /> Edit Vacancy</Link>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 sm:p-8 space-y-5 max-w-4xl">
        <div className="flex flex-wrap gap-5 border-b border-slate-100 dark:border-[#1E293B] pb-4 text-sm text-[#475569] dark:text-[#CBD5E1]">
          <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {job.location}</span>
          <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500" /> Deadline: {formatDate(job.applicationDeadline)}</span>
          <span>{job.numberOfPositions} positions</span>
        </div>
        <section><h2 className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">Description</h2><p className="mt-1.5 whitespace-pre-line text-sm text-[#475569] dark:text-[#CBD5E1]">{job.jobDescription}</p></section>
        <section><h2 className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">Requirements</h2><p className="mt-1.5 whitespace-pre-line text-sm text-[#475569] dark:text-[#CBD5E1]">{job.requirements}</p></section>
      </div>
    </div>
  );
}
