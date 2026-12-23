import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronDown, LayoutDashboard, LogOut } from 'lucide-react';
import { BrandLogo } from '../components/UI';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth, getDashboardPathForRole } from '../context/AuthContext';

export default function PublicLayout() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const navLinks = [
    { to: '/', label: 'Home', end: true },
    { to: '/jobs', label: 'Find Jobs' },
    { to: '/#about', label: 'About', isHash: true },
    { to: '/#contact', label: 'Contact', isHash: true },
  ];

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-[#0B1220]">
      {/* Top Navbar (72px height, #FFFFFF, bottom border #E2E8F0) */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur dark:border-[#263554] dark:bg-[#0B1220]/95">
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-4 sm:px-8 lg:px-12">
          <BrandLogo to="/" />

          <nav className="hidden h-full items-center gap-8 md:flex" aria-label="Primary navigation">
            {navLinks.map((link) =>
              link.isHash ? (
                <a
                  key={link.label}
                  href={link.to}
                  className="inline-flex h-full items-center text-[14px] font-medium text-[#475569] transition-colors hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white"
                >
                  {link.label}
                </a>
              ) : (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `relative inline-flex h-full items-center text-[14px] font-medium transition-colors ${
                      isActive
                        ? 'text-brand-600 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-brand-600 dark:text-brand-400'
                        : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              )
            )}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
          </div>
          <div className="hidden items-center gap-5 md:flex">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-[#263554] dark:bg-[#131D31] dark:text-slate-200 dark:hover:bg-[#1E293B]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                    {user?.firstName?.[0]?.toUpperCase() || 'U'}
                  </span>
                  <span className="max-w-[140px] truncate">{user?.fullName}</span>
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </button>
                {menuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-elevated dark:border-[#263554] dark:bg-[#131D31]"
                    onMouseLeave={() => setMenuOpen(false)}
                  >
                    <div className="border-b border-slate-100 px-3.5 py-2 dark:border-[#1E293B]">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#F1F5F9]">{user?.fullName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{user?.role}</p>
                    </div>
                    <Link
                      to={getDashboardPathForRole(user?.role)}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <LayoutDashboard className="h-4 w-4 text-slate-400" />
                      My Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 px-3.5 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                    >
                      <LogOut className="h-4 w-4" />
                      Log out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-[14px] font-semibold text-brand-600 transition-colors hover:text-brand-700"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-brand-600 px-4 text-[14px] font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
                >
                  Create account
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-4 md:hidden dark:border-[#1E293B] dark:bg-[#0B1220]">
            <div className="flex flex-col gap-2">
              <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white">Home</Link>
              <Link to="/jobs" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white">Find Jobs</Link>
              <a href="/#about" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white">About</a>
              <a href="/#contact" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white">Contact</a>
              <div className="my-2 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-[#1E293B]">
                <span className="px-3 text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">Appearance</span>
                <ThemeToggle />
              </div>
              {isAuthenticated ? (
                <>
                  <Link to={getDashboardPathForRole(user?.role)} onClick={() => setMobileOpen(false)} className="btn-primary w-full">Go to Dashboard</Link>
                  <button type="button" onClick={handleLogout} className="btn-secondary w-full">Log out</button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">Log in</Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full">Create account</Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Dark Navy Footer (#070D19) matching Figma Make */}
      <footer className="bg-[#070D19] text-slate-300">
        <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-8 lg:px-12">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <BrandLogo to="/" dark />
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#94A3B8]">
                A modern recruitment platform connecting talented professionals with verified employers worldwide.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">For candidates</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#94A3B8]">
                <li><Link to="/jobs" className="hover:text-white">Browse jobs</Link></li>
                <li><Link to="/register" className="hover:text-white">Create profile</Link></li>
                <li><Link to="/seeker/documents" className="hover:text-white">Manage documents</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">For employers</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#94A3B8]">
                <li><Link to="/register?role=Employer" className="hover:text-white">Post a vacancy</Link></li>
                <li><Link to="/employer/applications" className="hover:text-white">Review candidates</Link></li>
                <li><Link to="/employer/dashboard" className="hover:text-white">Hiring dashboard</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">Company</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#94A3B8]">
                <li><a href="/#about" className="hover:text-white">About us</a></li>
                <li><a href="/#contact" className="hover:text-white">Contact</a></li>
                <li><a href="http://localhost:5000/swagger" target="_blank" rel="noreferrer" className="hover:text-white">API Docs (Swagger)</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-[#64748B] sm:flex-row">
            <p>© {new Date().getFullYear()} JobConnect. All rights reserved.</p>
            <p>ASP.NET Core 10 · SQL Server · React</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
