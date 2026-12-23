import React, { useEffect, useState } from 'react';
import { Upload, Save, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Breadcrumbs, LoadingSpinner, OrgAvatar } from '../../components/UI';

export default function EmployerProfilePage() {
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    organizationName: '', firstName: '', lastName: '', industry: '',
    organizationDescription: '', organizationAddress: '', websiteUrl: '', organizationPhone: '',
  });
  const [logoUrl, setLogoUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    api.get('/employer/profile').then(({ data }) => {
      setForm({
        organizationName: data.organizationName || '',
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        industry: data.industry || '',
        organizationDescription: data.organizationDescription || '',
        organizationAddress: data.organizationAddress || '',
        websiteUrl: data.websiteUrl || '',
        organizationPhone: data.organizationPhone || '',
      });
      setLogoUrl(data.logoUrl);
    }).catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/employer/profile', {
        ...form,
        websiteUrl: form.websiteUrl.trim() || null,
      });
      setLogoUrl(data.logoUrl);
      await refreshUser();
      toast.success('Organization profile updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    setUploadingLogo(true);
    try {
      const { data } = await api.post('/employer/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setLogoUrl(`${data.logoUrl}?t=${Date.now()}`);
      await refreshUser();
      toast.success('Organization logo uploaded.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUploadingLogo(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading organization profile..." />;
  const u = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/employer/dashboard' }, { label: 'Company Profile' }]} />
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Company Profile</h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Keep your organization details current for prospective candidates.</p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 sm:p-8 max-w-4xl">
        <div className="flex flex-col gap-4 border-b border-slate-100 dark:border-[#1E293B] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <OrgAvatar name={form.organizationName} logoUrl={logoUrl} size="lg" />
            <div>
              <h2 className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{form.organizationName || 'Your Organization'}</h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">PNG, JPG, or WEBP up to 2 MB</p>
            </div>
          </div>
          <label className="btn-secondary cursor-pointer text-xs">
            {uploadingLogo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoChange} className="hidden" />
          </label>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label-text">Organization name *</label><input value={form.organizationName} onChange={(e) => u('organizationName', e.target.value)} className="input-field" required /></div>
            <div><label className="label-text">Industry</label><input value={form.industry} onChange={(e) => u('industry', e.target.value)} className="input-field" /></div>
            <div><label className="label-text">Recruiter first name</label><input value={form.firstName} onChange={(e) => u('firstName', e.target.value)} className="input-field" /></div>
            <div><label className="label-text">Recruiter last name</label><input value={form.lastName} onChange={(e) => u('lastName', e.target.value)} className="input-field" /></div>
            <div><label className="label-text">Website URL</label><input type="url" value={form.websiteUrl} onChange={(e) => u('websiteUrl', e.target.value)} className="input-field" placeholder="https://example.com" /></div>
            <div><label className="label-text">Organization phone</label><input value={form.organizationPhone} onChange={(e) => u('organizationPhone', e.target.value)} className="input-field" /></div>
          </div>
          <div><label className="label-text">Organization address</label><input value={form.organizationAddress} onChange={(e) => u('organizationAddress', e.target.value)} className="input-field" placeholder="Street, City, Country" /></div>
          <div><label className="label-text">Organization description</label><textarea rows={4} value={form.organizationDescription} onChange={(e) => u('organizationDescription', e.target.value)} className="input-field" /></div>
          <div className="flex justify-end border-t border-slate-100 dark:border-[#1E293B] pt-5">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
