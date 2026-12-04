
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  BedDouble, Clock, CreditCard, QrCode, ShieldAlert, Users,
  ArrowUpRight, CheckCircle2, AlertCircle, RefreshCw,
  GraduationCap, CalendarDays, Activity, Moon, BookOpen,
  Sparkles, Receipt, Wallet,
} from 'lucide-react';
import { apiRequest } from '../../api/client';

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

const money = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN')}`;

function SectionHeading({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
          <Icon size={19} />
        </div>
        <div>
          <h2 className="font-bold text-slate-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, detail, tone = 'indigo' }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    sky: 'bg-sky-50 text-sky-600',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className={`rounded-xl p-2.5 ${tones[tone]}`}>
          <Icon size={20} />
        </div>
        <ArrowUpRight size={17} className="text-slate-300" />
      </div>
      <p className="mt-4 text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{detail}</p>
    </div>
  );
}

export default function StudentDashboard() {
  const [profile, setProfile] = useState(null);
  const [qrPass, setQrPass] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [prefs, setPrefs] = useState({
    sleepSchedule: 'FLEXIBLE',
    studyHabit: 'QUIET',
    cleanlinessLevel: 4,
  });

  const loadData = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);

    try {
      setErrorMsg('');
      const [profRes, qrRes] = await Promise.all([
        apiRequest('/students/me'),
        apiRequest('/attendance/my-qr'),
      ]);

      setProfile(profRes.data);
      setPrefs({
        sleepSchedule: profRes.data.sleepSchedule || 'FLEXIBLE',
        studyHabit: profRes.data.studyHabit || 'QUIET',
        cleanlinessLevel: profRes.data.cleanlinessLevel ?? 4,
      });
      setQrPass(qrRes.data);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePayNow = async (feeId) => {
    try {
      setPaying(true);
      setStatusMsg('Initializing Razorpay test checkout...');

      const orderRes = await apiRequest(`/fees/${feeId}/create-order`, {
        method: 'POST',
      });

      if (orderRes.simulatedCheckout) {
        await apiRequest(`/fees/${feeId}/verify`, {
          method: 'POST',
          body: {
            razorpayOrderId: orderRes.order.id,
            razorpayPaymentId: orderRes.simulatedCheckout.razorpayPaymentId,
            razorpaySignature: orderRes.simulatedCheckout.razorpaySignature,
          },
        });

        setStatusMsg('Payment verified & receipt generated!');
        await loadData();
      } else {
        setStatusMsg('Payment order created. Continue using the configured checkout flow.');
      }
    } catch (err) {
      setStatusMsg(err.message || 'Payment could not be completed.');
    } finally {
      setPaying(false);
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();

    if (!profile?.id) return;

    try {
      setSavingPrefs(true);
      await apiRequest(`/students/${profile.id}`, {
        method: 'PATCH',
        body: prefs,
      });

      setStatusMsg('Roommate compatibility preferences updated!');
      await loadData();
    } catch (err) {
      setStatusMsg(err.message || 'Could not save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
        <div className="h-11 w-11 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
        <p className="text-sm font-medium text-slate-500">Loading your hostel dashboard...</p>
      </div>
    );
  }

  if (errorMsg && !profile) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="mx-auto mb-3 text-rose-500" size={34} />
        <h2 className="font-bold text-slate-900">Dashboard unavailable</h2>
        <p className="mt-2 text-sm text-slate-500">{errorMsg}</p>
        <button
          onClick={() => loadData(true)}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <RefreshCw size={16} /> Try Again
        </button>
      </div>
    );
  }

  const activeAllocation = profile?.allocations?.[0];
  const room = activeAllocation?.room;

  const roommates = room?.allocations
    ?.filter((a) => a.student?.id !== profile?.id)
    .map((a) => a.student) || [];

  const latestPendingFee = profile?.fees?.find((f) => f.status !== 'PAID');
  const latestPaidFee = profile?.fees?.find((f) => f.status === 'PAID');

  // Use QR endpoint logs if profile attendance logs are empty.
  const attendanceLogs = profile?.attendanceLogs?.length
    ? profile.attendanceLogs
    : qrPass?.recentLogs || [];

  const paidCount = profile?.fees?.filter((f) => f.status === 'PAID').length || 0;

  return (
    <div className="space-y-6 pb-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101a38] via-[#182a52] to-[#263e78] p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-indigo-400/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-indigo-100">
              <Sparkles size={14} /> STUDENT PORTAL
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Welcome back, {profile?.user?.name || 'Student'}!
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100/80">
              Your hostel life, room information, payments and gate activity — all in one place.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs text-indigo-100">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2">
                <GraduationCap size={15} /> {profile?.branch || 'Branch not available'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2">
                <CalendarDays size={15} /> Year {profile?.year || '—'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2">
                Roll No: {profile?.rollNumber || '—'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
            <Link
              to="/complaints"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#17264a] transition hover:bg-indigo-50"
            >
              Raise Complaint <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {statusMsg && (
        <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-800">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <p className="flex-1">{statusMsg}</p>
          <button onClick={() => setStatusMsg('')} className="font-bold text-indigo-500">✕</button>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <AlertCircle size={17} /> {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BedDouble} label="Room Allocation" value={room ? room.roomNumber : 'Pending'} detail={room ? (room.block?.name || 'Assigned room') : 'Awaiting allocation'} tone="indigo" />
        <StatCard icon={Wallet} label="Pending Fees" value={latestPendingFee ? money(latestPendingFee.amount) : '₹0'} detail={latestPendingFee ? latestPendingFee.semester : 'No pending payment'} tone="amber" />
        <StatCard icon={CheckCircle2} label="Payments Completed" value={paidCount} detail="Paid fee records" tone="emerald" />
        <StatCard icon={Activity} label="Gate Activity" value={attendanceLogs.length} detail="Recorded attendance logs" tone="sky" />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <SectionHeading icon={BedDouble} title="Room Details" subtitle="Your accommodation information" />
          {room ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl bg-gradient-to-br from-[#17264a] to-[#304a80] p-5 text-white">
                <p className="text-xs font-medium text-indigo-200">ASSIGNED ROOM</p>
                <h3 className="mt-2 text-3xl font-extrabold">{room.roomNumber}</h3>
                <p className="mt-1 text-sm text-indigo-100">{room.block?.name || 'Hostel Block'}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="rounded-lg bg-white/10 px-3 py-1.5 text-xs">Floor {room.floor}</span>
                  <span className="rounded-lg bg-white/10 px-3 py-1.5 text-xs">{room.roomType}</span>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                <div>
                  <p className="text-xs text-slate-500">Monthly Rent</p>
                  <p className="mt-1 font-bold text-slate-900">{money(room.monthlyRent)}</p>
                </div>
                {activeAllocation?.matchScore != null && (
                  <div className="rounded-xl bg-emerald-50 px-3 py-2 text-right">
                    <p className="text-lg font-extrabold text-emerald-700">{activeAllocation.matchScore}%</p>
                    <p className="text-[10px] font-semibold text-emerald-600">MATCH</p>
                  </div>
                )}
              </div>
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
                    <Users size={17} className="text-indigo-500" /> Roommates
                  </p>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">{roommates.length}</span>
                </div>
                {roommates.length > 0 ? (
                  <div className="space-y-2">
                    {roommates.map((mate) => (
                      <div key={mate.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                            {mate.user?.name?.charAt(0)?.toUpperCase() || 'S'}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">{mate.user?.name || 'Student'}</p>
                            <p className="text-xs text-slate-500">{mate.branch} · Y{mate.year}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No roommates currently assigned.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <AlertCircle className="mb-3 text-amber-600" size={26} />
              <h3 className="font-bold text-amber-900">Allocation Pending</h3>
              <p className="mt-2 text-sm leading-6 text-amber-800">Your room allocation is pending. Contact your Warden for assistance.</p>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <SectionHeading icon={QrCode} title="QR Gate Pass" subtitle="Your hostel entry pass" />
          <div className="mt-5 flex justify-center">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              {qrPass?.qrToken ? (
                <QRCodeSVG
                  value={JSON.stringify({ qrToken: qrPass.qrToken, rollNumber: profile?.rollNumber })}
                  size={180}
                  level="H"
                />
              ) : (
                <div className="flex h-[180px] w-[180px] items-center justify-center text-center text-xs text-slate-400">
                  QR token unavailable
                </div>
              )}
            </div>
          </div>
          <div className="mt-4 text-center">
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${qrPass?.currentStatus === 'INSIDE' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
              <span className="h-2 w-2 rounded-full bg-current" />
              {qrPass?.currentStatus || 'Status unavailable'}
            </span>
            <p className="mt-3 break-all font-mono text-xs text-slate-500">{qrPass?.qrToken || 'QR token unavailable'}</p>
          </div>
          <div className="mt-5 space-y-3">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <div className="rounded-lg bg-rose-50 p-2 text-rose-600"><Clock size={18} /></div>
              <div>
                <p className="text-xs text-slate-500">Daily Curfew Time</p>
                <p className="text-sm font-bold text-slate-900">{qrPass?.curfewTime || '22:00'}</p>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              <ShieldAlert size={16} className="mt-0.5 shrink-0" />
              Late entry alerts may be sent to parents according to hostel settings.
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <SectionHeading
            icon={CreditCard}
            title="Fee Status"
            subtitle="Manage your hostel payments"
            action={<Link to="/fees" className="text-xs font-bold text-indigo-600 hover:text-indigo-800">View All →</Link>}
          />
          {latestPendingFee ? (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-800">{latestPendingFee.semester}</span>
                <span className="rounded-full bg-amber-200 px-2.5 py-1 text-[10px] font-extrabold text-amber-900">{latestPendingFee.status}</span>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">{money(latestPendingFee.amount)}</p>
              <div className="mt-3 flex items-center gap-2 text-xs text-amber-800">
                <CalendarDays size={15} /> Due by {formatDate(latestPendingFee.dueDate)}
              </div>
              <button
                onClick={() => handlePayNow(latestPendingFee.id)}
                disabled={paying}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#192c58] px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {paying ? <><RefreshCw size={16} className="animate-spin" /> Processing...</> : <><CreditCard size={16} /> Pay Now · Test Mode</>}
              </button>
              <p className="mt-2 text-center text-[10px] text-amber-700">Razorpay test checkout</p>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
              <CheckCircle2 className="mx-auto text-emerald-600" size={34} />
              <h3 className="mt-3 font-bold text-emerald-900">All Clear!</h3>
              <p className="mt-1 text-sm text-emerald-700">All hostel fees are up to date.</p>
            </div>
          )}
          {latestPaidFee && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2">
                <Receipt size={17} className="text-emerald-600" />
                <p className="text-sm font-bold text-slate-800">Latest Payment</p>
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-700">{latestPaidFee.semester}</p>
              <p className="mt-1 text-xs text-slate-500">Receipt: {latestPaidFee.receiptNumber || 'Generated'}</p>
              <a href={`/api/fees/${latestPaidFee.id}/receipt?format=html`} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline">
                View Receipt <ArrowUpRight size={14} />
              </a>
            </div>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeading icon={Activity} title="Recent Gate Activity" subtitle="Your latest hostel entry and exit records" />
        {attendanceLogs.length ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-3 py-3 font-semibold">Direction</th>
                  <th className="px-3 py-3 font-semibold">Timestamp</th>
                  <th className="px-3 py-3 font-semibold">Curfew Status</th>
                </tr>
              </thead>
              <tbody>
                {attendanceLogs.map((log) => (
                  <tr key={log.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-3 py-4">
                      <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">{log.direction}</span>
                    </td>
                    <td className="px-3 py-4 text-slate-600">{formatDateTime(log.timestamp)}</td>
                    <td className="px-3 py-4">
                      {log.isLate ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"><AlertCircle size={13} /> Late Entry</span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><CheckCircle2 size={13} /> On Time</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-5 rounded-xl bg-slate-50 p-8 text-center">
            <Clock className="mx-auto text-slate-300" size={30} />
            <p className="mt-3 text-sm font-semibold text-slate-700">No gate activity yet</p>
            <p className="mt-1 text-xs text-slate-500">Your gate scans will appear here after a real gate scan.</p>
          </div>
        )}
      </section>

      <form onSubmit={handleSavePreferences} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <SectionHeading icon={Users} title="Roommate Preferences" subtitle="Help us understand your living and study habits" />
          <button type="submit" disabled={savingPrefs} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#192c58] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:opacity-60">
            {savingPrefs ? <><RefreshCw size={15} className="animate-spin" /> Saving...</> : <><CheckCircle2 size={15} /> Save Preferences</>}
          </button>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 p-4">
            <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-700"><Moon size={16} className="text-indigo-500" /> Sleep Schedule</label>
            <select value={prefs.sleepSchedule} onChange={(e) => setPrefs({ ...prefs, sleepSchedule: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
              <option value="EARLY_BIRD">Early Bird</option>
              <option value="NIGHT_OWL">Night Owl</option>
              <option value="FLEXIBLE">Flexible</option>
            </select>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-700"><BookOpen size={16} className="text-indigo-500" /> Study Habit</label>
            <select value={prefs.studyHabit} onChange={(e) => setPrefs({ ...prefs, studyHabit: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
              <option value="QUIET">Quiet Study</option>
              <option value="GROUP_STUDY">Group Study</option>
              <option value="MUSIC_OK">Music OK</option>
            </select>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-700"><Sparkles size={16} className="text-indigo-500" /> Cleanliness (1–5)</label>
            <input
              type="number"
              min={1}
              max={5}
              value={prefs.cleanlinessLevel}
              onChange={(e) => setPrefs({ ...prefs, cleanlinessLevel: Math.min(5, Math.max(1, Number(e.target.value))) })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>
      </form>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link to="/mess" className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-orange-50 p-3 text-orange-600"><BookOpen size={21} /></div>
            <div>
              <p className="font-bold text-slate-900">Today's Mess Menu</p>
              <p className="mt-1 text-xs text-slate-500">Check your daily meals</p>
            </div>
          </div>
          <ArrowUpRight className="text-slate-400 transition group-hover:text-indigo-600" />
        </Link>
        <Link to="/fees" className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600"><CreditCard size={21} /></div>
            <div>
              <p className="font-bold text-slate-900">Fee Management</p>
              <p className="mt-1 text-xs text-slate-500">View payments and receipts</p>
            </div>
          </div>
          <ArrowUpRight className="text-slate-400 transition group-hover:text-indigo-600" />
        </Link>
      </section>
    </div>
  );
}
