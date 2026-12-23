import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth, getDashboardPathForRole } from '../context/AuthContext';

export default function UnauthorizedPage() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-3xl font-bold text-slate-900 dark:text-slate-100">Access denied</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        You don't have permission to view this page with your current role. Please navigate back to your dashboard.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to={user ? getDashboardPathForRole(user.role) : '/login'} className="btn-primary">
          <ArrowLeft className="h-4 w-4" /> Go to my dashboard
        </Link>
      </div>
    </div>
  );
}
