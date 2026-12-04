
import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Upload,
  Plus,
  RefreshCw,
  Search,
  MessageSquare,
  ShieldCheck,
  Wrench,
  Zap,
  Droplets,
  Wifi,
  Sparkles,
  Sofa,
  MoreHorizontal,
  X,
  Image as ImageIcon,
} from 'lucide-react';

import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const TIMELINE_STEPS = [
  'RAISED',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
];

const CATEGORIES = [
  { value: 'ELECTRICAL', label: 'Electrical', icon: Zap },
  { value: 'PLUMBING', label: 'Plumbing', icon: Droplets },
  { value: 'INTERNET', label: 'Internet / Wi-Fi', icon: Wifi },
  { value: 'CLEANING', label: 'Cleaning', icon: Sparkles },
  { value: 'FURNITURE', label: 'Furniture', icon: Sofa },
  { value: 'OTHER', label: 'Other', icon: MoreHorizontal },
];

function formatCountdown(slaDeadline, status, nowMs) {
  if (status === 'RESOLVED') return 'Completed within SLA';
  if (!slaDeadline) return 'SLA deadline unavailable';

  const deadline = new Date(slaDeadline).getTime();

  if (Number.isNaN(deadline)) return 'SLA deadline unavailable';

  const diff = deadline - nowMs;

  if (diff <= 0) return 'SLA breached — Escalation required';

  const hrs = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((diff % (1000 * 60)) / 1000);

  return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s left`;
}

function getStatusStyle(status) {
  switch (status) {
    case 'RESOLVED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'ESCALATED':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'IN_PROGRESS':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'ASSIGNED':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    default:
      return 'bg-amber-50 text-amber-700 border-amber-200';
  }
}

function getCategoryIcon(category) {
  const item = CATEGORIES.find((item) => item.value === category);
  return item?.icon || Wrench;
}

function formatStatus(status) {
  return (status || 'RAISED').replaceAll('_', ' ');
}

function StatCard({ title, value, description, icon: Icon, iconStyle }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>
        <div className={`rounded-xl p-3 ${iconStyle}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export default function ComplaintsPage() {
  const { user } = useAuth();
  const isStaff = user?.role === 'ADMIN' || user?.role === 'WARDEN';

  const [complaints, setComplaints] = useState([]);
  const [nowMs, setNowMs] = useState(Date.now());

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('ELECTRICAL');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);

  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState('success');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const loadComplaints = useCallback(async () => {
    try {
      const res = await apiRequest('/complaints');
      setComplaints(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setFeedback(err.message || 'Unable to load complaints.');
      setFeedbackType('error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();

    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, [loadComplaints]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitting) return;

    setFeedback('');
    setSubmitting(true);

    try {
      const formData = new FormData();

      formData.append('title', title);
      formData.append('category', category);
      formData.append('description', description);

      if (photo) {
        formData.append('photo', photo);
      }

      await apiRequest('/complaints', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });

      setTitle('');
      setCategory('ELECTRICAL');
      setDescription('');
      setPhoto(null);
      setShowForm(false);

      setFeedback('Complaint submitted successfully. Your ticket has been registered.');
      setFeedbackType('success');

      await loadComplaints();
    } catch (err) {
      setFeedback(err.message || 'Unable to submit complaint.');
      setFeedbackType('error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    if (updatingId) return;

    setUpdatingId(id);
    setFeedback('');

    try {
      await apiRequest(`/complaints/${id}/status`, {
        method: 'PATCH',
        body: { status },
      });

      setFeedback(`Complaint status updated to ${formatStatus(status)}.`);
      setFeedbackType('success');

      await loadComplaints();
    } catch (err) {
      setFeedback(err.message || 'Unable to update complaint status.');
      setFeedbackType('error');
    } finally {
      setUpdatingId(null);
    }
  };

  const totalComplaints = complaints.length;
  const resolvedCount = complaints.filter(
    (item) => item.status === 'RESOLVED'
  ).length;
  const activeCount = complaints.filter(
    (item) => item.status !== 'RESOLVED'
  ).length;
  const escalatedCount = complaints.filter(
    (item) => item.status === 'ESCALATED'
  ).length;

  const filteredComplaints = complaints.filter((ticket) => {
    const matchesSearch = [
      ticket.title,
      ticket.description,
      ticket.category,
      ticket.status,
      ticket.assignedTo?.name,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' || ticket.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen space-y-7 pb-8">

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 right-1/3 h-64 w-64 rounded-full bg-indigo-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100">
              <ShieldCheck className="h-4 w-4" />
              Hostel Support Center
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Complaints & Maintenance
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/80">
              {isStaff
                ? 'Manage maintenance tickets, monitor SLA deadlines and keep hostel operations running smoothly.'
                : 'Report maintenance issues, track your ticket progress and stay updated on every resolution.'}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-blue-100/80">
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                48-hour SLA tracking
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Live status updates
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={loadComplaints}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            {!isStaff && (
              <button
                type="button"
                onClick={() => setShowForm((value) => !value)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-blue-50"
              >
                {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {showForm ? 'Close Form' : 'Raise Complaint'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Feedback */}
      {feedback && (
        <div
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
            feedbackType === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedbackType === 'error' ? (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <p className="flex-1">{feedback}</p>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="opacity-60 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Tickets"
          value={totalComplaints}
          description="All registered complaints"
          icon={MessageSquare}
          iconStyle="bg-blue-50 text-blue-700"
        />
        <StatCard
          title="Active Tickets"
          value={activeCount}
          description="Awaiting resolution"
          icon={Clock}
          iconStyle="bg-amber-50 text-amber-700"
        />
        <StatCard
          title="Resolved"
          value={resolvedCount}
          description="Successfully completed"
          icon={CheckCircle2}
          iconStyle="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          title="Escalated"
          value={escalatedCount}
          description="Require attention"
          icon={AlertCircle}
          iconStyle="bg-rose-50 text-rose-700"
        />
      </section>

      {/* New Complaint Form */}
      {!isStaff && showForm && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-100 p-2.5 text-blue-700">
                <Wrench className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  Raise a Maintenance Ticket
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Provide details so the maintenance team can help you.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Issue Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Example: Fan regulator not working"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Complaint Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                >
                  {CATEGORIES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue clearly. Include your room number or location..."
                className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
              <p className="mt-1 text-right text-xs text-slate-400">
                {description.length}/2000
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Supporting Photo
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-5 py-6 text-center transition hover:border-blue-400 hover:bg-blue-50/40">
                <div className="mb-2 rounded-xl bg-blue-100 p-3 text-blue-700">
                  <ImageIcon className="h-6 w-6" />
                </div>
                <span className="text-sm font-semibold text-slate-700">
                  {photo ? photo.name : 'Click to upload a photo'}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  Image files only
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setPhoto(e.target.files?.[0] || null)}
                />
              </label>

              {photo && (
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  className="mt-2 text-xs font-semibold text-rose-600 hover:text-rose-700"
                >
                  Remove selected photo
                </button>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-900/15 transition hover:from-blue-800 hover:to-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {submitting ? 'Submitting...' : 'Submit Complaint'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Complaint List Header */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {isStaff ? 'Complaint Management' : 'My Complaints'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Monitor ticket progress and service-level deadlines.
            </p>
          </div>

          <span className="text-xs font-medium text-slate-500">
            {filteredComplaints.length} ticket(s) displayed
          </span>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search complaints..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="ALL">All statuses</option>
            <option value="RAISED">Raised</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="ESCALATED">Escalated</option>
          </select>
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <RefreshCw className="mx-auto h-8 w-8 animate-spin text-blue-600" />
            <p className="mt-3 text-sm font-medium text-slate-600">
              Loading complaints...
            </p>
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredComplaints.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <MessageSquare className="h-7 w-7" />
            </div>
            <h3 className="mt-4 font-bold text-slate-900">
              {complaints.length === 0
                ? 'No complaints yet'
                : 'No matching complaints'}
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
              {complaints.length === 0
                ? 'New maintenance tickets will appear here after submission.'
                : 'Try changing your search or status filter.'}
            </p>
          </div>
        )}

        {/* Complaint Cards */}
        {!loading && filteredComplaints.map((ticket) => {
          const isEscalated = ticket.status === 'ESCALATED';
          const isResolved = ticket.status === 'RESOLVED';
          const currentIndex = isEscalated
            ? 2
            : TIMELINE_STEPS.indexOf(ticket.status);

          const CategoryIcon = getCategoryIcon(ticket.category);

          const countdown = formatCountdown(
            ticket.slaDeadline,
            ticket.status,
            nowMs
          );

          const isBreached =
            !isResolved &&
            ticket.slaDeadline &&
            new Date(ticket.slaDeadline).getTime() <= nowMs;

          return (
            <article
              key={ticket.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="space-y-5 p-5 sm:p-6">
                {/* Ticket Top */}
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="flex min-w-0 gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <CategoryIcon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-600">
                          {ticket.category}
                        </span>

                        <span
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-bold ${getStatusStyle(ticket.status)}`}
                        >
                          {formatStatus(ticket.status)}
                        </span>
                      </div>

                      <h3 className="break-words text-base font-bold text-slate-900 sm:text-lg">
                        {ticket.title}
                      </h3>

                      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-500">
                        {ticket.description}
                      </p>

                      {ticket.assignedTo && (
                        <p className="mt-2 text-xs font-medium text-slate-500">
                          Assigned to:{' '}
                          <span className="text-slate-800">
                            {ticket.assignedTo.name}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* SLA */}
                  <div
                    className={`flex shrink-0 items-center gap-2 self-start rounded-xl border px-3 py-2.5 text-xs font-bold ${
                      isEscalated || isBreached
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : isResolved
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {isEscalated || isBreached ? (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    ) : isResolved ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <Clock className="h-4 w-4 shrink-0" />
                    )}
                    <span>{countdown}</span>
                  </div>
                </div>

                {/* Photo */}
                {ticket.photoUrl && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Attached Photo
                    </p>
                    <a
                      href={ticket.photoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block overflow-hidden rounded-xl border border-slate-200"
                    >
                      <img
                        src={ticket.photoUrl}
                        alt="Complaint attachment"
                        className="h-36 w-48 object-cover transition hover:scale-105"
                      />
                    </a>
                  </div>
                )}

                {/* Timeline */}
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Ticket Progress
                    </p>
                    <span className="text-xs font-semibold text-slate-500">
                      {isResolved ? 'Completed' : isEscalated ? 'Escalated' : 'In progress'}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {TIMELINE_STEPS.map((step, index) => {
                      const active = index <= currentIndex;

                      return (
                        <div key={step} className="min-w-0">
                          <div
                            className={`mb-2 h-1.5 rounded-full ${
                              active
                                ? isEscalated && index === 2
                                  ? 'bg-rose-500'
                                  : 'bg-blue-600'
                                : 'bg-slate-200'
                            }`}
                          />
                          <p
                            className={`break-words text-[10px] font-bold sm:text-xs ${
                              active ? 'text-slate-800' : 'text-slate-400'
                            }`}
                          >
                            {formatStatus(step)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Staff Actions */}
                {isStaff && !isResolved && (
                  <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-800">
                        Manage Ticket
                      </p>
                      <p className="text-xs text-slate-500">
                        Update the current complaint status.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {['IN_PROGRESS', 'RESOLVED', 'ESCALATED']
                        .filter((status) => status !== ticket.status)
                        .map((nextStatus) => (
                          <button
                            key={nextStatus}
                            type="button"
                            disabled={updatingId === ticket.id || updatingId !== null}
                            onClick={() => handleStatusChange(ticket.id, nextStatus)}
                            className={`rounded-lg border px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              nextStatus === 'RESOLVED'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : nextStatus === 'ESCALATED'
                                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                  : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                            }`}
                          >
                            {updatingId === ticket.id
                              ? 'Updating...'
                              : formatStatus(nextStatus)}
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
