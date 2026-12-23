import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Mail, Phone, MapPin, Calendar, GraduationCap, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Breadcrumbs, LoadingSpinner, StatusBadge, formatDate } from '../../components/UI';

export default function SeekerProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/seeker/profile')
      .then((res) => setProfile(res.data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your profile..." />;
  if (!profile) return null;

  const initials = `${profile.firstName?.[0] || ''}${profile.lastName?.[0] || ''}`.toUpperCase();

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/seeker/dashboard' }, { label: 'My Profile' }]} />

      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#0F172A]">My Profile</h1>
          <p className="mt-1 text-sm text-[#64748B]">View your personal details, education, experience, and uploaded documents.</p>
        </div>
        <Link to="/seeker/settings" className="btn-primary rounded-xl">
          <Edit3 className="h-4 w-4" /> Edit profile
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:col-span-2">
          <div className="h-28" style={{ background: 'linear-gradient(120deg, #1D4ED8 0%, #2563EB 100%)' }} />
          <div className="px-6 pb-6">
            <div className="-mt-10 flex items-end gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-[#3B82F6] text-2xl font-bold text-white shadow-md">
                {initials}
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-[#0F172A]">{profile.firstName} {profile.lastName}</h2>
                  <StatusBadge status={user?.accountStatus || 'Active'} />
                </div>
                <p className="text-sm text-[#64748B]">{profile.address || 'Address not provided'}</p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              <div><p className="text-xs text-[#64748B]">Email address</p><p className="mt-0.5 flex items-center gap-1.5 font-medium text-[#0F172A]"><Mail className="h-3.5 w-3.5 text-slate-400" /> {profile.email}</p></div>
              <div><p className="text-xs text-[#64748B]">Phone number</p><p className="mt-0.5 flex items-center gap-1.5 font-medium text-[#0F172A]"><Phone className="h-3.5 w-3.5 text-slate-400" /> {profile.phoneNumber || 'Not provided'}</p></div>
              <div><p className="text-xs text-[#64748B]">Address</p><p className="mt-0.5 flex items-center gap-1.5 font-medium text-[#0F172A]"><MapPin className="h-3.5 w-3.5 text-slate-400" /> {profile.address || 'Not provided'}</p></div>
              <div><p className="text-xs text-[#64748B]">Gender</p><p className="mt-0.5 font-medium text-[#0F172A]">{profile.gender || 'Not specified'}</p></div>
              <div><p className="text-xs text-[#64748B]">Education</p><p className="mt-0.5 flex items-center gap-1.5 font-medium text-[#0F172A]"><GraduationCap className="h-3.5 w-3.5 text-slate-400" /> {profile.education || 'Not specified'}</p></div>
              <div><p className="text-xs text-[#64748B]">Experience Years</p><p className="mt-0.5 flex items-center gap-1.5 font-medium text-[#0F172A]"><Briefcase className="h-3.5 w-3.5 text-slate-400" /> {profile.experienceYears != null ? `${profile.experienceYears} years` : 'Not specified'}</p></div>
              <div><p className="text-xs text-[#64748B]">Date of birth</p><p className="mt-0.5 flex items-center gap-1.5 font-medium text-[#0F172A]"><Calendar className="h-3.5 w-3.5 text-slate-400" /> {profile.dateOfBirth ? formatDate(profile.dateOfBirth) : 'Not specified'}</p></div>
              <div><p className="text-xs text-[#64748B]">Member since</p><p className="mt-0.5 font-medium text-[#0F172A]">{formatDate(profile.createdAt)}</p></div>
            </div>

            {profile.professionalSummary && (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <h3 className="text-sm font-bold text-[#0F172A]">Professional summary</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{profile.professionalSummary}</p>
              </div>
            )}
          </div>
        </div>

        <div className="h-fit rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
          <h3 className="text-base font-bold text-[#0F172A]">Account information</h3>
          <div className="divide-y divide-slate-100 text-sm">
            <div className="flex items-center justify-between py-2.5"><span className="text-[#64748B]">Status</span><StatusBadge status={profile.isProfileComplete ? 'Active' : 'Draft'} /></div>
            <div className="flex items-center justify-between py-2.5"><span className="text-[#64748B]">Assigned role</span><span className="font-semibold text-[#0F172A]">JobSeeker</span></div>
            <div className="flex items-center justify-between py-2.5"><span className="text-[#64748B]">Reference</span><span className="font-mono text-xs font-semibold text-[#475569]">#USR-{profile.userId}</span></div>
            <div className="flex items-center justify-between py-2.5"><span className="text-[#64748B]">Documents</span><span className="font-semibold text-[#0F172A]">{profile.documents.length}</span></div>
          </div>
          <Link to="/seeker/applications" className="btn-primary w-full rounded-xl">View status history</Link>
          <Link to="/seeker/documents" className="btn-secondary w-full rounded-xl">Manage documents</Link>
        </div>
      </div>
    </div>
  );
}
