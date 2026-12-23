import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth, getDashboardPathForRole } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';
import { BrandLogo } from '../../components/UI';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.firstName}!`);
      const redirectTo = location.state?.from?.pathname || getDashboardPathForRole(user.role);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Navy-to-Royal-Blue Gradient Panel (matching Figma final_step_567.png) */}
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
            Welcome back to what’s next.
          </h2>
          <p className="text-[15px] leading-relaxed text-[#CBD5E1]">
            Join thousands of professionals and employers building meaningful careers and stronger teams.
          </p>

          <blockquote className="border-l-2 border-[#60A5FA] pl-5 pt-1">
            <p className="text-[15px] leading-relaxed text-white/95">
              “JobConnect made the entire process feel clear, human, and genuinely exciting.”
            </p>
            <footer className="mt-2.5 text-xs font-medium text-[#BFDBFE]">
              — Maya Chen, Product Designer
            </footer>
          </blockquote>
        </div>

        <p className="text-xs text-[#94A3B8]">
          © {new Date().getFullYear()} JobConnect Recruitment Platform
        </p>
      </div>

      {/* Right White Form Panel */}
      <div className="flex flex-col bg-white px-6 py-8 sm:px-12 lg:px-16">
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

        <div className="mx-auto my-auto w-full max-w-[400px] py-10">
          <h1 className="text-[32px] font-medium tracking-[-0.02em] text-[#0F172A]">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B]">
            Enter your details to continue.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-[#0F172A]">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field h-11 rounded-xl"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-[#0F172A]">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="input-field h-11 rounded-xl pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary h-11 w-full rounded-xl text-[14px]"
            >
              {submitting ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Signing in...</>
              ) : (
                <>Log in <ArrowRight className="h-4 w-4" /></>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#64748B]">
            New to JobConnect?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
