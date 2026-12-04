
import { useEffect, useState } from 'react';
import {
  Users,
  UserPlus,
  Search,
  GraduationCap,
  BedDouble,
  Mail,
  Phone,
  Moon,
  BookOpen,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Building2,
  Filter,
  X,
} from 'lucide-react';
import { apiRequest } from '../../api/client';

const initialForm = {
  name: '',
  email: '',
  rollNumber: '',
  branch: 'CSE',
  year: 1,
  gender: 'MALE',
  guardianName: '',
  guardianEmail: '',
  guardianPhone: '',
  sleepSchedule: 'FLEXIBLE',
  studyHabit: 'QUIET',
};

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100';

const labelClass = 'mb-1.5 block text-xs font-semibold text-slate-600';

export default function StudentsDirectoryPage() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(initialForm);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [showForm, setShowForm] = useState(true);

  const loadStudents = async (query = '') => {
    try {
      setError('');
      const res = await apiRequest(
        `/students${query ? `?search=${encodeURIComponent(query)}` : ''}`
      );
      setStudents(res.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load students.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadStudents(search);
    }, 250);

    return () => clearTimeout(timer);
  }, [search]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');

    try {
      setRegistering(true);
      await apiRequest('/students', {
        method: 'POST',
        body: form,
      });

      setMsg('Student registered successfully!');
      setForm(initialForm);
      setShowForm(false);
      await loadStudents(search);
    } catch (err) {
      setError(err.message || 'Student registration failed.');
    } finally {
      setRegistering(false);
    }
  };

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  return (
    <div className="space-y-6 pb-8">

      {/* Page Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101a38] via-[#1a2c55] to-[#30477e] p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-24 h-64 w-64 rounded-full border-[32px] border-white/5" />
        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-100">
              <Users size={14} /> RESIDENT MANAGEMENT
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Student Directory
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100/80">
              Manage hostel residents, student profiles and roommate compatibility information.
            </p>
          </div>

          <button
            onClick={() => setShowForm((value) => !value)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#17264a] shadow-sm transition hover:bg-indigo-50"
          >
            {showForm ? <X size={17} /> : <UserPlus size={17} />}
            {showForm ? 'Close Registration' : 'Register Student'}
          </button>
        </div>
      </section>

      {/* Notifications */}
      {msg && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 size={19} />
          <span className="flex-1">{msg}</span>
          <button onClick={() => setMsg('')}><X size={16} /></button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle size={19} />
          <span className="flex-1">{error}</span>
          <button onClick={() => loadStudents(search)} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <Users size={23} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Students Found</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{students.length}</p>
            <p className="text-xs text-slate-400">Matching directory records</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
            <BedDouble size={23} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Allocated Students</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {students.filter((s) => s.allocations?.[0]?.room).length}
            </p>
            <p className="text-xs text-slate-400">Students with a room assignment</p>
          </div>
        </div>
      </div>

      {/* Registration Form */}
      {showForm && (
        <form
          onSubmit={handleRegister}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 p-5 sm:p-6">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <UserPlus size={20} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Register New Student</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Enter student and guardian information
              </p>
            </div>
          </div>

          <div className="space-y-6 p-5 sm:p-6">
            <div>
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
                <GraduationCap size={17} className="text-indigo-500" />
                Student Information
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className={labelClass}>Full Name *</label>
                  <input required placeholder="Enter full name" value={form.name} onChange={(e) => updateField('name', e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Student Email *</label>
                  <input required type="email" placeholder="student@email.com" value={form.email} onChange={(e) => updateField('email', e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Roll Number *</label>
                  <input required placeholder="Enter roll number" value={form.rollNumber} onChange={(e) => updateField('rollNumber', e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Branch *</label>
                  <input required placeholder="e.g. CSE" value={form.branch} onChange={(e) => updateField('branch', e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Academic Year</label>
                  <select value={form.year} onChange={(e) => updateField('year', Number(e.target.value))} className={inputClass}>
                    <option value={1}>Year 1</option>
                    <option value={2}>Year 2</option>
                    <option value={3}>Year 3</option>
                    <option value={4}>Year 4</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Gender</label>
                  <select value={form.gender} onChange={(e) => updateField('gender', e.target.value)} className={inputClass}>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Sleep Schedule</label>
                  <select value={form.sleepSchedule} onChange={(e) => updateField('sleepSchedule', e.target.value)} className={inputClass}>
                    <option value="EARLY_BIRD">Early Bird</option>
                    <option value="NIGHT_OWL">Night Owl</option>
                    <option value="FLEXIBLE">Flexible</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Study Habit</label>
                  <select value={form.studyHabit} onChange={(e) => updateField('studyHabit', e.target.value)} className={inputClass}>
                    <option value="QUIET">Quiet Study</option>
                    <option value="GROUP_STUDY">Group Study</option>
                    <option value="MUSIC_OK">Music OK</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
                <Phone size={17} className="text-indigo-500" />
                Guardian Information
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className={labelClass}>Guardian Name *</label>
                  <input required placeholder="Guardian full name" value={form.guardianName} onChange={(e) => updateField('guardianName', e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Guardian Email *</label>
                  <input required type="email" placeholder="guardian@email.com" value={form.guardianEmail} onChange={(e) => updateField('guardianEmail', e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Guardian Phone *</label>
                  <input required type="tel" placeholder="Phone number" value={form.guardianPhone} onChange={(e) => updateField('guardianPhone', e.target.value)} className={inputClass} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => setForm(initialForm)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Clear Form
              </button>
              <button
                type="submit"
                disabled={registering}
                className="inline-flex items-center gap-2 rounded-xl bg-[#192c58] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:opacity-60"
              >
                {registering ? <RefreshCw size={16} className="animate-spin" /> : <UserPlus size={16} />}
                {registering ? 'Registering...' : 'Register Student'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Directory */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <Users size={20} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Registered Students</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Search and view hostel resident records
              </p>
            </div>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, roll no, email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin text-indigo-500" />
            Loading student records...
          </div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Users size={26} />
            </div>
            <h3 className="mt-4 font-bold text-slate-800">No students found</h3>
            <p className="mt-1 text-sm text-slate-500">
              {search ? 'Try another search term.' : 'Registered students will appear here.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-4 font-bold">Student</th>
                  <th className="px-5 py-4 font-bold">Academic Details</th>
                  <th className="px-5 py-4 font-bold">Room Allocation</th>
                  <th className="px-5 py-4 font-bold">Sleep Schedule</th>
                  <th className="px-5 py-4 font-bold">Study Habit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => {
                  const room = s.allocations?.[0]?.room;

                  return (
                    <tr key={s.id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-700">
                            {s.user?.name?.charAt(0)?.toUpperCase() || 'S'}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800">{s.user?.name || 'Student'}</p>
                            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                              <Mail size={12} /> {s.user?.email || '—'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">{s.rollNumber}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {s.branch} · Year {s.year}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        {room ? (
                          <div className="flex items-center gap-2">
                            <Building2 size={16} className="text-emerald-600" />
                            <div>
                              <p className="font-semibold text-slate-800">{room.roomNumber}</p>
                              <p className="text-xs text-slate-500">{room.block?.name || 'Hostel'}</p>
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                            Unallocated
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700">
                          <Moon size={13} />
                          {s.sleepSchedule || 'Flexible'}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700">
                          <BookOpen size={13} />
                          {s.studyHabit || 'Not set'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500 sm:flex-row sm:items-center">
          <span>Showing {students.length} student record(s)</span>
          <span className="inline-flex items-center gap-1.5">
            <Filter size={13} /> Live search
          </span>
        </div>
      </section>
    </div>
  );
}
