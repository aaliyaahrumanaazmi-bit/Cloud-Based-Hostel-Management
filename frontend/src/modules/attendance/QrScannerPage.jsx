
import { useCallback, useEffect, useState } from 'react';
import {
  QrCode, ShieldAlert, ShieldCheck, Clock3,
  ArrowDownToLine, ArrowUpFromLine, RefreshCw,
  ScanLine, Bell, CheckCircle2, AlertCircle,
  Activity, History, Radio, Fingerprint,
} from 'lucide-react';
import { apiRequest } from '../../api/client';

const DEMO_TOKENS = [
  'HOSTEL-QR-AARAV101',
  'HOSTEL-QR-KABIR042',
  'HOSTEL-QR-PRIYA019',
];

export default function QrScannerPage() {
  const [qrToken, setQrToken] = useState(DEMO_TOKENS[0]);
  const [direction, setDirection] = useState('');
  const [simulateLate, setSimulateLate] = useState(false);
  const [logs, setLogs] = useState([]);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);

  const loadLogs = useCallback(async () => {
    try {
      const res = await apiRequest('/attendance/logs');
      setLogs(Array.isArray(res.data) ? res.data : []);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load attendance logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleScan = async (e) => {
    e.preventDefault();
    setError('');
    setScanResult(null);
    setScanning(true);

    try {
      let timestamp;

      if (simulateLate) {
        const lateDate = new Date();
        lateDate.setHours(23, 15, 0, 0);
        timestamp = lateDate.toISOString();
      }

      const res = await apiRequest('/attendance/scan', {
        method: 'POST',
        body: {
          qrToken: qrToken.trim(),
          ...(direction ? { direction } : {}),
          ...(timestamp ? { timestamp } : {}),
        },
      });

      setScanResult(res);
      await loadLogs();
    } catch (err) {
      setError(err.message || 'Unable to verify QR scan.');
    } finally {
      setScanning(false);
    }
  };

  const totalScans = logs.length;
  const lateScans = logs.filter((log) => log.isLate).length;
  const entryScans = logs.filter((log) => log.direction === 'ENTRY').length;
  const exitScans = logs.filter((log) => log.direction === 'EXIT').length;

  const formatDate = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
  };

  const stats = [
    { label: 'Total Gate Scans', value: totalScans, icon: QrCode, color: 'text-blue-300', bg: 'bg-blue-400/10' },
    { label: 'Campus Entries', value: entryScans, icon: ArrowDownToLine, color: 'text-emerald-300', bg: 'bg-emerald-400/10' },
    { label: 'Campus Exits', value: exitScans, icon: ArrowUpFromLine, color: 'text-indigo-300', bg: 'bg-indigo-400/10' },
    { label: 'Late Arrivals', value: lateScans, icon: ShieldAlert, color: 'text-rose-300', bg: 'bg-rose-400/10' },
  ];

  return (
    <div className="space-y-6 pb-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1730] via-[#142b50] to-[#234777] p-6 text-white shadow-xl sm:p-8">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-52 w-52 rounded-full bg-indigo-400/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-100">
              <Radio className="h-3.5 w-3.5" />
              CAMPUS SECURITY SYSTEM
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              QR Gate Pass Scanner
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/75">
              Verify student gate passes, manage campus entry and exit,
              and monitor late curfew arrivals from one dashboard.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-blue-100/80">
              <span className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                API Verification
              </span>
              <span className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2">
                <Activity className="h-4 w-4 text-blue-300" />
                Live Log Refresh
              </span>
            </div>
          </div>
          <div className="flex h-24 w-24 shrink-0 items-center justify-center self-start rounded-3xl border border-white/15 bg-white/10 shadow-inner md:self-center">
            <QrCode className="h-14 w-14 text-blue-100" />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className={`rounded-xl p-2.5 ${item.bg}`}>
                  <Icon className={`h-5 w-5 ${item.color}`} />
                </div>
                <span className="text-2xl font-bold tabular-nums text-slate-900">{item.value}</span>
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500 sm:text-sm">{item.label}</p>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <form onSubmit={handleScan} className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Gate Checkpoint</h2>
              <p className="mt-1 text-xs text-slate-500">Verify a student's QR pass</p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3">
              <Fingerprint className="h-6 w-6 text-blue-700" />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">QR Token or Scanned JSON Payload</label>
            <input
              type="text"
              required
              value={qrToken}
              onChange={(e) => setQrToken(e.target.value)}
              placeholder="HOSTEL-QR-..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-mono text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            />
            <div className="mt-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Demo tokens</p>
              <div className="flex flex-wrap gap-2">
                {DEMO_TOKENS.map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => setQrToken(token)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-medium transition ${
                      qrToken === token
                        ? 'border-blue-300 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-200 hover:bg-blue-50'
                    }`}
                  >
                    {token.replace('HOSTEL-QR-', '')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">Scan Direction</label>
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            >
              <option value="">Auto-toggle (based on last scan)</option>
              <option value="ENTRY">ENTRY — Hostel Return</option>
              <option value="EXIT">EXIT — Leaving Campus</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-rose-100 bg-rose-50/70 p-3.5">
            <input
              type="checkbox"
              checked={simulateLate}
              onChange={(e) => setSimulateLate(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-rose-600"
            />
            <span>
              <span className="block text-xs font-semibold text-rose-800">Simulate late curfew scan</span>
              <span className="mt-1 block text-[11px] leading-5 text-rose-700/80">
                Sends a test timestamp of 23:15 to test late-arrival alerts.
              </span>
            </span>
          </label>

          <button
            type="submit"
            disabled={scanning || !qrToken.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#172b52] to-[#28518b] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/15 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {scanning ? (
              <><RefreshCw className="h-4 w-4 animate-spin" />Verifying Scan...</>
            ) : (
              <><ShieldCheck className="h-4 w-4" />Verify & Log Gate Scan</>
            )}
          </button>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {scanResult && (
            <div className={`rounded-xl border p-4 ${
              scanResult.data?.isLate
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}>
              <div className="flex items-center gap-2">
                {scanResult.data?.isLate
                  ? <ShieldAlert className="h-5 w-5" />
                  : <CheckCircle2 className="h-5 w-5" />}
                <p className="text-sm font-bold">{scanResult.message || 'Scan processed'}</p>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-current/10 pt-3 text-xs">
                <span>Parent Notified</span>
                <span className="font-semibold">{scanResult.data?.parentNotified ? 'Yes (SES/SNS)' : 'No'}</span>
              </div>
            </div>
          )}

          <p className="text-center text-[10px] text-slate-400">
            Verification uses the connected hostel attendance API.
          </p>
        </form>

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm xl:col-span-3">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-blue-700" />
                <h2 className="text-lg font-bold text-slate-900">Recent Gate Logs</h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">Latest recorded student movements</p>
            </div>
            <button
              type="button"
              onClick={loadLogs}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-slate-50/80 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Student</th>
                  <th className="px-4 py-3.5 font-semibold">Direction</th>
                  <th className="px-4 py-3.5 font-semibold">Time</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan="4" className="px-5 py-12 text-center text-xs text-slate-500">Loading gate logs...</td></tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="px-5 py-12 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100">
                        <Clock3 className="h-6 w-6 text-slate-400" />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-slate-700">No gate records yet</p>
                      <p className="mt-1 text-xs text-slate-400">Successful scans will appear here.</p>
                    </td>
                  </tr>
                ) : logs.map((log) => (
                  <tr key={log.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">{log.student?.user?.name || 'Unknown Student'}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{log.student?.rollNumber || 'No roll number'}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                        log.direction === 'ENTRY' ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'
                      }`}>
                        {log.direction === 'ENTRY'
                          ? <ArrowDownToLine className="h-3 w-3" />
                          : <ArrowUpFromLine className="h-3 w-3" />}
                        {log.direction || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500">{formatDate(log.timestamp)}</td>
                    <td className="px-4 py-4">
                      {log.isLate ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-700">
                          <ShieldAlert className="h-3.5 w-3.5" />Late Curfew
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />On Time
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-3">
            <span className="text-[11px] text-slate-500">Attendance records from server</span>
            <span className="text-[11px] font-semibold text-slate-600">{logs.length} records</span>
          </div>
        </div>
      </section>

      <section className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
        <div className="rounded-lg bg-white p-2">
          <Bell className="h-4 w-4 text-blue-700" />
        </div>
        <div>
          <p className="text-xs font-bold text-blue-900">Campus Security Monitoring</p>
          <p className="mt-1 text-xs leading-5 text-blue-800/75">
            Gate scans are recorded through the attendance service. Parent
            notification status is displayed based on the server response.
          </p>
        </div>
      </section>
    </div>
  );
}
