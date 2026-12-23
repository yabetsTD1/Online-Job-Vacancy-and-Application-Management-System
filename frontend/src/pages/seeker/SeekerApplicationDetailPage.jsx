import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, downloadAuthorizedFile, getApiErrorMessage } from '../../services/api';
import { Breadcrumbs, LoadingSpinner, StatusBadge, formatDateTime, formatFileSize } from '../../components/UI';

export default function SeekerApplicationDetailPage() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/seeker/applications/${id}`)
      .then((res) => setApp(res.data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading application history..." />;
  if (!app) return <p className="text-sm text-red-600 dark:text-red-400">Application not found.</p>;

  return (
    <div className="space-y-6 max-w-4xl">
      <Breadcrumbs items={[{ label: 'My Applications', to: '/seeker/applications' }, { label: 'Application History' }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Application history</h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">{app.jobTitle} · {app.organizationName}</p>
        </div>
        <Link to="/seeker/applications" className="btn-secondary text-xs"><ArrowLeft className="h-3.5 w-3.5" /> Back</Link>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="space-y-6">
          {app.statusHistory.map((h, idx) => {
            const isCurrent = idx === 0;
            const barClass = isCurrent ? 'border-[#EDE9FE] dark:border-[#5B21B6]/60 bg-[#F5F3FF] dark:bg-[#4C1D95]/50 text-[#6D28D9] dark:text-[#A78BFA]' : 'border-[#DBEAFE] dark:border-[#1E40AF]/60 bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-[#1D4ED8] dark:text-[#60A5FA]';
            return (
              <div key={h.historyId} className="relative flex gap-4">
                {idx < app.statusHistory.length - 1 && <div className="absolute left-[15px] top-8 h-[calc(100%+8px)] w-0.5 bg-slate-200 dark:bg-[#334155]" />}
                <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white shadow-sm"><CheckCircle2 className="h-4.5 w-4.5" /></div>
                <div className="flex-1 pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <StatusBadge status={h.statusName} />
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${barClass}`}>{isCurrent ? 'Current status' : 'Completed'}</span>
                    </div>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">{formatDateTime(h.changedAt)}</span>
                  </div>
                  <p className="mt-2 text-sm text-[#475569] dark:text-[#CBD5E1]">{h.remarks}</p>
                  <p className="mt-0.5 text-xs text-[#94A3B8] dark:text-[#64748B]">Updated by {h.changedByName}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Submitted CV</h2>
          {app.cvDocument ? (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[#263554] p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">{app.cvDocument.originalFileName}</p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{formatFileSize(app.cvDocument.fileSizeBytes)}</p>
              </div>
              <button type="button" onClick={() => downloadAuthorizedFile(`/documents/${app.cvDocument.documentId}/download`, app.cvDocument.originalFileName).catch(() => toast.error('Download failed.'))} className="btn-secondary px-2.5 py-1.5 text-xs"><Download className="h-3.5 w-3.5" /></button>
            </div>
          ) : (
            <p className="mt-3 text-sm text-[#64748B] dark:text-[#94A3B8]">No CV attached.</p>
          )}
        </div>
        {app.coverLetter && (
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Cover letter</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">{app.coverLetter}</p>
          </div>
        )}
      </div>
    </div>
  );
}
