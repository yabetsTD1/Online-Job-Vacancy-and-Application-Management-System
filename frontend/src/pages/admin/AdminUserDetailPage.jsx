import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, Calendar, Building2, Activity } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Breadcrumbs, ConfirmDialog, LoadingSpinner, StatusBadge, formatDate, formatDateTime } from '../../components/UI';

export default function AdminUserDetailPage() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { const { data } = await api.get(`/admin/users/${id}`); setDetail(data); }
    catch (err) { toast.error(getApiErrorMessage(err)); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async () => {
    setUpdating(true);
    const nextStatus = detail.accountStatus === 'Active' ? 'Disabled' : 'Active';
    try { await api.patch(`/admin/users/${id}/status`, { accountStatus: nextStatus }); toast.success(`Account set to ${nextStatus}.`); setConfirmOpen(false); load(); }
    catch (err) { toast.error(getApiErrorMessage(err)); }
    finally { setUpdating(false); }
  };

  if (loading) return <LoadingSpinner label="Loading user details..." />;
  if (!detail) return <p className="text-sm text-red-600 dark:text-red-400">User not found.</p>;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Users', to: '/admin/users' }, { label: detail.fullName }]} />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-xl font-bold text-white">{detail.firstName[0]}</div>
          <div>
            <div className="flex items-center gap-2"><h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">{detail.fullName}</h1><StatusBadge status={detail.role} /><StatusBadge status={detail.accountStatus} /></div>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{detail.email}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/users" className="btn-secondary text-xs"><ArrowLeft className="h-3.5 w-3.5" /> Back</Link>
          {detail.userId !== currentUser?.userId && (
            <button type="button" onClick={() => setConfirmOpen(true)} className={detail.accountStatus === 'Active' ? 'btn-danger text-xs' : 'btn-primary text-xs'}>
              {detail.accountStatus === 'Active' ? 'Disable Account' : 'Enable Account'}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-5 space-y-3 text-sm">
          <h2 className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">Account Information</h2>
          <p className="flex items-center gap-2 text-[#475569] dark:text-[#CBD5E1]"><Mail className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {detail.email}</p>
          <p className="flex items-center gap-2 text-[#475569] dark:text-[#CBD5E1]"><Phone className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {detail.phoneNumber || 'Not provided'}</p>
          <p className="flex items-center gap-2 text-[#475569] dark:text-[#CBD5E1]"><Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500" /> Registered {formatDate(detail.createdAt)}</p>
          <div className="border-t border-slate-100 dark:border-[#1E293B] pt-3 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#0B1220] p-3"><p className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">{detail.vacancyCount}</p><p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Vacancies</p></div>
            <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#0B1220] p-3"><p className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">{detail.applicationCount}</p><p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Applications</p></div>
          </div>
          {detail.employerProfile && (
            <div className="border-t border-slate-100 dark:border-[#1E293B] pt-3">
              <h3 className="flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F1F5F9]"><Building2 className="h-4 w-4 text-brand-600 dark:text-brand-400" /> {detail.employerProfile.organizationName}</h3>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">{detail.employerProfile.industry}</p>
              <p className="mt-1 text-xs text-[#475569] dark:text-[#CBD5E1]">{detail.employerProfile.organizationDescription}</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-5 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]"><Activity className="h-4.5 w-4.5 text-brand-600 dark:text-brand-400" /> Recent Audit Logs</h2>
          {detail.recentLogs.length === 0 ? <p className="mt-4 text-sm text-[#64748B] dark:text-[#94A3B8]">No activity recorded yet.</p> : (
            <div className="mt-4 space-y-2.5">
              {detail.recentLogs.map((l) => (
                <div key={l.auditLogId} className="rounded-lg border border-slate-100 dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] p-3">
                  <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-brand-700 dark:text-brand-300">{l.actionType}</span><span className="text-xs text-[#94A3B8] dark:text-[#64748B]">{formatDateTime(l.createdAt)}</span></div>
                  <p className="mt-1 text-sm text-[#475569] dark:text-[#CBD5E1]">{l.actionDetails}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={toggleStatus} loading={updating} variant={detail.accountStatus === 'Active' ? 'danger' : 'primary'} title="Update account status?" message={`Change ${detail.fullName}'s account status to ${detail.accountStatus === 'Active' ? 'Disabled' : 'Active'}?`} confirmLabel="Confirm" />
    </div>
  );
}
