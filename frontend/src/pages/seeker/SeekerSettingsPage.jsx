import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Breadcrumbs, LoadingSpinner } from '../../components/UI';

const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'];

export default function SeekerSettingsPage() {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    dateOfBirth: '',
    gender: '',
    address: '',
    education: '',
    experienceYears: '',
    professionalSummary: '',
  });

  useEffect(() => {
    api.get('/seeker/profile')
      .then(({ data }) => {
        setForm({
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          email: data.email || '',
          phoneNumber: data.phoneNumber || '',
          dateOfBirth: data.dateOfBirth || '',
          gender: data.gender || '',
          address: data.address || '',
          education: data.education || '',
          experienceYears: data.experienceYears ?? '',
          professionalSummary: data.professionalSummary || '',
        });
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const exp = form.experienceYears === '' ? null : Number(form.experienceYears);
    if (exp !== null && (isNaN(exp) || exp < 0 || exp > 60)) {
      toast.error('Experience years must be between 0 and 60.');
      return;
    }

    setSaving(true);
    try {
      await api.put('/seeker/profile', {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phoneNumber: form.phoneNumber.trim() || null,
        dateOfBirth: form.dateOfBirth || null,
        gender: form.gender || null,
        address: form.address.trim() || null,
        education: form.education.trim() || null,
        experienceYears: exp,
        professionalSummary: form.professionalSummary.trim() || null,
      });
      await refreshUser();
      toast.success('Account settings saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading settings..." />;
  const u = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/seeker/dashboard' }, { label: 'Account Settings' }]} />
      <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Edit account settings</h1>

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:col-span-2 space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-[#1E293B] pb-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-sm font-bold text-brand-600 dark:text-brand-400">
              {form.firstName?.[0]?.toUpperCase() || 'A'}
            </span>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">General information</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label-text">First name *</label><input value={form.firstName} onChange={(e) => u('firstName', e.target.value)} className="input-field" required /></div>
            <div><label className="label-text">Last name *</label><input value={form.lastName} onChange={(e) => u('lastName', e.target.value)} className="input-field" required /></div>
            <div><label className="label-text">Email address *</label><input value={form.email} disabled className="input-field" /></div>
            <div><label className="label-text">Phone number</label><input value={form.phoneNumber} onChange={(e) => u('phoneNumber', e.target.value)} className="input-field" placeholder="+1 555 0100" /></div>
            <div><label className="label-text">Date of birth</label><input type="date" value={form.dateOfBirth} onChange={(e) => u('dateOfBirth', e.target.value)} className="input-field" /></div>
            <div>
              <label className="label-text">Gender</label>
              <select value={form.gender} onChange={(e) => u('gender', e.target.value)} className="input-field">
                <option value="">Select gender</option>
                {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div><label className="label-text">Address</label><input value={form.address} onChange={(e) => u('address', e.target.value)} className="input-field" placeholder="City, Country / Street address" /></div>
            <div><label className="label-text">Education</label><input value={form.education} onChange={(e) => u('education', e.target.value)} className="input-field" placeholder="e.g., B.Sc. Computer Science" /></div>
            <div><label className="label-text">Experience Years</label><input type="number" step="0.5" min={0} max={60} value={form.experienceYears} onChange={(e) => u('experienceYears', e.target.value)} className="input-field" placeholder="e.g., 3.5" /></div>
          </div>

          <div>
            <label className="label-text">Professional summary</label>
            <textarea rows={4} value={form.professionalSummary} onChange={(e) => u('professionalSummary', e.target.value)} className="input-field" />
          </div>
        </div>

        <div className="h-fit rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-brand-600 dark:text-brand-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Save changes</h3>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">Updates apply immediately to your profile and future job applications.</p>
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full rounded-xl">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save changes
          </button>
          <button type="button" onClick={() => navigate('/seeker/dashboard')} className="btn-secondary w-full rounded-xl">Cancel</button>
        </div>
      </form>
    </div>
  );
}
