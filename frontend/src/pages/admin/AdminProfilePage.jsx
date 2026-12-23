import React from 'react';
import { ShieldCheck, Mail, Phone, Calendar } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Breadcrumbs, StatusBadge, formatDate } from '../../components/UI';

export default function AdminProfilePage() {
  const { user } = useAuth();
  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Account Settings' }]} />
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] max-w-2xl p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0F172A] text-2xl font-bold text-white">{user?.firstName?.[0] || 'A'}</div>
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">{user?.fullName}</h1>
            <div className="mt-1 flex items-center gap-2"><StatusBadge status="Administrator" /><StatusBadge status={user?.accountStatus || 'Active'} /></div>
          </div>
        </div>
        <div className="mt-6 space-y-3 border-t border-slate-100 dark:border-[#1E293B] pt-6 text-sm text-[#475569] dark:text-[#CBD5E1]">
          <p className="flex items-center gap-2.5"><Mail className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {user?.email}</p>
          <p className="flex items-center gap-2.5"><Phone className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {user?.phoneNumber || 'Not specified'}</p>
          <p className="flex items-center gap-2.5"><Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500" /> Joined {formatDate(user?.createdAt)}</p>
        </div>
        <div className="mt-6 rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 p-4 text-xs leading-relaxed text-[#1E3A8A] dark:text-[#93C5FD]">
          <p className="flex items-center gap-1.5 font-semibold"><ShieldCheck className="h-4 w-4 text-brand-600 dark:text-brand-400" /> Administrator Security</p>
          <p className="mt-1">Administrator accounts cannot be created via public registration and are initialized via environment variables or .NET user secrets.</p>
        </div>
      </div>
    </div>
  );
}
