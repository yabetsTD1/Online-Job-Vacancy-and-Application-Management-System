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
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Navy-to-Royal-Blue Gradient Panel */}
      <div
        className="hidden flex-col justify-between p-12 text-white lg:flex xl:p-16"
        style={{
          background: 'linear-gradient(145deg, #0B193D 0%, #0E2356 48%, #12398A 100%)',
        }}
      >
        <BrandLogo to="/" size="lg" dark />

        <div className="max-w-md space-y-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#93C5FD]">
            THE BETTER WAY FORWARD
          </p>
          <h2 className="text-4xl font-medium leading-[1.15] tracking-[-0.02em] xl:text-[44px]">
            Your next chapter starts here.
          </h2>
          <p className="text-[15px] leading-relaxed text-[#CBD5E1]">
            Create your free JobConnect profile to discover verified openings, manage your CV securely, or hire top talent.
          </p>

          <blockquote className="border-l-2 border-[#60A5FA] pl-5 pt-1">
            <p className="text-[15px] leading-relaxed text-white/95">
              “We went from posting our first role to shortlisting incredible candidates in less than a week.”
            </p>
            <footer className="mt-2.5 text-xs font-medium text-[#BFDBFE]">
              — Marcus Reed, Northstar Labs
            </footer>
          </blockquote>
        </div>

        <p className="text-xs text-[#94A3B8]">
          © {new Date().getFullYear()} JobConnect Recruitment Platform
        </p>
      </div>

      {/* Right White Form Panel */}
      <div className="flex flex-col bg-white px-6 py-8 sm:px-12 lg:px-14">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] transition-colors hover:text-[#0F172A]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
          <div className="lg:hidden">
            <BrandLogo to="/" />
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-[460px] py-8">
          <h1 className="text-[30px] font-medium tracking-[-0.02em] text-[#0F172A]">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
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
                      ? 'border-brand-600 bg-[#EFF6FF] ring-2 ring-brand-500/15'
                      : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${selected ? 'text-brand-600' : 'text-slate-400'}`} />
                  <span className="mt-2 text-sm font-semibold text-[#0F172A]">{opt.label}</span>
                  <span className="text-xs text-[#64748B]">{opt.sub}</span>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">First name</label>
                <input value={form.firstName} onChange={(e) => update('firstName', e.target.value)} className="input-field h-10 rounded-xl" placeholder="Jane" required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Last name</label>
                <input value={form.lastName} onChange={(e) => update('lastName', e.target.value)} className="input-field h-10 rounded-xl" placeholder="Doe" required />
              </div>
            </div>

            {form.role === 'Employer' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Organization name</label>
                <input value={form.organizationName} onChange={(e) => update('organizationName', e.target.value)} className="input-field h-10 rounded-xl" placeholder="Northstar Labs" required />
              </div>
            )}

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Email address</label>
                <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} className="input-field h-10 rounded-xl" placeholder="jane@example.com" required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Phone <span className="font-normal text-slate-400">(optional)</span></label>
                <input type="tel" value={form.phoneNumber} onChange={(e) => update('phoneNumber', e.target.value)} className="input-field h-10 rounded-xl" placeholder="+1 555 0100" />
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Password</label>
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
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Confirm password</label>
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
              <div className="flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-[#F8FAFC] px-3 py-2 text-[11px]">
                {strength.rules.map((r) => (
                  <span key={r.label} className={r.ok ? 'font-semibold text-[#15803D]' : 'text-slate-400'}>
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

          <p className="mt-5 text-center text-sm text-[#64748B]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
