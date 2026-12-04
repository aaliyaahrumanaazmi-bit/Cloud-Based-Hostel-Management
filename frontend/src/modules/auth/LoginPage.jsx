
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Lock,
  Mail,
  ShieldCheck,
  Eye,
  EyeOff,
  GraduationCap,
  Users,
  Sparkles,
  ArrowRight,
  BedDouble,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { getDefaultRouteForRole } from '../../components/ProtectedRoute';

const DEMO_USERS = [
  {
    label: 'Student',
    email: 'aarav@hostel.edu',
    password: 'Student@123',
    role: 'STUDENT',
  },
  {
    label: 'Warden',
    email: 'warden@hostel.edu',
    password: 'Warden@123',
    role: 'WARDEN',
  },
  {
    label: 'Admin',
    email: 'admin@hostel.edu',
    password: 'Admin@123',
    role: 'ADMIN',
  },
  {
    label: 'Mess Staff',
    email: 'mess@hostel.edu',
    password: 'Mess@123',
    role: 'MESS_STAFF',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('aarav@hostel.edu');
  const [password, setPassword] = useState('Student@123');
  const [role, setRole] = useState('STUDENT');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const user = await login({ email, password, role });

      navigate(getDefaultRouteForRole(user.role), {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const applyDemoUser = (demo) => {
    setEmail(demo.email);
    setPassword(demo.password);
    setRole(demo.role);
    setError('');
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#07111f] p-4 text-white sm:p-6 lg:p-8">

      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-blue-600/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

      <div className="relative grid min-h-[650px] w-full max-w-6xl overflow-hidden rounded-[28px] border border-white/10 bg-white shadow-2xl shadow-blue-950/40 lg:grid-cols-2">

        {/* LEFT BRAND PANEL */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#102b4d] via-[#0c1c34] to-[#07111f] p-7 sm:p-10 lg:p-12">

          <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-0 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />

          <div className="relative z-10">

            {/* Brand */}
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400 text-[#07111f] shadow-lg shadow-cyan-500/20">
                <Building2 size={27} />
              </div>

              <div>
                <h2 className="text-xl font-extrabold tracking-wide">
                  CloudHostel
                </h2>
                <p className="text-[10px] font-semibold tracking-[0.2em] text-blue-200">
                  HOSTEL MANAGEMENT SYSTEM
                </p>
              </div>
            </div>

            {/* Hero */}
            <div className="mt-12 sm:mt-16">
              <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-cyan-300">
                <Sparkles size={14} />
                Smart Campus Living
              </span>

              <h1 className="mt-6 text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl">
                Your Hostel,
                <span className="mt-1 block text-cyan-300">
                  Smarter Living.
                </span>
              </h1>

              <p className="mt-5 max-w-md text-sm leading-7 text-blue-100/75 sm:text-base">
                Smart Living. Better Management. A connected hostel experience
                for students, wardens and administrators.
              </p>
            </div>
          </div>

          {/* Campus information */}
          <div className="relative z-10 mt-12">
            <div className="rounded-3xl border border-cyan-300/20 bg-[#102b4d]/80 p-5 shadow-xl backdrop-blur-sm sm:p-6">

              <div className="mb-6 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.2em] text-cyan-300">
                    YOUR CAMPUS
                  </p>
                  <p className="mt-1 text-xl font-bold text-white">
                    A place to belong.
                  </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-300">
                  <BedDouble size={27} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  {
                    title: 'Smart Campus',
                    subtitle: 'Connected Living',
                    icon: Building2,
                  },
                  {
                    title: 'Rooms',
                    subtitle: 'Easy Management',
                    icon: BedDouble,
                  },
                  {
                    title: 'Community',
                    subtitle: 'Better Experience',
                    icon: Users,
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.title}
                      className="min-w-0 rounded-xl border border-cyan-300/20 bg-blue-950/40 p-3 text-center"
                    >
                      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                        <Icon size={23} />
                      </div>

                      <p className="text-[11px] font-bold text-white sm:text-xs">
                        {item.title}
                      </p>

                      <p className="mt-1 text-[9px] text-blue-200 sm:text-[10px]">
                        {item.subtitle}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center gap-3 border-t border-white/10 pt-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-400/15 text-cyan-300">
                  <Users size={18} />
                </div>

                <span className="text-xs font-medium text-blue-100 sm:text-sm">
                  One platform. Every hostel need.
                </span>

                <CheckCircle2 className="ml-auto text-emerald-300" size={18} />
              </div>
            </div>
          </div>

          <p className="relative z-10 mt-8 text-[11px] text-blue-200/50">
            © 2026 CloudHostel. Smart Hostel Management.
          </p>
        </section>

        {/* RIGHT LOGIN PANEL */}
        <section className="flex items-center justify-center bg-[#f8fbff] px-6 py-10 text-slate-900 sm:px-10 lg:px-12">

          <div className="w-full max-w-md">

            {/* Header */}
            <div className="mb-8">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
                <GraduationCap size={27} />
              </div>

              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
                Welcome Back
              </p>

              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                Sign In
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Access your hostel account securely.
              </p>
            </div>

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Role */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Select Your Role
                </label>

                <div className="relative">
                  <ShieldCheck
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500"
                    size={18}
                  />

                  <select
                    value={role}
                    onChange={(event) => setRole(event.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  >
                    <option value="STUDENT">Student</option>
                    <option value="WARDEN">Warden</option>
                    <option value="ADMIN">Admin</option>
                    <option value="MESS_STAFF">Mess Staff</option>
                  </select>
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500"
                    size={18}
                  />

                  <input
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@hostel.edu"
                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Password
                </label>

                <div className="relative">
                  <Lock
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500"
                    size={18}
                  />

                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-12 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-blue-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:from-blue-800 hover:to-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            {/* Demo Accounts */}
            <div className="mt-8 border-t border-slate-200 pt-6">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Quick Demo Login
                </p>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
                  DEMO
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {DEMO_USERS.map((demo) => (
                  <button
                    key={demo.role}
                    type="button"
                    onClick={() => applyDemoUser(demo)}
                    className={`rounded-xl border p-3 text-left transition ${
                      role === demo.role
                        ? 'border-blue-400 bg-blue-50 ring-2 ring-blue-500/10'
                        : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/50'
                    }`}
                  >
                    <span className="block text-xs font-bold text-slate-800">
                      {demo.label}
                    </span>

                    <span className="mt-1 block truncate text-[10px] text-slate-500">
                      {demo.email}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-center text-[11px] text-slate-400">
              <ShieldCheck size={14} />
              Secure session protected with httpOnly JWT cookie.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
