import React, { useEffect } from 'react';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  X,
  Loader2,
  Home,
  MoreHorizontal,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '../services/api';

export function BrandLogo({ to = '/', size = 'md', dark = false }) {
  const iconBox = size === 'lg' ? 'h-10 w-10 rounded-xl' : 'h-9 w-9 rounded-[10px]';
  const iconSize = 'h-5 w-5';
  const textSize = size === 'lg' ? 'text-[22px]' : 'text-[18px]';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 focus:outline-none">
      <span
        className={`${iconBox} inline-flex items-center justify-center shadow-sm ${
          dark
            ? 'bg-white text-brand-600'
            : 'bg-brand-600 text-white'
        }`}
      >
        <Briefcase className={iconSize} strokeWidth={2.2} />
      </span>
      <span
        className={`${textSize} font-bold tracking-tight ${
          dark ? 'text-white' : 'text-[#0F172A] dark:text-slate-100'
        }`}
      >
        JobConnect
      </span>
    </Link>
  );
}

const MONOGRAM_COLORS = [
  'bg-[#0F172A] text-white',
  'bg-[#0F766E] text-white',
  'bg-[#7C3AED] text-white',
  'bg-[#2563EB] text-white',
  'bg-[#334155] text-white',
];

export function OrgAvatar({ name = 'Company', logoUrl, size = 'md', square = true }) {
  const dims =
    size === 'lg'
      ? 'h-14 w-14 text-lg'
      : size === 'sm'
      ? 'h-9 w-9 text-xs'
      : 'h-11 w-11 text-sm';

  const shape = square ? 'rounded-xl' : 'rounded-full';
  const resolved = resolveMediaUrl(logoUrl);
  const initial = (name || 'C').trim()[0]?.toUpperCase() || 'J';
  const colorIdx = (name || '').length % MONOGRAM_COLORS.length;

  if (resolved) {
    return (
      <img
        src={resolved}
        alt={name}
        className={`${dims} ${shape} shrink-0 border border-slate-200 bg-white object-cover dark:border-[#263554] dark:bg-[#131D31]`}
      />
    );
  }

  return (
    <div
      className={`${dims} ${shape} ${MONOGRAM_COLORS[colorIdx]} flex shrink-0 items-center justify-center font-bold shadow-sm`}
    >
      {initial}
    </div>
  );
}

const STATUS_STYLES = {
  Published: 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#166534]/50 dark:text-[#4ADE80]',
  Active: 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#166534]/50 dark:text-[#4ADE80]',
  'Actively hiring': 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#166534]/50 dark:text-[#4ADE80]',
  Verified: 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#166534]/50 dark:text-[#4ADE80]',
  Accepted: 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#166534]/50 dark:text-[#4ADE80]',
  Draft: 'bg-[#DBEAFE] text-[#1D4ED8] dark:bg-[#1E40AF]/40 dark:text-[#60A5FA]',
  Private: 'bg-[#DBEAFE] text-[#1D4ED8] dark:bg-[#1E40AF]/40 dark:text-[#60A5FA]',
  Submitted: 'bg-[#DBEAFE] text-[#1D4ED8] dark:bg-[#1E40AF]/40 dark:text-[#60A5FA]',
  'Under Review': 'bg-[#DBEAFE] text-[#1D4ED8] dark:bg-[#1E40AF]/40 dark:text-[#60A5FA]',
  Shortlisted: 'bg-[#EDE9FE] text-[#6D28D9] dark:bg-[#5B21B6]/50 dark:text-[#A78BFA]',
  Closed: 'bg-[#FEE2E2] text-[#DC2626] dark:bg-[#991B1B]/50 dark:text-[#F87171]',
  Disabled: 'bg-[#FEE2E2] text-[#DC2626] dark:bg-[#991B1B]/50 dark:text-[#F87171]',
  Removed: 'bg-[#FEE2E2] text-[#DC2626] dark:bg-[#991B1B]/50 dark:text-[#F87171]',
  Rejected: 'bg-[#FEE2E2] text-[#DC2626] dark:bg-[#991B1B]/50 dark:text-[#F87171]',
  Admin: 'bg-[#0F172A] text-white dark:bg-[#1E293B]',
  Administrator: 'bg-[#0F172A] text-white dark:bg-[#1E293B]',
  Pending: 'bg-[#FEF3C7] text-[#D97706] dark:bg-[#92400E]/50 dark:text-[#FBBF24]',
  Employer: 'bg-[#EDE9FE] text-[#6D28D9] dark:bg-[#5B21B6]/50 dark:text-[#A78BFA]',
  Seeker: 'bg-[#DBEAFE] text-[#1D4ED8] dark:bg-[#1E40AF]/40 dark:text-[#60A5FA]',
  JobSeeker: 'bg-[#DBEAFE] text-[#1D4ED8] dark:bg-[#1E40AF]/40 dark:text-[#60A5FA]',
};

export function StatusBadge({ status, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 dark:bg-[#1E293B] dark:text-slate-300';
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${style} ${className}`}
    >
      {status}
    </span>
  );
}

export function StatCard({ title, value, subtitle, icon: Icon, trend, accent = 'blue' }) {
  const accentMap = {
    blue: 'bg-[#EFF6FF] text-brand-600 dark:bg-[#1E3A8A]/40 dark:text-brand-400',
    green: 'bg-[#ECFDF5] text-[#16A34A] dark:bg-[#065F46]/50 dark:text-[#34D399]',
    amber: 'bg-[#FEF3C7] text-[#D97706] dark:bg-[#92400E]/50 dark:text-[#FBBF24]',
    violet: 'bg-[#EDE9FE] text-[#7C3AED] dark:bg-[#5B21B6]/50 dark:text-[#A78BFA]',
    red: 'bg-[#FEE2E2] text-[#DC2626] dark:bg-[#991B1B]/50 dark:text-[#F87171]',
    slate: 'bg-slate-100 text-slate-700 dark:bg-[#1E293B] dark:text-slate-300',
  };

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-soft dark:border-[#263554] dark:bg-[#131D31]">
      <div className="flex items-start justify-between">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accentMap[accent] || accentMap.blue}`}>
          {Icon && <Icon className="h-5 w-5" />}
        </div>
        <MoreHorizontal className="h-4 w-4 text-slate-300 dark:text-slate-600" />
      </div>
      <div className="mt-4">
        <p className="text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8]">{title}</p>
        <p className="mt-1 text-[28px] font-bold leading-none tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          {value}
        </p>
        <p className="mt-2.5 flex items-center gap-1 text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
          <TrendingUp className="h-3.5 w-3.5" />
          <span>{trend || subtitle || 'Updated from database'}</span>
        </p>
      </div>
    </div>
  );
}

export function QuickActionCard({ to, icon: Icon, title, subtitle }) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:border-brand-200 hover:shadow-soft dark:border-[#263554] dark:bg-[#131D31]"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white dark:bg-[#1E3A8A]/40 dark:text-brand-400 dark:group-hover:bg-brand-500 dark:group-hover:text-white">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{title}</p>
          {subtitle && <p className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">{subtitle}</p>}
        </div>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600 dark:text-slate-600 dark:group-hover:text-brand-400" />
    </Link>
  );
}

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500 dark:text-slate-400">
      <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white animate-pulse p-5 dark:border-[#263554] dark:bg-[#131D31]">
      <div className="flex items-start gap-3">
        <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-700" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <div className="h-6 w-20 rounded-full bg-slate-100 dark:bg-slate-800" />
        <div className="h-6 w-24 rounded-full bg-slate-100 dark:bg-slate-800" />
      </div>
      <div className="mt-4 h-3 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
      <div className="mt-5 flex gap-2">
        <div className="h-9 flex-1 rounded-lg bg-slate-100 dark:bg-slate-800" />
        <div className="h-9 w-24 rounded-lg bg-slate-200 dark:bg-slate-700" />
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Briefcase, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white px-6 py-14 text-center shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:border-[#263554] dark:bg-[#131D31]">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-brand-600 dark:bg-[#1E3A8A]/40 dark:text-brand-400">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-[#64748B] dark:text-[#94A3B8]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Breadcrumbs({ items = [] }) {
  return (
    <nav className="mb-3 flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]" aria-label="Breadcrumb">
      <Link to="/" className="inline-flex items-center hover:text-brand-600 dark:hover:text-brand-400">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {items.map((item, idx) => (
        <React.Fragment key={idx}>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-600" />
          {item.to ? (
            <Link to={item.to} className="hover:text-brand-600 dark:hover:text-brand-400">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-slate-800 dark:text-slate-200">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function Pagination({ page, totalPages, totalCount, pageSize, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalCount);

  return (
    <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row dark:border-[#1E293B]">
      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
        Showing <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{start}–{end}</span> of{' '}
        <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{totalCount}</span> records
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-[#263554] dark:bg-[#131D31] dark:text-slate-300 dark:hover:bg-[#1E293B]"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="inline-flex h-8 min-w-[32px] items-center justify-center rounded-lg bg-brand-600 px-2.5 text-xs font-semibold text-white">
          {page}
        </span>
        <span className="px-1 text-xs text-slate-400 dark:text-slate-500">/ {totalPages}</span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-[#263554] dark:bg-[#131D31] dark:text-slate-300 dark:hover:bg-[#1E293B]"
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, size = 'md' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const width = size === 'lg' ? 'max-w-2xl' : size === 'sm' ? 'max-w-md' : 'max-w-lg';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${width} max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-elevated dark:border-[#263554] dark:bg-[#131D31]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-[#1E293B]">
          <h3 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-white/10 dark:hover:text-slate-200"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm action',
  message = 'Are you sure you want to continue?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  children,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            variant === 'danger'
              ? 'bg-red-50 text-red-600 dark:bg-[#991B1B]/50 dark:text-[#F87171]'
              : 'bg-[#EFF6FF] text-brand-600 dark:bg-[#1E3A8A]/40 dark:text-brand-400'
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">{message}</p>
          {children && <div className="mt-3">{children}</div>}
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <button type="button" onClick={onClose} disabled={loading} className="btn-secondary">
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={variant === 'danger' ? 'btn-danger' : 'btn-primary'}
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatSalary(min, max, currency = 'USD') {
  if (min == null && max == null) return null;
  const fmt = (n) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: 0,
    }).format(n);
  if (min != null && max != null) return `${fmt(min)} – ${fmt(max)}`;
  if (min != null) return `From ${fmt(min)}`;
  return `Up to ${fmt(max)}`;
}

export function formatFileSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
