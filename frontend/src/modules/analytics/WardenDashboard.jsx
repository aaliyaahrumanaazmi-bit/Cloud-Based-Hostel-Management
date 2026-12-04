
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  BedDouble,
  IndianRupee,
  MessageSquare,
  Users,
  RefreshCw,
  ArrowUpRight,
  AlertCircle,
  CheckCircle2,
  Clock,
  Building2,
  CalendarDays,
} from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function WardenDashboard() {
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [roomsResult, studentsResult, feesResult, complaintsResult, attendanceResult] =
        await Promise.allSettled([
          apiRequest('/rooms'),
          apiRequest('/students'),
          apiRequest('/fees'),
          apiRequest('/complaints'),
          apiRequest('/attendance/logs'),
        ]);

      const extract = (result) => {
        if (result.status !== 'fulfilled') return [];
        const value = result.value;
        if (Array.isArray(value)) return value;
        if (Array.isArray(value?.data)) return value.data;
        if (Array.isArray(value?.rooms)) return value.rooms;
        if (Array.isArray(value?.students)) return value.students;
        if (Array.isArray(value?.fees)) return value.fees;
        if (Array.isArray(value?.complaints)) return value.complaints;
        if (Array.isArray(value?.logs)) return value.logs;
        return [];
      };

      setData({
        rooms: extract(roomsResult),
        students: extract(studentsResult),
        fees: extract(feesResult),
        complaints: extract(complaintsResult),
        attendance: extract(attendanceResult),
      });

      if ([roomsResult, studentsResult, feesResult, complaintsResult, attendanceResult]
        .every((item) => item.status === 'rejected')) {
        setError('Dashboard data could not be loaded. Please check your connection.');
      }
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = useMemo(() => {
    if (!data) return [];

    const rooms = data.rooms;
    const students = data.students;
    const fees = data.fees;
    const complaints = data.complaints;
    const attendance = data.attendance;

    const occupiedBeds = rooms.reduce(
      (sum, room) => sum + Number(room.occupiedBeds ?? room.occupied ?? 0), 0
    );
    const totalBeds = rooms.reduce(
      (sum, room) => sum + Number(room.capacity ?? room.totalBeds ?? 0), 0
    );

    const pendingFees = fees.filter((fee) =>
      !['PAID', 'COMPLETED', 'SUCCESS'].includes(
        String(fee.status || '').toUpperCase()
      )
    );

    const openComplaints = complaints.filter((complaint) =>
      !['RESOLVED', 'CLOSED', 'COMPLETED'].includes(
        String(complaint.status || '').toUpperCase()
      )
    );

    return [
      {
        label: 'Total Students',
        value: students.length,
        icon: Users,
        color: 'text-blue-600',
        bg: 'bg-blue-50',
        route: '/students',
      },
      {
        label: 'Room Occupancy',
        value: totalBeds ? `${Math.round((occupiedBeds / totalBeds) * 100)}%` : 'N/A',
        detail: `${occupiedBeds} / ${totalBeds} beds`,
        icon: BedDouble,
        color: 'text-violet-600',
        bg: 'bg-violet-50',
        route: '/rooms',
      },
      {
        label: 'Pending Fees',
        value: pendingFees.length,
        icon: IndianRupee,
        color: 'text-amber-600',
        bg: 'bg-amber-50',
        route: '/fees',
      },
      {
        label: 'Open Complaints',
        value: openComplaints.length,
        icon: MessageSquare,
        color: 'text-rose-600',
        bg: 'bg-rose-50',
        route: '/complaints',
      },
      {
        label: 'Attendance Logs',
        value: attendance.length,
        icon: Activity,
        color: 'text-emerald-600',
        bg: 'bg-emerald-50',
        route: '/scanner',
      },
    ];
  }, [data]);

  const recentComplaints = useMemo(
    () => (data?.complaints || []).slice(0, 5),
    [data]
  );

  return (
    <div className="min-h-screen space-y-8 bg-slate-50/50 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
            Administration
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Warden Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Monitor hostel operations, students and daily activities.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh data
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Loading dashboard data...
        </div>
      ) : (
        <>
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Hostel Overview</h2>
              <span className="text-xs text-slate-400">Live API data</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {stats.map((card) => {
                const Icon = card.icon;

                return (
                  <button
                    key={card.label}
                    onClick={() => navigate(card.route)}
                    className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between">
                      <div className={`rounded-xl p-3 ${card.bg} ${card.color}`}>
                        <Icon size={21} />
                      </div>
                      <ArrowUpRight
                        size={18}
                        className="text-slate-300 transition group-hover:text-blue-600"
                      />
                    </div>

                    <p className="mt-5 text-sm font-medium text-slate-500">
                      {card.label}
                    </p>
                    <p className="mt-1 text-3xl font-bold text-slate-900">
                      {card.value}
                    </p>
                    {card.detail && (
                      <p className="mt-1 text-xs text-slate-400">{card.detail}</p>
                    )}
                    <p className="mt-3 text-xs font-semibold text-blue-600">
                      View details →
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Hostel Operations Review
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Quick access to important management modules.
                  </p>
                </div>
                <Building2 className="text-blue-600" size={24} />
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  { label: 'Manage Rooms', description: 'Room allocation and availability', icon: BedDouble, route: '/rooms' },
                  { label: 'Student Directory', description: 'View and manage student records', icon: Users, route: '/students' },
                  { label: 'Fee Management', description: 'Track payments and pending fees', icon: IndianRupee, route: '/fees' },
                  { label: 'Complaints', description: 'Review and resolve student issues', icon: MessageSquare, route: '/complaints' },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.label}
                      onClick={() => navigate(item.route)}
                      className="flex items-center gap-4 rounded-xl border border-slate-100 p-4 text-left transition hover:border-blue-200 hover:bg-blue-50/50"
                    >
                      <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
                        <Icon size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-800">{item.label}</p>
                        <p className="mt-1 text-xs text-slate-500">{item.description}</p>
                      </div>
                      <ArrowUpRight size={17} className="text-slate-400" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                  <CalendarDays size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">System Status</h2>
                  <p className="text-xs text-slate-500">Dashboard connection</p>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3 rounded-xl bg-emerald-50 p-4">
                <CheckCircle2 size={20} className="text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold text-emerald-800">
                    Dashboard loaded
                  </p>
                  <p className="text-xs text-emerald-700">
                    API data retrieval completed
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                <Clock size={20} className="text-slate-500" />
                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    Last refreshed
                  </p>
                  <p className="text-xs text-slate-500">Use Refresh data to reload</p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Recent Complaints
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Latest complaint records from the system.
                </p>
              </div>
              <button
                onClick={() => navigate('/complaints')}
                className="text-sm font-semibold text-blue-600 hover:text-blue-800"
              >
                View all →
              </button>
            </div>

            {recentComplaints.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                No complaint records available.
              </p>
            ) : (
              <div className="space-y-3">
                {recentComplaints.map((complaint, index) => (
                  <div
                    key={complaint.id || index}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {complaint.title || complaint.subject || 'Complaint'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {complaint.category || 'General'} · {complaint.status || 'Status unavailable'}
                      </p>
                    </div>
                    <span className="text-xs text-slate-400">
                      {complaint.createdAt
                        ? new Date(complaint.createdAt).toLocaleDateString()
                        : 'Date unavailable'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
