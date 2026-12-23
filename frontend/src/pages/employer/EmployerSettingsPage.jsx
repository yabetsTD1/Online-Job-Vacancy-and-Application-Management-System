import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Breadcrumbs, LoadingSpinner } from '../../components/UI';

export default function EmployerSettingsPage() {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    organizationName: '', firstName: '', lastName: '', email: '',
    industry: '', organizationDescription: '', websiteUrl: '', organizationPhone: '', organizationAddress: '',
  });

  useEffect(() => {
    api.get('/employer/profile').then(({ data }) => {
      setForm({
        organizationName: data.organizationName || '',
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        email: data.email || '',
        industry: data.industry || '',
        organizationDescription: data.organizationDescription || '',
        websiteUrl: data.websiteUrl || '',
        organizationPhone: data.organizationPhone || '',
        organizationAddress: data.organizationAddress || '',
      });
    }).catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/employer/profile', {
        organizationName: form.organizationName.trim(),
        firstName: form.firstName.trim() || null,
        lastName: form.lastName.trim() || null,
        industry: form.industry.trim() || null,
        organizationDescription: form.organizationDescription.trim() || null,
        websiteUrl: form.websiteUrl.trim() || null,
        organizationPhone: form.organizationPhone.trim() || null,
        organizationAddress: form.organizationAddress.trim() || null,
      });
      await refreshUser();
      toast.success('Account settings saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading account settings..." />;
  const u = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/employer/dashboard' }, { label: 'Account Settings' }]} />
      <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Edit account settings</h1>

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:col-span-2 space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-[#1E293B] pb-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-sm font-bold text-brand-600 dark:text-brand-400">{form.organizationName?.[0]?.toUpperCase() || 'E'}</span>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">General information</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label-text">Organization name *</label><input value={form.organizationName} onChange={(e) => u('organizationName', e.target.value)} className="input-field" required /></div>
            <div><label className="label-text">Recruiter first name</label><input value={form.firstName} onChange={(e) => u('firstName', e.target.value)} className="input-field" /></div>
            <div><label className="label-text">Recruiter last name</label><input value={form.lastName} onChange={(e) => u('lastName', e.target.value)} className="input-field" /></div>
            <div><label className="label-text">Login email address</label><input value={form.email} disabled className="input-field" /></div>
            <div><label className="label-text">Industry</label><input value={form.industry} onChange={(e) => u('industry', e.target.value)} className="input-field" /></div>
            <div><label className="label-text">Organization phone</label><input value={form.organizationPhone} onChange={(e) => u('organizationPhone', e.target.value)} className="input-field" /></div>
            <div><label className="label-text">Website URL</label><input type="url" value={form.websiteUrl} onChange={(e) => u('websiteUrl', e.target.value)} className="input-field" placeholder="https://example.com" /></div>
            <div className="sm:col-span-2"><label className="label-text">Organization address</label><input value={form.organizationAddress} onChange={(e) => u('organizationAddress', e.target.value)} className="input-field" /></div>
          </div>
          <div><label className="label-text">Organization description</label><textarea rows={4} value={form.organizationDescription} onChange={(e) => u('organizationDescription', e.target.value)} className="input-field" /></div>
        </div>

        <div className="h-fit rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-brand-600 dark:text-brand-400"><ShieldCheck className="h-5 w-5" /></div>
          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Save changes</h3>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">Updates apply immediately to your employer account and public job listings.</p>
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full rounded-xl">{saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes</button>
          <button type="button" onClick={() => navigate('/employer/dashboard')} className="btn-secondary w-full rounded-xl">Cancel</button>
        </div>
      </form>
    </div>
  );
}
