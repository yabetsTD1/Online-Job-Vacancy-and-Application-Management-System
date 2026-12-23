import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Loader2, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { Breadcrumbs, ConfirmDialog, LoadingSpinner } from '../../components/UI';

const STEPS = [
  { num: 1, label: 'Vacancy information' },
  { num: 2, label: 'Classification' },
  { num: 3, label: 'Requirements' },
  { num: 4, label: 'Schedule & review' },
];

export default function EmployerVacancyFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [empTypes, setEmpTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);

  const defaultDeadline = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const [form, setForm] = useState({
    jobTitle: '',
    categoryId: '',
    employmentTypeId: '',
    jobDescription: '',
    requirements: '',
    location: '',
    numberOfPositions: 1,
    applicationDeadline: defaultDeadline,
    status: 'Draft',
  });

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/employment-types')])
      .then(async ([catRes, typeRes]) => {
        setCategories(catRes.data || []);
        setEmpTypes(typeRes.data || []);
        if (isEdit) {
          const { data } = await api.get(`/jobs/${id}`);
          setForm({
            jobTitle: data.jobTitle,
            categoryId: String(data.categoryId),
            employmentTypeId: String(data.employmentTypeId),
            jobDescription: data.jobDescription,
            requirements: data.requirements,
            location: data.location,
            numberOfPositions: data.numberOfPositions,
            applicationDeadline: data.applicationDeadline,
            status: data.statusName,
          });
        } else {
          setForm((prev) => ({
            ...prev,
            categoryId: catRes.data?.[0] ? String(catRes.data[0].categoryId) : '',
            employmentTypeId: typeRes.data?.[0] ? String(typeRes.data[0].id) : '',
          }));
        }
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const u = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const validate = () => {
    if (!form.jobTitle.trim() || !form.location.trim() || form.jobDescription.trim().length < 20) {
      toast.error('Please enter job title, location, and description (min 20 characters).');
      setStep(1); return false;
    }
    if (!form.requirements.trim()) {
      toast.error('Please specify job requirements.');
      setStep(3); return false;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (!form.applicationDeadline || form.applicationDeadline < today) {
      toast.error('Application deadline must be today or a future date.');
      setStep(4); return false;
    }
    return true;
  };

  const submitWithStatus = async (statusOverride) => {
    if (!validate()) return;
    setPublishModalOpen(false);
    setSubmitting(true);
    try {
      const payload = {
        jobTitle: form.jobTitle.trim(),
        categoryId: Number(form.categoryId),
        employmentTypeId: Number(form.employmentTypeId),
        jobDescription: form.jobDescription.trim(),
        requirements: form.requirements.trim(),
        location: form.location.trim(),
        numberOfPositions: Number(form.numberOfPositions) || 1,
        applicationDeadline: form.applicationDeadline,
        status: statusOverride,
      };
      if (isEdit) {
        await api.put(`/jobs/${id}`, payload);
        toast.success('Vacancy updated.');
      } else {
        await api.post('/jobs', payload);
        toast.success(statusOverride === 'Published' ? 'Vacancy published!' : 'Saved as draft.');
      }
      navigate('/employer/jobs');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Preparing vacancy form..." />;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'My Vacancies', to: '/employer/jobs' }, { label: isEdit ? 'Edit Vacancy' : 'Create Vacancy' }]} />
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">{isEdit ? 'Edit vacancy' : 'Create vacancy'}</h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Complete the four steps to publish your opening.</p>
      </div>

      <div className="grid gap-2 rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-2 sm:grid-cols-4">
        {STEPS.map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <button key={s.num} type="button" onClick={() => setStep(s.num)} className={`flex items-center gap-2.5 rounded-xl px-3.5 py-3 text-left text-xs font-semibold ${active ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-brand-700 dark:text-brand-300' : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-slate-50 dark:hover:bg-[#0F172A]'}`}>
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${active ? 'bg-brand-600 text-white' : done ? 'bg-[#DCFCE7] dark:bg-[#166534]/50 text-[#15803D] dark:text-[#4ADE80]' : 'bg-slate-200 dark:bg-[#334155] text-slate-600 dark:text-slate-400'}`}>
                {done ? <Check className="h-3.5 w-3.5" /> : s.num}
              </span>
              <span className="truncate">{s.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 lg:col-span-2 space-y-5">
          {step === 1 && (
            <>
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">01 Basic information</h2>
              <div><label className="label-text">Job title *</label><input value={form.jobTitle} onChange={(e) => u('jobTitle', e.target.value)} className="input-field" placeholder="e.g., Senior Product Designer" required /></div>
              <div><label className="label-text">Location *</label><input value={form.location} onChange={(e) => u('location', e.target.value)} className="input-field" placeholder="San Francisco, CA or Remote" required /></div>
              <div><label className="label-text">Job description *</label><textarea rows={5} value={form.jobDescription} onChange={(e) => u('jobDescription', e.target.value)} className="input-field" placeholder="Describe the role and team (min 20 characters)..." required /></div>
            </>
          )}
          {step === 2 && (
            <>
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">02 Classification</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Job category *</label>
                  <select value={form.categoryId} onChange={(e) => u('categoryId', e.target.value)} className="input-field">
                    {categories.map((c) => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label-text">Employment type *</label>
                  <select value={form.employmentTypeId} onChange={(e) => u('employmentTypeId', e.target.value)} className="input-field">
                    {empTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">03 Requirements</h2>
              <div><label className="label-text">Requirements & qualifications *</label><textarea rows={7} value={form.requirements} onChange={(e) => u('requirements', e.target.value)} className="input-field" placeholder="• Required skills, education, and experience..." required /></div>
            </>
          )}
          {step === 4 && (
            <>
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">04 Schedule & review</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label-text">Number of positions *</label><input type="number" min={1} max={500} value={form.numberOfPositions} onChange={(e) => u('numberOfPositions', e.target.value)} className="input-field" /></div>
                <div><label className="label-text">Application deadline *</label><input type="date" value={form.applicationDeadline} onChange={(e) => u('applicationDeadline', e.target.value)} className="input-field" /></div>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] p-4 text-xs text-[#475569] dark:text-[#CBD5E1] space-y-1">
                <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Summary</p>
                <p><strong>Title:</strong> {form.jobTitle || '—'}</p>
                <p><strong>Location:</strong> {form.location || '—'}</p>
                <p><strong>Deadline:</strong> {form.applicationDeadline}</p>
              </div>
            </>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 dark:border-[#1E293B] pt-4">
            <button type="button" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1} className="btn-secondary">Previous</button>
            {step < 4 && <button type="button" onClick={() => setStep((s) => Math.min(4, s + 1))} className="btn-primary">Next step</button>}
          </div>
        </div>

        <div className="h-fit rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 space-y-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-brand-600 dark:text-brand-400"><ShieldCheck className="h-5 w-5" /></div>
          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Ready to publish?</h3>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">Published vacancies appear in public job search immediately.</p>
          </div>
          <button type="button" disabled={submitting} onClick={() => { if (validate()) setPublishModalOpen(true); }} className="btn-primary w-full rounded-xl">{submitting && <Loader2 className="h-4 w-4 animate-spin" />} Review & publish</button>
          <button type="button" disabled={submitting} onClick={() => submitWithStatus('Draft')} className="btn-secondary w-full rounded-xl">Save as draft</button>
        </div>
      </div>

      <ConfirmDialog open={publishModalOpen} onClose={() => setPublishModalOpen(false)} onConfirm={() => submitWithStatus('Published')} loading={submitting} variant="primary" title="Publish this vacancy?" message={`"${form.jobTitle}" will become visible to job seekers immediately.`} cancelLabel="Continue editing" confirmLabel="Publish vacancy" />
    </div>
  );
}
