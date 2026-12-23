import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './routes/ProtectedRoute';

import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Public & Auth Pages
import LandingPage from './pages/LandingPage';
import JobsListPage from './pages/JobsListPage';
import JobDetailsPage from './pages/JobDetailsPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import NotFoundPage from './pages/NotFoundPage';

// Admin Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminUserDetailPage from './pages/admin/AdminUserDetailPage';
import AdminJobsPage from './pages/admin/AdminJobsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminApplicationsPage from './pages/admin/AdminApplicationsPage';
import AdminActivityLogsPage from './pages/admin/AdminActivityLogsPage';
import AdminProfilePage from './pages/admin/AdminProfilePage';

// Employer Pages
import EmployerDashboardPage from './pages/employer/EmployerDashboardPage';
import EmployerProfilePage from './pages/employer/EmployerProfilePage';
import EmployerVacancyFormPage from './pages/employer/EmployerVacancyFormPage';
import EmployerJobsPage from './pages/employer/EmployerJobsPage';
import EmployerJobDetailPage from './pages/employer/EmployerJobDetailPage';
import EmployerApplicationsPage from './pages/employer/EmployerApplicationsPage';
import EmployerApplicationDetailPage from './pages/employer/EmployerApplicationDetailPage';
import EmployerStatisticsPage from './pages/employer/EmployerStatisticsPage';
import EmployerSettingsPage from './pages/employer/EmployerSettingsPage';

// Seeker Pages
import SeekerDashboardPage from './pages/seeker/SeekerDashboardPage';
import SeekerProfilePage from './pages/seeker/SeekerProfilePage';
import SeekerDocumentsPage from './pages/seeker/SeekerDocumentsPage';
import SeekerApplyPage from './pages/seeker/SeekerApplyPage';
import SeekerApplicationsPage from './pages/seeker/SeekerApplicationsPage';
import SeekerApplicationDetailPage from './pages/seeker/SeekerApplicationDetailPage';
import SeekerSettingsPage from './pages/seeker/SeekerSettingsPage';

export default function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              borderRadius: '10px',
              background: '#0F172A',
              color: '#F8FAFC',
              fontSize: '13px',
            },
          }}
        />
        <Routes>
          {/* Full-screen Split Auth Routes matching Figma */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Public Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/jobs" element={<JobsListPage />} />
            <Route path="/jobs/:id" element={<JobDetailsPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Administrator Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['Administrator']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="users" element={<AdminUsersPage key="all" defaultRole="" title="Users" />} />
            <Route path="employers" element={<AdminUsersPage key="employers" defaultRole="Employer" title="Employers" />} />
            <Route path="seekers" element={<AdminUsersPage key="seekers" defaultRole="JobSeeker" title="Job Seekers" />} />
            <Route path="users/:id" element={<AdminUserDetailPage />} />
            <Route path="jobs" element={<AdminJobsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="applications" element={<AdminApplicationsPage />} />
            <Route path="activity-logs" element={<AdminActivityLogsPage />} />
            <Route path="profile" element={<AdminProfilePage />} />
          </Route>

          {/* Employer Routes */}
          <Route
            path="/employer"
            element={
              <ProtectedRoute allowedRoles={['Employer']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/employer/dashboard" replace />} />
            <Route path="dashboard" element={<EmployerDashboardPage />} />
            <Route path="profile" element={<EmployerProfilePage />} />
            <Route path="jobs" element={<EmployerJobsPage />} />
            <Route path="jobs/new" element={<EmployerVacancyFormPage />} />
            <Route path="jobs/:id" element={<EmployerJobDetailPage />} />
            <Route path="jobs/:id/edit" element={<EmployerVacancyFormPage />} />
            <Route path="applications" element={<EmployerApplicationsPage />} />
            <Route path="applications/:id" element={<EmployerApplicationDetailPage />} />
            <Route path="statistics" element={<EmployerStatisticsPage />} />
            <Route path="settings" element={<EmployerSettingsPage />} />
          </Route>

          {/* Job Seeker Routes */}
          <Route
            path="/seeker"
            element={
              <ProtectedRoute allowedRoles={['JobSeeker']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/seeker/dashboard" replace />} />
            <Route path="dashboard" element={<SeekerDashboardPage />} />
            <Route path="jobs" element={<JobsListPage inDashboard />} />
            <Route path="jobs/:id" element={<JobDetailsPage inDashboard />} />
            <Route path="apply/:id" element={<SeekerApplyPage />} />
            <Route path="profile" element={<SeekerProfilePage />} />
            <Route path="documents" element={<SeekerDocumentsPage />} />
            <Route path="applications" element={<SeekerApplicationsPage />} />
            <Route path="applications/:id" element={<SeekerApplicationDetailPage />} />
            <Route path="settings" element={<SeekerSettingsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  );
}
