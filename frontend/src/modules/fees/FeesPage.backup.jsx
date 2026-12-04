
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CreditCard,
  FileText,
  Search,
  Plus,
  RefreshCw,
  IndianRupee,
  Wallet,
  Clock3,
  AlertCircle,
  CheckCircle2,
  X,
  CalendarDays,
  ReceiptText,
  ArrowUpRight,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const initialInvoice = () => ({
  studentId: '',
  semester: 'Autumn 2026 Hostel Fee',
  amount: 39000,
  dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10),
});

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10';

const getStatus = (status) => String(status || '').toUpperCase();

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const formatDate = (date) => {
  if (!date) return '—';

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? '—'
    : parsed.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
};

export default function FeesPage() {
  const { user } = useAuth();

  const role = String(user?.role || '').toUpperCase();
  const isStaff = role === 'ADMIN' || role === 'WARDEN';

  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [invoiceForm, setInvoiceForm] = useState(initialInvoice);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processingId, setProcessingId] = useState('');
  const [remindingId, setRemindingId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');

  const notify = (text, error = false) => {
    setMessage(text);
    setIsError(error);
  };

  const loadFees = useCallback(async () => {
    setLoading(true);

    try {
      const res = await apiRequest('/fees');
      setFees(Array.isArray(res.data) ? res.data : []);

      if (isStaff) {
        const stuRes = await apiRequest('/students');
        const studentList = Array.isArray(stuRes.data) ? stuRes.data : [];

        setStudents(studentList);

        setInvoiceForm((prev) => ({
          ...prev,
          studentId: prev.studentId || studentList[0]?.id || '',
        }));
      }
    } catch (err) {
      notify(err.message || 'Unable to load fee information.', true);
    } finally {
      setLoading(false);
    }
  }, [isStaff]);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  const stats = useMemo(() => {
    const total = fees.reduce(
      (sum, fee) => sum + Number(fee.amount || 0),
      0
    );

    const paidFees = fees.filter(
      (fee) => getStatus(fee.status) === 'PAID'
    );

    const overdueFees = fees.filter(
      (fee) => getStatus(fee.status) === 'OVERDUE'
    );

    const pendingFees = fees.filter((fee) => {
      const status = getStatus(fee.status);
      return status !== 'PAID' && status !== 'OVERDUE';
    });

    return {
      total,
      paid: paidFees.reduce(
        (sum, fee) => sum + Number(fee.amount || 0),
        0
      ),
      overdue: overdueFees.reduce(
        (sum, fee) => sum + Number(fee.amount || 0),
        0
      ),
      pending: pendingFees.reduce(
        (sum, fee) => sum + Number(fee.amount || 0),
        0
      ),
      paidCount: paidFees.length,
      pendingCount: pendingFees.length,
      overdueCount: overdueFees.length,
    };
  }, [fees]);

  const filteredFees = useMemo(() => {
    return fees.filter((fee) => {
      const studentName = fee.student?.user?.name || '';
      const rollNumber = fee.student?.rollNumber || '';
      const semester = fee.semester || '';

      const text = `${studentName} ${rollNumber} ${semester}`.toLowerCase();
      const status = getStatus(fee.status);

      const matchesSearch = text.includes(search.toLowerCase());

      let matchesFilter = true;

      if (filter === 'PAID') {
        matchesFilter = status === 'PAID';
      } else if (filter === 'PENDING') {
        matchesFilter = status === 'PENDING';
      } else if (filter === 'OVERDUE') {
        matchesFilter = status === 'OVERDUE';
      }

      return matchesSearch && matchesFilter;
    });
  }, [fees, search, filter]);

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      await apiRequest('/fees', {
        method: 'POST',
        body: invoiceForm,
      });

      notify('Fee invoice created successfully.');

      setInvoiceForm((prev) => ({
        ...initialInvoice(),
        studentId: prev.studentId,
      }));

      setShowForm(false);
      await loadFees();
    } catch (err) {
      notify(err.message || 'Unable to create invoice.', true);
    } finally {
      setSaving(false);
    }
  };

  const handlePay = async (feeId) => {
    setProcessingId(feeId);

    try {
      const orderRes = await apiRequest(`/fees/${feeId}/create-order`, {
        method: 'POST',
      });

      if (orderRes.simulatedCheckout) {
        await apiRequest(`/fees/${feeId}/verify`, {
          method: 'POST',
          body: {
            razorpayOrderId: orderRes.order.id,
            razorpayPaymentId:
              orderRes.simulatedCheckout.razorpayPaymentId,
            razorpaySignature:
              orderRes.simulatedCheckout.razorpaySignature,
          },
        });

        notify('Payment verified and receipt generated!');
        setFilter('ALL');
        await loadFees();
      } else {
        notify(
          'Payment order created. Live payment checkout is not configured yet.',
          true
        );
      }
    } catch (err) {
      notify(err.message || 'Payment could not be completed.', true);
    } finally {
      setProcessingId('');
    }
  };

  const handleRemind = async (feeId) => {
    setRemindingId(feeId);

    try {
      const res = await apiRequest(`/fees/${feeId}/remind`, {
        method: 'POST',
      });

      notify(res.message || 'Fee reminder processed.');
      await loadFees();
    } catch (err) {
      notify(err.message || 'Unable to send reminder.', true);
    } finally {
      setRemindingId('');
    }
  };

  const statusStyle = (statusValue) => {
    const status = getStatus(statusValue);

    if (status === 'PAID') {
      return 'bg-emerald-50 text-emerald-700 ring-emerald-600/10';
    }

    if (status === 'OVERDUE') {
      return 'bg-rose-50 text-rose-700 ring-rose-600/10';
    }

    return 'bg-amber-50 text-amber-800 ring-amber-600/10';
  };

  return (
    <div className="space-y-7 pb-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101b38] via-[#172b55] to-[#263f78] p-6 text-white shadow-xl shadow-slate-900/10 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-indigo-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-100">
              <Wallet size={14} />
              FINANCE & PAYMENTS
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Hostel Fees & Receipts
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-300">
              Track fee invoices, monitor payment status and access payment
              receipts from one centralized dashboard.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={loadFees}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? 'animate-spin' : ''}
              />
              Refresh
            </button>

            {isStaff && (
              <button
                onClick={() => setShowForm((prev) => !prev)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#172b55] transition hover:bg-indigo-50"
              >
                {showForm ? <X size={17} /> : <Plus size={17} />}
                {showForm ? 'Close Form' : 'Create Invoice'}
              </button>
            )}
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: 'Total Invoiced',
              value: formatCurrency(stats.total),
              icon: IndianRupee,
            },
            {
              label: 'Total Collected',
              value: formatCurrency(stats.paid),
              icon: CheckCircle2,
            },
            {
              label: 'Pending Amount',
              value: formatCurrency(stats.pending),
              icon: Clock3,
            },
            {
              label: 'Overdue Amount',
              value: formatCurrency(stats.overdue),
              icon: AlertCircle,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-300">
                    {item.label}
                  </span>
                  <Icon size={16} className="text-indigo-200" />
                </div>

                <p className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {message && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
            isError
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {isError ? (
            <AlertCircle size={19} />
          ) : (
            <CheckCircle2 size={19} />
          )}

          <p className="flex-1">{message}</p>

          <button
            onClick={() => setMessage('')}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {isStaff && showForm && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ReceiptText size={21} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                Create Fee Invoice
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Issue a hostel fee invoice to a registered student
              </p>
            </div>
          </div>

          <form
            onSubmit={handleCreateInvoice}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="sm:col-span-2">
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Student
              </label>

              <select
                required
                value={invoiceForm.studentId}
                onChange={(e) =>
                  setInvoiceForm({
                    ...invoiceForm,
                    studentId: e.target.value,
                  })
                }
                className={inputClass}
              >
                <option value="">Select student</option>

                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.user?.name} ({student.rollNumber})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Semester / Fee Description
              </label>

              <input
                required
                value={invoiceForm.semester}
                onChange={(e) =>
                  setInvoiceForm({
                    ...invoiceForm,
                    semester: e.target.value,
                  })
                }
                className={inputClass}
                placeholder="e.g. Autumn 2026 Hostel Fee"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Amount (INR)
              </label>

              <input
                type="number"
                min="1"
                required
                value={invoiceForm.amount}
                onChange={(e) =>
                  setInvoiceForm({
                    ...invoiceForm,
                    amount: Number(e.target.value),
                  })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Due Date
              </label>

              <input
                type="date"
                required
                value={invoiceForm.dueDate}
                onChange={(e) =>
                  setInvoiceForm({
                    ...invoiceForm,
                    dueDate: e.target.value,
                  })
                }
                className={inputClass}
              />
            </div>

            <div className="flex flex-wrap items-end gap-3 sm:col-span-2 lg:col-span-4">
              <button
                type="submit"
                disabled={saving || !students.length}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus size={17} />
                {saving ? 'Creating Invoice...' : 'Issue Invoice'}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              {!students.length && (
                <p className="text-xs text-rose-600">
                  No registered students available.
                </p>
              )}
            </div>
          </form>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Paid Invoices
            </span>
            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats.paidCount}
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            Successfully paid
          </p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Pending Invoices
            </span>
            <Clock3 size={18} className="text-amber-600" />
          </div>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats.pendingCount}
          </p>
          <p className="mt-1 text-xs text-amber-700">
            Awaiting payment
          </p>
        </div>

        <div className="rounded-2xl border border-rose-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Overdue Invoices
            </span>
            <AlertCircle size={18} className="text-rose-600" />
          </div>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats.overdueCount}
          </p>
          <p className="mt-1 text-xs text-rose-700">
            Require attention
          </p>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Payment Records
            </p>

            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Fee Transactions
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              View invoices, payment status and receipts
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or semester..."
              className={`${inputClass} pl-10`}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-4 sm:px-6">
          {[
            { label: 'All', value: 'ALL' },
            { label: 'Paid', value: 'PAID' },
            { label: 'Pending', value: 'PENDING' },
            { label: 'Overdue', value: 'OVERDUE' },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                filter === item.value
                  ? 'bg-[#172b55] text-white shadow-md'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-14 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : filteredFees.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <FileText size={35} className="mx-auto text-slate-300" />

            <h3 className="mt-3 font-bold text-slate-800">
              No fee records found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Try another search or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-bold">Student</th>
                  <th className="px-5 py-4 font-bold">Semester</th>
                  <th className="px-5 py-4 font-bold">Amount</th>
                  <th className="px-5 py-4 font-bold">Due Date</th>
                  <th className="px-5 py-4 font-bold">Status</th>
                  <th className="px-5 py-4 text-right font-bold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredFees.map((fee) => {
                  const status = getStatus(fee.status);
                  const isPaid = status === 'PAID';

                  return (
                    <tr
                      key={fee.id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-bold text-indigo-700">
                            {(fee.student?.user?.name || 'S')
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div>
                            <p className="font-bold text-slate-800">
                              {fee.student?.user?.name || 'Student'}
                            </p>

                            <p className="mt-0.5 text-xs text-slate-500">
                              {fee.student?.rollNumber || '—'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="max-w-[190px] truncate font-medium text-slate-700">
                          {fee.semester}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-bold tabular-nums text-slate-900">
                        {formatCurrency(fee.amount)}
                      </td>

                      <td className="px-5 py-4">
                        <span className="flex items-center gap-2 text-xs text-slate-600">
                          <CalendarDays
                            size={14}
                            className="text-slate-400"
                          />
                          {formatDate(fee.dueDate)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold ring-1 ring-inset ${statusStyle(status)}`}
                        >
                          {status || 'UNKNOWN'}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        {isPaid ? (
                          <a
                            href={`/api/fees/${fee.id}/receipt?format=html`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                          >
                            <FileText size={14} />
                            Receipt
                            <ArrowUpRight size={12} />
                          </a>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            {!isStaff && (
                              <button
                                onClick={() => handlePay(fee.id)}
                                disabled={
                                  !!processingId ||
                                  !!remindingId ||
                                  loading
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <CreditCard size={14} />
                                {processingId === fee.id
                                  ? 'Processing...'
                                  : 'Pay Now'}
                              </button>
                            )}

                            {isStaff && (
                              <button
                                onClick={() => handleRemind(fee.id)}
                                disabled={
                                  !!remindingId ||
                                  !!processingId ||
                                  loading
                                }
                                title="Send fee reminder"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                              >
                                <Bell size={14} />
                                {remindingId === fee.id
                                  ? 'Sending...'
                                  : 'Remind'}
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500 sm:flex-row sm:items-center">
          <span>
            Showing {filteredFees.length} of {fees.length} fee records
          </span>

          <span className="flex items-center gap-1">
            <FileText size={13} />
            Paid invoices include receipt access
          </span>
        </div>
      </section>

      <p className="text-center text-xs text-slate-400">
        Demo payments use the existing simulated checkout configuration when
        live Razorpay keys are not configured.
      </p>
    </div>
  );<td className="px-5 py-4 text-right">
  {isPaid ? (
    <a
      href={`/api/fees/${fee.id}/receipt?format=html`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
    >
      <FileText size={14} />
      Receipt
      <ArrowUpRight size={12} />
    </a>
  ) : (
    <div className="flex items-center justify-end gap-2">
      {isStudent && (
        <button
          onClick={() => handlePay(fee.id)}
          disabled={!!processingId || !!remindingId || loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CreditCard size={14} />
          {processingId === fee.id ? 'Processing...' : 'Pay Now'}
        </button>
      )}

      {isStaff && (
        <button
          onClick={() => handleRemind(fee.id)}
          disabled={!!remindingId || !!processingId || loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
        >
          <Bell size={14} />
          {remindingId === fee.id ? 'Sending...' : 'Remind'}
        </button>
      )}

      {!isStudent && !isStaff && (
        <span className="text-xs text-rose-600">
          Account role not recognized
        </span>
      )}
    </div>
  )}
</td>