import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Send, Loader2, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { Breadcrumbs, LoadingSpinner, OrgAvatar, formatDate } from '../../components/UI';

export default function SeekerApplyPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cvId, setCvId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([api.get(`/jobs/${id}`), api.get('/seeker/documents')])
      .then(([jobRes, docsRes]) => {
        setJob(jobRes.data);
        const list = docsRes.data || [];
        setDocs(list);
        const latestCv = list.find((d) => d.documentType === 'CV');
        if (latestCv) setCvId(String(latestCv.documentId));
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const cvDocs = docs.filter((d) => d.documentType === 'CV');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!cvId) { toast.error('Please upload and select a CV document first.'); return; }
    setSubmitting(true);
    try {
      const { data } = await api.post(`/jobs/${id}/apply`, {
        cvDocumentId: Number(cvId),
        coverLetter: coverLetter.trim() || null,
      });
      toast.success('Application submitted successfully!');
      navigate(`/seeker/applications/${data.applicationId}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Preparing application form..." />;
  if (!job) return <p className="text-sm text-red-600">Vacancy not found.</p>;

  return (
    <div className="space-y-6 max-w-3xl">
      <Breadcrumbs items={[{ label: 'Browse Jobs', to: '/seeker/jobs' }, { label: job.jobTitle, to: `/seeker/jobs/${job.vacancyId}` }, { label: 'Apply' }]} />

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 flex items-center gap-4">
        <OrgAvatar name={job.employer.organizationName} logoUrl={job.employer.logoUrl} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-[#0F172A]">{job.jobTitle}</h1>
          <p className="text-sm text-[#64748B]">{job.employer.organizationName} · {job.location} · Due {formatDate(job.applicationDeadline)}</p>
        </div>
      </div>

      {job.hasApplied ? (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#16A34A]" />
          <h2 className="mt-3 text-lg font-bold text-[#0F172A]">Already Applied</h2>
          <p className="mt-1 text-sm text-[#64748B]">You have already submitted an application for this position.</p>
          <Link to="/seeker/applications" className="btn-primary mt-5">View My Applications</Link>
        </div>
      ) : cvDocs.length === 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-amber-900">CV Document Required</h2>
              <p className="mt-1 text-sm text-amber-800">Please upload your CV (PDF or DOCX) before applying for this vacancy.</p>
              <Link to="/seeker/documents" className="btn-primary mt-4 text-xs">Go to My Documents</Link>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-5">
          <div>
            <label className="label-text">Select CV Document *</label>
            <select value={cvId} onChange={(e) => setCvId(e.target.value)} className="input-field" required>
              {cvDocs.map((d) => <option key={d.documentId} value={d.documentId}>{d.originalFileName}</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">Cover Letter <span className="text-slate-400 font-normal">(optional)</span></label>
            <textarea rows={6} value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} placeholder="Explain why you're a great fit..." className="input-field" maxLength={5000} />
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary"><ArrowLeft className="h-4 w-4" /> Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
