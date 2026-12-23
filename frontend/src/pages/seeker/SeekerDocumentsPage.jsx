import React, { useCallback, useEffect, useState } from 'react';
import { CloudUpload, FileText, Download, Trash2, Loader2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, downloadAuthorizedFile, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Breadcrumbs, ConfirmDialog, EmptyState, LoadingSpinner, StatusBadge, formatDate, formatFileSize } from '../../components/UI';

const DOC_TYPES = [
  { value: 'CV', label: 'Curriculum Vitae (CV)' },
  { value: 'CoverLetter', label: 'Cover Letter' },
  { value: 'Certificate', label: 'Certificate' },
  { value: 'Other', label: 'Other' },
];

export default function SeekerDocumentsPage() {
  const { refreshUser } = useAuth();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [file, setFile] = useState(null);
  const [docType, setDocType] = useState('CV');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/seeker/documents');
      setDocs(data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) { toast.error('Please choose a PDF or DOCX file.'); return; }
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!['.pdf', '.docx'].includes(ext)) { toast.error('Only PDF and DOCX files are allowed.'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('Maximum file size is 5 MB.'); return; }

    const fd = new FormData();
    fd.append('file', file);
    fd.append('documentType', docType);

    setUploading(true);
    setProgress(0);
    try {
      await api.post('/seeker/documents', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) setProgress(Math.round((evt.loaded / evt.total) * 100));
        },
      });
      toast.success('Document uploaded securely.');
      setFile(null);
      await refreshUser();
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/seeker/documents/${deleteTarget.documentId}`);
      toast.success('Document deleted.');
      setDeleteTarget(null);
      await refreshUser();
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const filtered = docs.filter((d) =>
    d.originalFileName.toLowerCase().includes(search.toLowerCase()) ||
    d.documentType.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/seeker/dashboard' }, { label: 'My Documents' }]} />
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A]">Upload & manage documents</h1>
        <p className="mt-1 text-sm text-[#64748B]">Files are stored privately and shared only with employers you apply to.</p>
      </div>

      <form onSubmit={handleUpload} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#93C5FD] bg-[#F8FBFF] px-6 py-10 text-center transition-colors hover:bg-[#EFF6FF]">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DBEAFE] text-brand-600"><CloudUpload className="h-6 w-6" /></div>
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">{file ? file.name : 'Drop your file here, or click to browse'}</p>
          <p className="mt-1 text-xs text-[#64748B]">PDF or DOCX · Maximum 5 MB</p>
          <input type="file" accept=".pdf,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" />
        </label>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="label-text">Document type</label>
            <select value={docType} onChange={(e) => setDocType(e.target.value)} className="input-field">
              {DOC_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <button type="submit" disabled={uploading} className="btn-primary h-10 rounded-xl px-6">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudUpload className="h-4 w-4" />}
            {uploading ? `Uploading ${progress}%` : 'Upload document'}
          </button>
        </div>
      </form>

      {loading ? (
        <LoadingSpinner label="Loading documents..." />
      ) : docs.length === 0 ? (
        <EmptyState icon={FileText} title="No documents uploaded yet" description="Upload your CV above before applying to vacancies." />
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-sm flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search documents..." className="input-field py-2 pl-9 text-xs" />
            </div>
            <span className="text-xs font-medium text-[#64748B]">{filtered.length} files stored</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-[#F8FAFC] text-xs font-semibold text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">File Name</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Size</th>
                  <th className="px-5 py-3">Uploaded</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((doc) => (
                  <tr key={doc.documentId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-[#0F172A]">{doc.originalFileName}</td>
                    <td className="px-5 py-3.5 text-[#475569]">{doc.documentType}</td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B]">{formatFileSize(doc.fileSizeBytes)}</td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B]">{formatDate(doc.uploadedAt)}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={doc.documentType === 'CV' ? 'Verified' : 'Private'} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button type="button" onClick={() => downloadAuthorizedFile(`/documents/${doc.documentId}/download`, doc.originalFileName).catch(() => toast.error('Download failed.'))} className="btn-secondary px-2.5 py-1.5 text-xs">
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(doc)} className="rounded-lg border border-red-200 px-2.5 py-1.5 text-red-600 hover:bg-red-50">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} loading={deleting} title="Delete document?" message={`Are you sure you want to delete "${deleteTarget?.originalFileName}"?`} confirmLabel="Delete" />
    </div>
  );
}
