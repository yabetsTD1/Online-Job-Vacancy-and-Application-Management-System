import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Mail, Phone, MapPin, GraduationCap, Briefcase, Clock, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, downloadAuthorizedFile, getApiErrorMessage } from '../../services/api';
import { Breadcrumbs, LoadingSpinner, StatusBadge, formatDateTime, formatFileSize } from '../../components/UI';

const DECISIONS = ['Under Review', 'Shortlisted', 'Accepted', 'Rejected'];

export default function EmployerApplicationDetailPage() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [nextStatus, setNextStatus] = useState('Under Review');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/employer/applications/${id}`);
      setApp(data);
      setNextStatus(DECISIONS.includes(data.statusName) ? data.statusName : 'Under Review');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const handleDecision = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/employer/applications/${id}/status`, { status: nextStatus, remarks: remarks.trim() || undefined });
      toast.success(`Application updated to ${nextStatus}.`);
      setRemarks('');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading application..." />;
  if (!app) return <p className="text-sm text-red-600 dark:text-red-400">Application not found.</p>;

  const { applicant } = app;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Applicants', to: '/employer/applications' }, { label: applicant.fullName }]} />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">{applicant.fullName}</h1>
            <StatusBadge status={app.statusName} />
          </div>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Applied for <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{app.jobTitle}</strong> · {formatDateTime(app.appliedAt)}</p>
        </div>
        <Link to="/employer/applications" className="btn-secondary text-xs"><ArrowLeft className="h-3.5 w-3.5" /> Back</Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Candidate Profile</h2>
            <div className="flex flex-wrap gap-4 text-sm text-[#475569] dark:text-[#CBD5E1]">
              <span className="inline-flex items-center gap-1.5"><Mail className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {applicant.email}</span>
              {applicant.phoneNumber && <span className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {applicant.phoneNumber}</span>}
              {applicant.address && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {applicant.address}</span>}
              {applicant.gender && <span className="rounded-full bg-slate-100 dark:bg-[#1E293B] px-2.5 py-0.5 text-xs font-medium">{applicant.gender}</span>}
              {applicant.education && <span className="inline-flex items-center gap-1.5"><GraduationCap className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {applicant.education}</span>}
              {applicant.experienceYears != null && <span className="inline-flex items-center gap-1.5"><Briefcase className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {applicant.experienceYears} yrs exp.</span>}
            </div>
            {applicant.professionalSummary && <p className="text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">{applicant.professionalSummary}</p>}
          </div>

          {app.coverLetter && (
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6">
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Cover Letter</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">{app.coverLetter}</p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Submitted CV</h2>
            {app.cvDocument ? (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[#263554] p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">{app.cvDocument.originalFileName}</p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{formatFileSize(app.cvDocument.fileSizeBytes)}</p>
                </div>
                <button type="button" onClick={() => downloadAuthorizedFile(`/documents/${app.cvDocument.documentId}/download`, app.cvDocument.originalFileName).catch(() => toast.error('Download failed.'))} className="btn-secondary px-2.5 py-1.5 text-xs"><Download className="h-3.5 w-3.5" /> Download</button>
              </div>
            ) : <p className="mt-3 text-sm text-[#64748B] dark:text-[#94A3B8]">No CV attached.</p>}
          </div>

          <form onSubmit={handleDecision} className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Update Status</h2>
            <div><label className="label-text">Decision</label><select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="input-field">{DECISIONS.map((d) => <option key={d}>{d}</option>)}</select></div>
            <div><label className="label-text">Remarks</label><textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Status change note..." className="input-field" /></div>
            <button type="submit" disabled={saving} className="btn-primary w-full">{saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Status Update</button>
          </form>

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]"><Clock className="h-4 w-4 text-brand-600 dark:text-brand-400" /> Status History</h2>
            <div className="mt-4 space-y-3">
              {app.statusHistory.map((h) => (
                <div key={h.historyId} className="border-l-2 border-brand-200 dark:border-brand-500/60 pl-3 text-xs">
                  <div className="flex items-center gap-2"><StatusBadge status={h.statusName} /><span className="text-[#94A3B8] dark:text-[#64748B]">{formatDateTime(h.changedAt)}</span></div>
                  <p className="mt-1 text-[#475569] dark:text-[#CBD5E1]">{h.remarks}</p>
                  <p className="text-[#94A3B8] dark:text-[#64748B]">By {h.changedByName}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
