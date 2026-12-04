
import { useEffect, useState } from 'react';
import { Users, Clock, CheckCircle2, RefreshCw } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const STATUS_STYLES = {
  PENDING: 'bg-amber-100 text-amber-700',
  APPROVED: 'bg-emerald-100 text-emerald-700',
  REJECTED: 'bg-rose-100 text-rose-700',
  INSIDE: 'bg-indigo-100 text-indigo-700',
  COMPLETED: 'bg-slate-100 text-slate-700',
};

function formatDate(value) {
  if (!value) return 'Not recorded';
  return new Date(value).toLocaleString();
}

export default function VisitorManagementPage() {
  const { user } = useAuth();
  const isStaff = ['WARDEN', 'ADMIN'].includes(user?.role);

  const [visitors, setVisitors] = useState([]);
  const [visitorName, setVisitorName] = useState('');
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadVisitors = async () => {
    try {
      const response = await apiRequest('/visitors');
      setVisitors(response.data || []);
      setFeedback('');
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVisitors();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setFeedback('');

    try {
      await apiRequest('/visitors', {
        method: 'POST',
        body: {
          visitorName,
          phone,
          purpose,
          visitDate,
        },
      });

      setVisitorName('');
      setPhone('');
      setPurpose('');
      setVisitDate('');

      setFeedback('Visitor request submitted successfully!');
      await loadVisitors();
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id, status) => {
    setFeedback('');

    try {
      await apiRequest(`/visitors/${id}/status`, {
        method: 'PATCH',
        body: { status },
      });

      setFeedback(`Visitor status updated: ${status}`);
      await loadVisitors();
    } catch (error) {
      setFeedback(error.message);
    }
  };

  const pendingCount = visitors.filter(
    (visitor) => visitor.status === 'PENDING'
  ).length;

  const insideCount = visitors.filter(
    (visitor) => visitor.status === 'INSIDE'
  ).length;

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Visitor Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage visitor requests, approvals, entry and exit records.
          </p>
        </div>

        <button
          onClick={loadVisitors}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Feedback */}
      {feedback && (
        <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-sm text-indigo-800">
          {feedback}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <Users className="w-8 h-8 text-indigo-600" />
            <div>
              <p className="text-xs text-slate-500">Total Requests</p>
              <p className="text-2xl font-bold text-slate-900">
                {visitors.length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <Clock className="w-8 h-8 text-amber-600" />
            <div>
              <p className="text-xs text-slate-500">Pending Approval</p>
              <p className="text-2xl font-bold text-slate-900">
                {pendingCount}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            <div>
              <p className="text-xs text-slate-500">Currently Inside</p>
              <p className="text-2xl font-bold text-slate-900">
                {insideCount}
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* Student Visitor Form */}
      {!isStaff && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4"
        >
          <h2 className="font-semibold text-slate-900">
            Submit New Visitor Request
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            <input
              required
              minLength={2}
              maxLength={100}
              value={visitorName}
              onChange={(event) => setVisitorName(event.target.value)}
              placeholder="Visitor full name"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />

            <input
              required
              type="tel"
              minLength={10}
              maxLength={15}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Visitor phone number"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />

            <input
              required
              type="datetime-local"
              value={visitDate}
              onChange={(event) => setVisitDate(event.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />

          </div>

          <textarea
            required
            minLength={3}
            maxLength={500}
            rows={3}
            value={purpose}
            onChange={(event) => setPurpose(event.target.value)}
            placeholder="Purpose of visit"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />

          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium"
          >
            {submitting ? 'Submitting...' : 'Submit Visitor Request'}
          </button>
        </form>
      )}

      {/* Visitor Requests */}
      <div className="space-y-4">
        <h2 className="font-semibold text-slate-900">
          {isStaff ? 'All Visitor Requests' : 'My Visitor Requests'}
        </h2>

        {loading ? (
          <p className="text-sm text-slate-500">
            Loading visitor requests...
          </p>
        ) : visitors.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 text-sm">
            No visitor requests found.
          </div>
        ) : (
          visitors.map((visitor) => (
            <div
              key={visitor.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4"
            >

              <div className="flex flex-col sm:flex-row justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    {visitor.visitorName}
                  </h3>

                  <p className="text-sm text-slate-500">
                    Phone: {visitor.phone}
                  </p>

                  <p className="text-sm text-slate-600 mt-1">
                    Purpose: {visitor.purpose}
                  </p>

                  {isStaff && (
                    <p className="text-sm text-slate-500 mt-1">
                      Student: {visitor.student?.user?.name || 'Student'}
                    </p>
                  )}
                </div>

                <span
                  className={`h-fit px-3 py-1 rounded-full text-xs font-semibold ${
                    STATUS_STYLES[visitor.status] || 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {visitor.status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-xs text-slate-400">Visit Date</p>
                  <p className="text-slate-700">
                    {formatDate(visitor.visitDate)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Entry Time</p>
                  <p className="text-slate-700">
                    {formatDate(visitor.entryAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Exit Time</p>
                  <p className="text-slate-700">
                    {formatDate(visitor.exitAt)}
                  </p>
                </div>
              </div>

              {visitor.visitorPassCode && (
                <div className="text-sm font-semibold text-emerald-700">
                  Visitor Pass: {visitor.visitorPassCode}
                </div>
              )}

              {/* Staff Actions */}
              {isStaff && (
                <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">

                  {visitor.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => updateStatus(visitor.id, 'APPROVED')}
                        className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                      >
                        Approve
                      </button>

                      <button
                        onClick={() => updateStatus(visitor.id, 'REJECTED')}
                        className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700"
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {visitor.status === 'APPROVED' && (
                    <button
                      onClick={() => updateStatus(visitor.id, 'INSIDE')}
                      className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
                    >
                      Mark Entry
                    </button>
                  )}

                  {visitor.status === 'INSIDE' && (
                    <button
                      onClick={() => updateStatus(visitor.id, 'COMPLETED')}
                      className="px-3 py-2 rounded-lg bg-slate-700 text-white text-xs font-medium hover:bg-slate-800"
                    >
                      Mark Exit
                    </button>
                  )}

                </div>
              )}

            </div>
          ))
        )}
      </div>
    </div>
  );
}
