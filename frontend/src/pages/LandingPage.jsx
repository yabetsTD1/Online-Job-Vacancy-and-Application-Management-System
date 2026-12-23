import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Search,
  MapPin,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Briefcase,
  Building2,
  UserPlus,
  Mail,
  MessageSquare,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import JobCard from '../components/JobCard';
import { SkeletonCard } from '../components/UI';

const FALLBACK_CATEGORIES = [
  { categoryId: 1, categoryName: 'Technology', activeVacancyCount: 0 },
  { categoryId: 2, categoryName: 'Design & Creative', activeVacancyCount: 0 },
  { categoryId: 3, categoryName: 'Sales & Marketing', activeVacancyCount: 0 },
  { categoryId: 4, categoryName: 'Finance & Accounting', activeVacancyCount: 0 },
  { categoryId: 5, categoryName: 'Healthcare & Science', activeVacancyCount: 0 },
  { categoryId: 6, categoryName: 'Operations & Supply', activeVacancyCount: 0 },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [categories, setCategories] = useState([]);
  const [latestJobs, setLatestJobs] = useState([]);
  const [totalJobs, setTotalJobs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [contactSent, setContactSent] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [catRes, jobRes] = await Promise.all([
          api.get('/categories'),
          api.get('/jobs', { params: { page: 1, pageSize: 6, sortBy: 'newest' } }),
        ]);
        if (!active) return;
        setCategories(catRes.data || []);
        setLatestJobs(jobRes.data?.items || []);
        setTotalJobs(jobRes.data?.totalCount || 0);
      } catch {
        // Keep layout intact if API is offline
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const displayCategories = (categories.length > 0 ? categories : FALLBACK_CATEGORIES).slice(0, 6);
  const featuredJobs = latestJobs.slice(0, 2);
  const freshJobs = latestJobs.slice(0, 4);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/jobs${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleContact = (e) => {
    e.preventDefault();
    setContactSent(true);
    toast.success('Message received! Our support team will follow up shortly.');
    e.currentTarget.reset();
  };

  return (
    <div className="bg-white dark:bg-[#131D31]">
      {/* 1. Hero Section */}
      <section className="landing-hero relative overflow-hidden py-14 sm:py-16 lg:py-[72px]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 lg:px-12">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <div className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[#DBEAFE] dark:bg-[#1E40AF]/40 px-3 text-[12px] font-semibold text-brand-600 dark:text-brand-400">
                <Sparkles className="h-3.5 w-3.5" />
                {totalJobs > 0
                  ? `${totalJobs} live ${totalJobs === 1 ? 'opportunity' : 'opportunities'} available now`
                  : 'Verified opportunities updated daily'}
              </div>

              <h1 className="mt-6 text-[40px] font-bold leading-[1.1] tracking-[-0.025em] text-[#0F172A] dark:text-[#F1F5F9] sm:text-[50px] lg:text-[54px]">
                Find work that
                <span className="block text-brand-600 dark:text-brand-400">moves you forward.</span>
              </h1>

              <p className="mt-5 max-w-[485px] text-[15.5px] leading-[1.6] text-[#5B6779] dark:text-[#94A3B8]">
                Discover meaningful career opportunities, connect with trusted employers, and take the next confident step in your professional journey.
              </p>

              <form
                onSubmit={handleSearch}
                className="mt-8 flex max-w-[560px] flex-col gap-2 rounded-[14px] border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-2 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.10)] sm:h-[58px] sm:flex-row sm:items-center sm:gap-0 sm:p-1.5"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Job title or keyword"
                    className="w-full border-0 bg-transparent py-2.5 pl-9 pr-3 text-[14px] text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-0"
                  />
                </div>
                <div className="hidden h-7 w-px bg-slate-200 dark:bg-[#334155] sm:block" />
                <div className="relative sm:w-[172px]">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full appearance-none border-0 bg-transparent py-2.5 pl-9 pr-8 text-[14px] text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-0"
                  >
                    <option value="">All locations</option>
                    <option value="Remote">Remote</option>
                    <option value="San Francisco">San Francisco</option>
                    <option value="Austin">Austin</option>
                    <option value="London">London</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                </div>
                <button
                  type="submit"
                  className="inline-flex h-[42px] shrink-0 items-center justify-center gap-2 rounded-[9px] bg-brand-600 px-5 text-[14px] font-semibold text-white transition-colors hover:bg-brand-700"
                >
                  Search jobs <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <p className="mt-4 text-[12px] text-[#7B8798] dark:text-[#94A3B8]">
                Popular:{' '}
                {['Product Design', 'Engineering', 'Marketing'].map((term, i) => (
                  <React.Fragment key={term}>
                    {i > 0 && <span className="mx-1.5 text-slate-300 dark:text-slate-400">·</span>}
                    <button
                      type="button"
                      onClick={() => navigate(`/jobs?q=${encodeURIComponent(term)}`)}
                      className="transition-colors hover:text-brand-600 dark:hover:text-brand-400"
                    >
                      {term}
                    </button>
                  </React.Fragment>
                ))}
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-[500px] overflow-hidden rounded-[22px] bg-slate-100 dark:bg-[#1E293B] shadow-[0_24px_55px_-20px_rgba(15,23,42,0.22)] lg:ml-auto lg:mr-0">
                <img
                  src="/hero-team.jpg"
                  alt="Professionals collaborating in a bright office"
                  className="aspect-[500/440] w-full object-cover object-center"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-slate-900/15 via-transparent to-brand-600/10" />

                <div className="absolute right-4 top-4 flex items-center gap-2.5 rounded-[12px] border border-white/80 bg-white/95 dark:bg-[#0B1220]/95 px-3.5 py-2.5 shadow-[0_10px_28px_-8px_rgba(15,23,42,0.18)] backdrop-blur-sm">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-brand-600 dark:text-brand-400">
                    <ShieldCheck className="h-4.5 w-4.5" />
                  </div>
                  <div className="leading-tight">
                    <p className="text-[12.5px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Verified employers</p>
                    <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">Trusted opportunities, reviewed daily</p>
                  </div>
                </div>

                <div className="absolute bottom-4 left-4 flex items-center gap-2.5 rounded-[12px] border border-white/80 bg-white/95 dark:bg-[#0B1220]/95 px-3.5 py-2.5 shadow-[0_10px_28px_-8px_rgba(15,23,42,0.18)] backdrop-blur-sm">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DCFCE7] dark:bg-[#166534]/50 text-[#16A34A] dark:text-[#4ADE80]">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                  </div>
                  <div className="leading-tight">
                    <p className="text-[12.5px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Application submitted</p>
                    <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">Northstar Labs · just now</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Trusted Teams Strip */}
      <section className="border-y border-slate-100 dark:border-[#1E293B] bg-white dark:bg-[#131D31]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-4 py-6 sm:h-[80px] sm:flex-row sm:px-8 sm:py-0 lg:px-12">
          <p className="text-[12.5px] text-[#94A3B8] dark:text-[#64748B]">Trusted by growing teams worldwide</p>
          <div className="flex flex-wrap items-center justify-center gap-8 text-[15px] font-semibold tracking-tight text-[#8E9BB0] dark:text-[#94A3B8] sm:gap-14 lg:gap-20">
            <span>Northstar</span>
            <span>Cloudframe</span>
            <span>BrightPath</span>
            <span>Vertex</span>
          </div>
        </div>
      </section>

      {/* 3. Popular Job Categories (3x2 grid with right chevron) */}
      <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-brand-600 dark:text-brand-400">EXPLORE OPPORTUNITIES</p>
          <h2 className="mt-2 text-[32px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Popular job categories</h2>
          <p className="mt-1.5 text-[15px] text-[#64748B] dark:text-[#94A3B8]">Find the right role across industries and specializations.</p>
        </div>

        <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {displayCategories.map((cat) => (
            <Link
              key={cat.categoryId}
              to={`/jobs?categoryId=${cat.categoryId}`}
              className="group flex items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-5 transition-all hover:border-brand-200 dark:hover:border-brand-500/60 hover:shadow-soft"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-brand-600 dark:text-brand-400 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-[15px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{cat.categoryName}</h3>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {cat.activeVacancyCount} {cat.activeVacancyCount === 1 ? 'opening' : 'openings'}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-400 group-hover:text-brand-600 dark:group-hover:text-brand-400" />
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Featured Opportunities */}
      <section className="bg-[#F8FAFC] dark:bg-[#0B1220] py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 lg:px-12">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-brand-600 dark:text-brand-400">HANDPICKED FOR YOU</p>
            <h2 className="mt-2 text-[32px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Featured opportunities</h2>
            <p className="mt-1.5 text-[15px] text-[#64748B] dark:text-[#94A3B8]">High-impact openings from verified employers on JobConnect.</p>
          </div>

          <div className="mt-9 grid gap-6 lg:grid-cols-2">
            {loading ? (
              Array.from({ length: 2 }).map((_, i) => <SkeletonCard key={i} />)
            ) : featuredJobs.length > 0 ? (
              featuredJobs.map((job) => <JobCard key={job.vacancyId} job={job} />)
            ) : (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 dark:border-[#334155] bg-white dark:bg-[#131D31] p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Start the backend API and SQL Server to display live featured opportunities.
              </div>
            )}
          </div>

          <div className="mt-10 text-center">
            <Link to="/jobs" className="btn-secondary rounded-xl px-6 py-3 font-semibold">
              Explore all opportunities <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Two Journeys Split */}
      <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="max-w-xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-brand-600 dark:text-brand-400">BUILT FOR BETTER OUTCOMES</p>
          <h2 className="mt-2 text-[32px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">One platform. Two powerful journeys.</h2>
        </div>

        <div className="mt-9 grid gap-6 lg:grid-cols-2">
          <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="absolute -right-8 -top-8 flex h-32 w-32 items-center justify-center rounded-full bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-brand-600/20">
              <UserPlus className="h-14 w-14" />
            </div>
            <span className="inline-flex rounded-full bg-[#DBEAFE] dark:bg-[#1E40AF]/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
              FOR JOB SEEKERS
            </span>
            <h3 className="mt-4 text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">Turn ambition into momentum.</h3>
            <ul className="mt-5 space-y-3 text-sm text-[#475569] dark:text-[#CBD5E1]">
              {['Transparent application tracking', 'Secure CV and document management', 'Fast applications to verified roles'].map((b) => (
                <li key={b} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#16A34A] dark:text-[#4ADE80]" /> {b}
                </li>
              ))}
            </ul>
            <Link to="/register" className="btn-primary mt-7 rounded-xl px-6">
              Create your profile
            </Link>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="absolute -right-8 -top-8 flex h-32 w-32 items-center justify-center rounded-full bg-[#EDE9FE] dark:bg-[#5B21B6]/50 text-[#6D28D9]/20">
              <Building2 className="h-14 w-14" />
            </div>
            <span className="inline-flex rounded-full bg-[#EDE9FE] dark:bg-[#5B21B6]/50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#6D28D9] dark:text-[#A78BFA]">
              FOR EMPLOYERS
            </span>
            <h3 className="mt-4 text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">Build exceptional teams faster.</h3>
            <ul className="mt-5 space-y-3 text-sm text-[#475569] dark:text-[#CBD5E1]">
              {['Structured vacancy management', 'Centralized applicant review', 'Auditable status history'].map((b) => (
                <li key={b} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#16A34A] dark:text-[#4ADE80]" /> {b}
                </li>
              ))}
            </ul>
            <Link to="/register?role=Employer" className="btn-secondary mt-7 rounded-xl border-slate-300 dark:border-[#334155] px-6 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Start hiring
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Fresh Opportunities / Latest Vacancies */}
      {freshJobs.length > 0 && (
        <section className="bg-[#F8FAFC] dark:bg-[#0B1220] py-16 lg:py-20">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-8 lg:px-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-brand-600 dark:text-brand-400">FRESH OPPORTUNITIES</p>
            <h2 className="mt-2 text-[32px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Latest vacancies</h2>
            <div className="mt-9 grid gap-6 lg:grid-cols-2">
              {freshJobs.map((job) => <JobCard key={job.vacancyId} job={job} />)}
            </div>
          </div>
        </section>
      )}

      {/* 7. Three Steps */}
      <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-brand-600 dark:text-brand-400">SIMPLE BY DESIGN</p>
          <h2 className="mt-2 text-[32px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Your next opportunity in three steps</h2>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {[
            { num: '01', title: 'Create your profile', desc: 'Sign up as a job seeker or employer and complete your verified details.' },
            { num: '02', title: 'Discover the right role', desc: 'Search and filter live published vacancies by category, location, and type.' },
            { num: '03', title: 'Apply with confidence', desc: 'Submit your CV securely and track every decision in real time.' },
          ].map((s) => (
            <div key={s.num} className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-sm font-bold text-brand-600 dark:text-brand-400">
                {s.num}
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{s.title}</h3>
              <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Bottom Employer Gradient CTA Banner */}
      <section className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-8 lg:px-12">
        <div
          className="flex flex-col items-start justify-between gap-6 rounded-2xl p-8 text-white sm:flex-row sm:items-center sm:p-12"
          style={{ background: 'linear-gradient(120deg, #0B193D 0%, #12398A 100%)' }}
        >
          <div>
            <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#BFDBFE]">
              FOR EMPLOYERS
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight">Build your best team yet.</h2>
            <p className="mt-2 max-w-lg text-sm text-[#CBD5E1]">
              Publish structured job vacancies, review applications in one workspace, and track every hiring stage transparently.
            </p>
          </div>
          <Link
            to="/register?role=Employer"
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-brand-600 shadow-sm transition-colors hover:bg-brand-50"
          >
            Start hiring today <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 9. About (2x2 cards) */}
      <section id="about" className="border-t border-slate-100 dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-brand-600 dark:text-brand-400">ABOUT JOBCONNECT</p>
            <h2 className="mt-2 text-[32px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">Better connections. Brighter careers.</h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {[
              { title: 'Our mission', desc: 'Make recruitment transparent, structured, and accessible for candidates and growing employers.' },
              { title: 'Our vision', desc: 'One trusted workspace managing every vacancy, CV upload, and status decision seamlessly.' },
              { title: 'Privacy by design', desc: 'Uploaded CVs and supporting documents are stored privately with strict role-based authorization.' },
              { title: 'Transparent progress', desc: 'Every application tracks complete timestamped status history from submission to decision.' },
            ].map((item) => (
              <div key={item.title} className="flex gap-4 rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-brand-600 dark:text-brand-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{item.title}</h3>
                  <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Contact Section */}
      <section id="contact" className="mx-auto max-w-[1280px] px-4 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-brand-600 dark:text-brand-400">GET IN TOUCH</p>
            <h2 className="mt-2 text-[32px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5F9]">We’re here to help.</h2>
            <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">Have questions about posting a vacancy, managing applicants, or submitting an application?</p>
            <div className="mt-6 space-y-3 text-sm text-[#475569] dark:text-[#CBD5E1]">
              <p className="flex items-center gap-2.5"><Mail className="h-4.5 w-4.5 text-brand-600 dark:text-brand-400" /> support@jobconnect.com</p>
              <p className="flex items-center gap-2.5"><MessageSquare className="h-4.5 w-4.5 text-brand-600 dark:text-brand-400" /> Monday–Friday, 9:00 AM–6:00 PM</p>
            </div>
          </div>

          <form onSubmit={handleContact} className="rounded-2xl border border-[#E2E8F0] dark:border-[#263554] bg-white dark:bg-[#131D31] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <h3 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Send us a message</h3>
            {contactSent && (
              <p className="rounded-lg bg-[#DCFCE7] dark:bg-[#166534]/50 px-3 py-2 text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
                Thank you! Your message has been received.
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <input placeholder="Your name" required className="input-field" />
              <input type="email" placeholder="Email address" required className="input-field" />
            </div>
            <input placeholder="Subject" required className="input-field" />
            <textarea rows={3} placeholder="How can we help?" required className="input-field" />
            <button type="submit" className="btn-primary w-full rounded-xl">
              Send message <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
