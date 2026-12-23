import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Activity,
  UserCircle,
  Building2,
  PlusCircle,
  FileText,
  Search,
  FolderOpen,
  ClipboardList,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Bell,
  MessageSquare,
  Settings,
  UserCheck,
  Tags,
} from 'lucide-react';
import { BrandLogo } from '../components/UI';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';

const ROLE_CONFIG = {
  JobSeeker: {
    section: 'SEEKER PORTAL',
    items: [
      { to: '/seeker/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/seeker/profile', label: 'My Profile', icon: UserCircle },
      { to: '/seeker/documents', label: 'My Documents', icon: FolderOpen },
      { to: '/seeker/jobs', label: 'Browse Jobs', icon: Search },
      { to: '/seeker/applications', label: 'My Applications', icon: ClipboardList },
      { to: '/seeker/settings', label: 'Account Settings', icon: Settings },
    ],
  },
  Employer: {
    section: 'EMPLOYER PORTAL',
    items: [
      { to: '/employer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/employer/profile', label: 'Company Profile', icon: Building2 },
      { to: '/employer/jobs', label: 'My Vacancies', icon: Briefcase, end: true },
      { to: '/employer/jobs/new', label: 'Create Vacancy', icon: PlusCircle },
      { to: '/employer/applications', label: 'Applicants', icon: Users },
      { to: '/employer/statistics', label: 'Statistics', icon: Activity },
      { to: '/employer/settings', label: 'Account Settings', icon: Settings },
    ],
  },
  Administrator: {
    section: 'ADMIN PORTAL',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/admin/users', label: 'Users', icon: Users, end: true },
      { to: '/admin/employers', label: 'Employers', icon: Building2 },
      { to: '/admin/seekers', label: 'Job Seekers', icon: UserCheck },
      { to: '/admin/jobs', label: 'Vacancies', icon: Briefcase },
      { to: '/admin/categories', label: 'Job Categories', icon: Tags },
      { to: '/admin/applications', label: 'Applications', icon: FileText },
      { to: '/admin/activity-logs', label: 'Audit Logs', icon: Activity },
      { to: '/admin/profile', label: 'Account Settings', icon: Settings },
    ],
  },
};

function getPageTitle(pathname, items) {
  const exact = items.find((i) => i.to === pathname);
  if (exact) return exact.label;
  if (pathname.includes('/jobs/new')) return 'Create Vacancy';
  if (pathname.includes('/edit')) return 'Edit Vacancy';
  if (pathname.includes('/apply/')) return 'Apply for Role';
  if (pathname.includes('/applications/')) return 'Application Details';
  if (pathname.includes('/users/')) return 'User Details';
  if (pathname.includes('/jobs/')) return 'Job Detail';
  return 'Dashboard';
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const config = ROLE_CONFIG[user?.role] || ROLE_CONFIG.JobSeeker;
  const pageTitle = getPageTitle(location.pathname, config.items);

  const initials = user?.role === 'Employer' && user?.organizationName
    ? user.organizationName.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')
    : `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase() || 'U';

  const displayName = user?.role === 'Employer' && user?.organizationName
    ? user.organizationName
    : user?.fullName;

  const profileLink =
    user?.role === 'Administrator'
      ? '/admin/profile'
      : user?.role === 'Employer'
      ? '/employer/profile'
      : '/seeker/profile';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1324] text-slate-300">
      {/* Top Brand Header */}
      <div className="flex h-[72px] items-center justify-between px-5">
        <BrandLogo to="/" dark />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Section Eyebrow */}
      <div className="px-5 pb-2 pt-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#64748B]">
          {config.section}
        </p>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-1">
        {config.items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex h-11 items-center gap-3 rounded-lg px-3.5 text-[14px] font-medium transition-all ${
                  isActive
                    ? 'border border-[#263554] bg-[#162238] text-white shadow-sm'
                    : 'border border-transparent text-[#94A3B8] hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-[#60A5FA]' : 'text-[#64748B]'}`} />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Help Card + Log Out */}
      <div className="space-y-3 border-t border-white/10 p-4">
        <Link
          to="/#contact"
          className="block rounded-xl border border-[#1E293B] bg-[#131D31] p-3.5 transition-colors hover:border-[#334155]"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <MessageSquare className="h-4 w-4 text-[#60A5FA]" />
            Need help?
          </div>
          <p className="mt-0.5 text-xs text-[#64748B]">Visit our support center</p>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220]">
      {/* Desktop Fixed 260px Dark Navy Sidebar */}
      <aside className="hidden w-[260px] shrink-0 lg:fixed lg:inset-y-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]" />
          <aside
            className="relative z-10 w-[260px] max-w-[85vw] shadow-elevated"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-[260px]">
        {/* Top Bar (72px height, #FFFFFF) */}
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-6 lg:px-8 dark:border-[#263554] dark:bg-[#0B1220]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="leading-tight">
              <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">Workspace</p>
              <p className="text-[15px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{pageTitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              to="/jobs"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-slate-100 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
              title="Browse public job board"
            >
              <Bell className="h-4.5 w-4.5" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brand-600" />
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm font-medium text-[#0F172A] hover:bg-slate-50 dark:text-[#F1F5F9] dark:hover:bg-white/10"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3B82F6] text-xs font-bold text-white">
                  {initials}
                </span>
                <span className="hidden max-w-[160px] truncate text-[13px] font-semibold sm:inline">
                  {displayName}
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              {dropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-elevated dark:border-[#263554] dark:bg-[#131D31]"
                  onMouseLeave={() => setDropdownOpen(false)}
                >
                  <div className="border-b border-slate-100 px-3.5 py-2.5 dark:border-[#1E293B]">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#F1F5F9]">{user?.fullName}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
                  </div>
                  <Link
                    to={profileLink}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <UserCircle className="h-4 w-4 text-slate-400" />
                    My Profile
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
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
