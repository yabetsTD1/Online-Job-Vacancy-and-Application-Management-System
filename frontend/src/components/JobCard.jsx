import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Users, Calendar } from 'lucide-react';
import { OrgAvatar, formatDate } from './UI';

export default function JobCard({ job, detailsPrefix = '/jobs', compact = false }) {
  const typeLabel = job.employmentTypeName || job.employmentType;
  const title = job.jobTitle || job.title;
  const jobId = job.vacancyId ?? job.id;
  const posted = job.postedAt || job.publishedAt;
  const pillStyle =
    typeLabel === 'Internship'
      ? 'bg-[#DCFCE7] text-[#15803D]'
      : 'bg-[#DBEAFE] text-[#1D4ED8]';

  if (compact) {
    return (
      <Link
        to={`${detailsPrefix}/${jobId}`}
        className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 transition-all hover:border-brand-200 hover:shadow-soft"
      >
        <div className="flex items-start gap-3">
          <OrgAvatar name={job.organizationName} logoUrl={job.organizationLogoUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-[#0F172A] group-hover:text-brand-600">{title}</h3>
            <p className="truncate text-xs text-[#64748B]">{job.organizationName}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="truncate text-xs text-[#64748B]">{job.location}</span>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${pillStyle}`}>{typeLabel}</span>
        </div>
      </Link>
    );
  }

  return (
    <article className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-150 hover:border-brand-200 hover:shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3.5">
          <OrgAvatar name={job.organizationName} logoUrl={job.organizationLogoUrl} />
          <div className="min-w-0">
            <h3 className="truncate text-[17px] font-semibold text-[#0F172A]">
              <Link to={`${detailsPrefix}/${jobId}`} className="hover:text-brand-600">{title}</Link>
            </h3>
            <p className="truncate text-sm font-medium text-[#64748B]">{job.organizationName}</p>
          </div>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${pillStyle}`}>{typeLabel}</span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#64748B]">
        <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-slate-400" />{job.location}</span>
        <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-slate-400" />{job.numberOfPositions} {job.numberOfPositions === 1 ? 'position' : 'positions'}</span>
        {posted && <span className="inline-flex items-center gap-1.5">Posted {formatDate(posted)}</span>}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#64748B]">
          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 font-semibold text-[#1D4ED8]">{job.categoryName}</span>
          <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5 text-slate-400" />Closes {formatDate(job.applicationDeadline)}</span>
        </div>
        <Link to={`${detailsPrefix}/${jobId}`} className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#0F172A] hover:bg-slate-50">
          View details
        </Link>
      </div>
    </article>
  );
}
