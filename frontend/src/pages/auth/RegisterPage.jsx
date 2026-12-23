import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Briefcase, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth, getDashboardPathForRole } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';
import { BrandLogo } from '../../components/UI';

function checkPasswordStrength(password) {
  const rules = [
    { label: '8+ chars', ok: password.length >= 8 },
    { label: 'Uppercase', ok: /[A-Z]/.test(password) },
    { label: 'Lowercase', ok: /[a-z]/.test(password) },
    { label: 'Number', ok: /\d/.test(password) },
    { label: 'Special char', ok: /[^A-Za-z0-9]/.test(password) },
  ];
  return { rules, valid: rules.every((r) => r.ok) };
}

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const { register } = useAuth();
  const navigate = useNavigate();

  const initialRole = searchParams.get('role') === 'Employer' ? 'Employer' : 'JobSeeker';
  const [form, setForm] = useState({
    role: initialRole,
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    organizationName: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const strength = checkPasswordStrength(form.password);
  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('First name and last name are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.role === 'Employer' && !form.organizationName.trim()) {
      setError('Organization name is required for employer accounts.');
      return;
    }
    if (!strength.valid) {
      setError('Please meet all password strength requirements.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        role: form.role,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim() || null,
        organizationName: form.role === 'Employer' ? form.organizationName.trim() : null,
        password: form.password,
      });
      toast.success('Account created successfully!');
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please verify your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell flex min-h-screen flex-col">
      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-[560px]">
          <div className="mb-6 flex items-center justify-between">
            <BrandLogo to="/" />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] dark:text-[#94A3B8] transition-colors hover:text-[#0F172A] dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Back to home
            </Link>
          </div>

          <div className="auth-card p-6 sm:p-8">
          <h1 className="text-[30px] font-medium tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Choose your account type and enter your details.
          </p>

          {/* 2-Column Role Selector matching Figma */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            {[
              { value: 'JobSeeker', label: 'Job Seeker', sub: 'Find your next role', icon: User },
              { value: 'Employer', label: 'Employer', sub: 'Hire great talent', icon: Briefcase },
            ].map((opt) => {
              const Icon = opt.icon;
              const selected = form.role === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('role', opt.value)}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                    selected
                      ? 'border-brand-600 bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 ring-2 ring-brand-500/15 dark:ring-brand-400/20'
                      : 'border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] hover:border-slate-300 dark:hover:border-[#334155]'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${selected ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400 dark:text-slate-500'}`} />
                  <span className="mt-2 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{opt.label}</span>
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">{opt.sub}</span>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-4 py-3 text-sm text-red-700 dark:text-red-300" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">First name</label>
                <input value={form.firstName} onChange={(e) => update('firstName', e.target.value)} className="input-field h-10 rounded-xl" placeholder="Jane" required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Last name</label>
                <input value={form.lastName} onChange={(e) => update('lastName', e.target.value)} className="input-field h-10 rounded-xl" placeholder="Doe" required />
              </div>
            </div>

            {form.role === 'Employer' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Organization name</label>
                <input value={form.organizationName} onChange={(e) => update('organizationName', e.target.value)} className="input-field h-10 rounded-xl" placeholder="Northstar Labs" required />
              </div>
            )}

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Email address</label>
                <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} className="input-field h-10 rounded-xl" placeholder="jane@example.com" required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Phone <span className="font-normal text-slate-400 dark:text-slate-500">(optional)</span></label>
                <input type="tel" value={form.phoneNumber} onChange={(e) => update('phoneNumber', e.target.value)} className="input-field h-10 rounded-xl" placeholder="+1 555 0100" />
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    className="input-field h-10 rounded-xl pr-9"
                    placeholder="Strong password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Confirm password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(e) => update('confirmPassword', e.target.value)}
                  className="input-field h-10 rounded-xl"
                  placeholder="Repeat password"
                  required
                />
              </div>
            </div>

            {form.password && (
              <div className="flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-[11px]">
                {strength.rules.map((r) => (
                  <span key={r.label} className={r.ok ? 'font-semibold text-[#15803D] dark:text-[#4ADE80]' : 'text-slate-400 dark:text-slate-500'}>
                    {r.ok ? '✓' : '○'} {r.label}
                  </span>
                ))}
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary h-11 w-full rounded-xl">
              {submitting ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Creating account...</>
              ) : (
                <>Create account <ArrowRight className="h-4 w-4" /></>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300">
              Log in
            </Link>
          </p>
          </div>

          <p className="mt-6 text-center text-xs text-[#94A3B8] dark:text-[#64748B]">
            © {new Date().getFullYear()} JobConnect Recruitment Platform
          </p>
        </div>
      </div>
    </div>
  );
}
