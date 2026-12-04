
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Utensils,
  CalendarDays,
  Clock3,
  RefreshCw,
  Plus,
  CheckCircle2,
  XCircle,
  Star,
  Users,
  ChefHat,
  Leaf,
  ClipboardList,
  MessageSquare,
  AlertCircle,
  Loader2,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const MEALS = ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'];

const MEAL_LABELS = {
  BREAKFAST: 'Breakfast',
  LUNCH: 'Lunch',
  SNACKS: 'Snacks',
  DINNER: 'Dinner',
};

const MEAL_TIMES = {
  BREAKFAST: '7:00 AM – 9:00 AM',
  LUNCH: '12:00 PM – 2:00 PM',
  SNACKS: '4:00 PM – 5:30 PM',
  DINNER: '7:30 PM – 9:30 PM',
};

const today = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
};

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
}

function StatCard({ label, value, icon: Icon, tone, detail }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className={`rounded-xl p-3 ${tone}`}>
          <Icon className="h-5 w-5" />
        </div>
        <span className="text-2xl font-bold tabular-nums text-slate-900">
          {value}
        </span>
      </div>
      <p className="mt-4 text-sm font-semibold text-slate-700">{label}</p>
      {detail && <p className="mt-1 text-xs text-slate-400">{detail}</p>}
    </div>
  );
}

function MealCard({ menu, isStaff, onOptIn, onFeedback, busy }) {
  const [rating, setRating] = useState(menu.myFeedback?.rating || 5);
  const [comment, setComment] = useState(menu.myFeedback?.comment || '');
  const [showFeedback, setShowFeedback] = useState(false);

  const optedIn = menu.myOptIn !== false;

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:shadow-md">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-blue-600">
            {menu.dayOfWeek || formatDate(menu.date)}
          </span>
          <h3 className="mt-1 text-base font-bold text-slate-900">
            {MEAL_LABELS[menu.mealType] || menu.mealType}
          </h3>
        </div>
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
          <Utensils className="h-5 w-5" />
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <CalendarDays className="h-3.5 w-3.5" />
          {formatDate(menu.date)}
          <span className="text-slate-300">•</span>
          <Clock3 className="h-3.5 w-3.5" />
          {MEAL_TIMES[menu.mealType] || 'Scheduled meal'}
        </div>

        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Today's Menu
          </p>
          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
            {menu.items}
          </p>
        </div>

        {menu.calories != null && (
          <div className="inline-flex rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
            {menu.calories} kcal
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {menu.optInCount || 0} opted in
            </span>
            {menu.avgRating != null && (
              <span className="inline-flex items-center gap-1 text-amber-600">
                <Star className="h-3.5 w-3.5 fill-current" />
                {menu.avgRating}
              </span>
            )}
          </div>

          {!isStaff && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onOptIn(menu.id, !optedIn)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                optedIn
                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {optedIn ? '✓ Opted In' : '+ Opt In'}
            </button>
          )}
        </div>

        {!isStaff && (
          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowFeedback(!showFeedback)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 hover:text-blue-900"
            >
              <MessageSquare className="h-4 w-4" />
              {menu.myFeedback ? 'Update Feedback' : 'Rate This Meal'}
            </button>

            {showFeedback && (
              <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4">
                <label className="block text-xs font-semibold text-slate-700">
                  Your rating
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((number) => (
                    <button
                      key={number}
                      type="button"
                      onClick={() => setRating(number)}
                      className={`rounded-lg p-1 ${
                        number <= rating ? 'text-amber-500' : 'text-slate-300'
                      }`}
                    >
                      <Star className={`h-6 w-6 ${number <= rating ? 'fill-current' : ''}`} />
                    </button>
                  ))}
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={500}
                  rows={2}
                  placeholder="Share your meal feedback..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs outline-none focus:border-blue-400"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onFeedback(menu.id, rating, comment)}
                  className="rounded-lg bg-[#1b3159] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  Submit Feedback
                </button>
              </div>
            )}
          </div>
        )}

        {isStaff && menu.feedbackCount > 0 && (
          <div className="border-t border-slate-100 pt-3">
            <p className="text-xs font-semibold text-slate-600">
              {menu.feedbackCount} student feedback responses
            </p>
            {menu.recentFeedbacks?.slice(0, 2).map((feedback) => (
              <p key={feedback.id} className="mt-2 text-xs text-slate-500">
                {feedback.student?.user?.name || 'Student'}: {feedback.comment || `${feedback.rating}/5 rating`}
              </p>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

export default function MessPage() {
  const { user } = useAuth();
  const isStaff = ['ADMIN', 'WARDEN', 'MESS_STAFF'].includes(user?.role);

  const [menus, setMenus] = useState([]);
  const [wastage, setWastage] = useState([]);
  const [wastageSummary, setWastageSummary] = useState({
    totalPreparedKg: 0,
    totalWastedKg: 0,
    wastagePercentage: 0,
  });

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showMenuForm, setShowMenuForm] = useState(false);

  const [menuForm, setMenuForm] = useState({
    date: today(),
    mealType: 'BREAKFAST',
    items: '',
    calories: 700,
  });

  const [wasteForm, setWasteForm] = useState({
    date: today(),
    mealType: 'LUNCH',
    preparedKg: '',
    wastedKg: '',
    remarks: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const menuResponse = await apiRequest('/mess/menu');
      setMenus(Array.isArray(menuResponse.data) ? menuResponse.data : []);

      if (isStaff) {
        const wasteResponse = await apiRequest('/mess/wastage');
        setWastage(Array.isArray(wasteResponse.data) ? wasteResponse.data : []);
        setWastageSummary(
          wasteResponse.summary || {
            totalPreparedKg: 0,
            totalWastedKg: 0,
            wastagePercentage: 0,
          }
        );
      }
    } catch (err) {
      setError(err.message || 'Unable to load mess information.');
    } finally {
      setLoading(false);
    }
  }, [isStaff]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const sortedMenus = useMemo(
    () =>
      [...menus].sort(
        (a, b) =>
          new Date(a.date).getTime() - new Date(b.date).getTime() ||
          MEALS.indexOf(a.mealType) - MEALS.indexOf(b.mealType)
      ),
    [menus]
  );

  const showMessage = (message) => {
    setNotice(message);
    setError('');
  };

  const handleOptIn = async (menuId, optedIn) => {
    setBusy(true);
    setError('');
    setNotice('');

    try {
      await apiRequest('/mess/opt-in', {
        method: 'POST',
        body: { menuId, optedIn },
      });
      showMessage(optedIn ? 'Meal opt-in saved successfully.' : 'Meal opt-out saved successfully.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to update meal preference.');
    } finally {
      setBusy(false);
    }
  };

  const handleFeedback = async (menuId, rating, comment) => {
    setBusy(true);
    setError('');
    setNotice('');

    try {
      await apiRequest('/mess/feedback', {
        method: 'POST',
        body: { menuId, rating, comment },
      });
      showMessage('Your meal feedback has been submitted.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to submit feedback.');
    } finally {
      setBusy(false);
    }
  };

  const handlePublishMenu = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');

    try {
      await apiRequest('/mess/menu', {
        method: 'POST',
        body: {
          date: menuForm.date,
          mealType: menuForm.mealType,
          items: menuForm.items.trim(),
          calories: Number(menuForm.calories),
        },
      });

      setMenuForm({
        date: today(),
        mealType: 'BREAKFAST',
        items: '',
        calories: 700,
      });
      setShowMenuForm(false);
      showMessage('Mess menu published successfully.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to publish menu.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecordWastage = async (event) => {
    event.preventDefault();

    const preparedKg = Number(wasteForm.preparedKg);
    const wastedKg = Number(wasteForm.wastedKg);

    if (wastedKg > preparedKg) {
      setError('Wasted quantity cannot exceed prepared quantity.');
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');

    try {
      await apiRequest('/mess/wastage', {
        method: 'POST',
        body: {
          date: wasteForm.date,
          mealType: wasteForm.mealType,
          preparedKg,
          wastedKg,
          remarks: wasteForm.remarks,
        },
      });

      setWasteForm({
        date: today(),
        mealType: 'LUNCH',
        preparedKg: '',
        wastedKg: '',
        remarks: '',
      });
      showMessage('Food wastage record saved successfully.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to save wastage record.');
    } finally {
      setBusy(false);
    }
  };

  const maxWaste = Math.max(
    1,
    ...wastage.map((record) => Number(record.preparedKg) || 0)
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101d3d] via-[#172e52] to-[#28537a] p-6 text-white shadow-xl sm:p-8">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-emerald-300/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-100">
              <ChefHat className="h-4 w-4" />
              CAMPUS DINING
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Mess & Menu Management
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/80">
              Manage daily meals, student preferences, food feedback and
              kitchen wastage from one dashboard.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isStaff && (
              <button
                type="button"
                onClick={() => setShowMenuForm(!showMenuForm)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-bold text-[#172b52] shadow-lg transition hover:bg-blue-50"
              >
                <Plus className="h-4 w-4" />
                Publish Menu
              </button>
            )}
            <div className="hidden h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/10 sm:flex">
              <Utensils className="h-8 w-8 text-emerald-100" />
            </div>
          </div>
        </div>
      </section>

      {/* Feedback */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Menu Form */}
      {isStaff && showMenuForm && (
        <form
          onSubmit={handlePublishMenu}
          className="space-y-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Publish Daily Menu</h2>
              <p className="mt-1 text-xs text-slate-500">
                Add or update a meal for the selected date.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMenuForm(false)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
            >
              <XCircle className="h-5 w-5" />
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              Menu Date
              <input
                type="date"
                required
                value={menuForm.date}
                onChange={(e) => setMenuForm({ ...menuForm, date: e.target.value })}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal outline-none focus:border-blue-400"
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Meal Type
              <select
                value={menuForm.mealType}
                onChange={(e) => setMenuForm({ ...menuForm, mealType: e.target.value })}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal outline-none focus:border-blue-400"
              >
                {MEALS.map((meal) => (
                  <option key={meal} value={meal}>{MEAL_LABELS[meal]}</option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-700 md:col-span-2">
              Menu Items
              <textarea
                required
                minLength={3}
                maxLength={500}
                rows={3}
                value={menuForm.items}
                onChange={(e) => setMenuForm({ ...menuForm, items: e.target.value })}
                placeholder="Example: Rice, Chapati, Dal, Vegetable curry, Salad..."
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal outline-none focus:border-blue-400"
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Calories (kcal)
              <input
                type="number"
                min="1"
                required
                value={menuForm.calories}
                onChange={(e) => setMenuForm({ ...menuForm, calories: e.target.value })}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal outline-none focus:border-blue-400"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1b3159] px-5 py-3 text-sm font-semibold text-white hover:bg-[#263f70] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Save Menu
          </button>
        </form>
      )}

      {/* Statistics */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Published Meals"
          value={menus.length}
          icon={Utensils}
          tone="bg-blue-50 text-blue-700"
          detail="Available menu entries"
        />
        <StatCard
          label="Student Opt-ins"
          value={menus.reduce((sum, menu) => sum + (menu.optInCount || 0), 0)}
          icon={Users}
          tone="bg-emerald-50 text-emerald-700"
          detail="Across published meals"
        />
        <StatCard
          label="Food Prepared"
          value={isStaff ? `${wastageSummary.totalPreparedKg || 0} kg` : '—'}
          icon={ChefHat}
          tone="bg-amber-50 text-amber-700"
          detail={isStaff ? 'Recorded kitchen quantity' : 'Staff analytics'}
        />
        <StatCard
          label="Food Wasted"
          value={isStaff ? `${wastageSummary.totalWastedKg || 0} kg` : '—'}
          icon={Leaf}
          tone="bg-rose-50 text-rose-700"
          detail={isStaff ? `${wastageSummary.wastagePercentage || 0}% wastage` : 'Staff analytics'}
        />
      </section>

      {/* Daily Menu */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Daily Meal Menu</h2>
            <p className="mt-1 text-xs text-slate-500">
              {isStaff
                ? 'Published meals and student feedback.'
                : 'View meals and manage your meal preferences.'}
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Menu
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading mess menu...
          </div>
        ) : sortedMenus.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <Utensils className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 font-semibold text-slate-700">No menus published yet</p>
            <p className="mt-1 text-xs text-slate-400">
              {isStaff ? 'Use Publish Menu to add the first meal.' : 'The mess team has not published any meals yet.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {sortedMenus.map((menu) => (
              <MealCard
                key={menu.id}
                menu={menu}
                isStaff={isStaff}
                onOptIn={handleOptIn}
                onFeedback={handleFeedback}
                busy={busy}
              />
            ))}
          </div>
        )}
      </section>

      {/* Staff Wastage */}
      {isStaff && (
        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Kitchen Wastage Analytics</h2>
            <p className="mt-1 text-xs text-slate-500">
              Track prepared food, wasted quantities and kitchen efficiency.
            </p>
          </div>

          <div className="grid gap-5 xl:grid-cols-5">
            <form
              onSubmit={handleRecordWastage}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2"
            >
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Record Food Wastage</h3>
                  <p className="text-[11px] text-slate-400">Daily kitchen report</p>
                </div>
              </div>

              <label className="block text-xs font-semibold text-slate-700">
                Date
                <input
                  type="date"
                  required
                  value={wasteForm.date}
                  onChange={(e) => setWasteForm({ ...wasteForm, date: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Meal Type
                <select
                  value={wasteForm.mealType}
                  onChange={(e) => setWasteForm({ ...wasteForm, mealType: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal"
                >
                  {MEALS.map((meal) => (
                    <option key={meal} value={meal}>{MEAL_LABELS[meal]}</option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Prepared (kg)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={wasteForm.preparedKg}
                    onChange={(e) => setWasteForm({ ...wasteForm, preparedKg: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Wasted (kg)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={wasteForm.wastedKg}
                    onChange={(e) => setWasteForm({ ...wasteForm, wastedKg: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal"
                  />
                </label>
              </div>

              <label className="block text-xs font-semibold text-slate-700">
                Remarks (optional)
                <textarea
                  maxLength={300}
                  rows={2}
                  value={wasteForm.remarks}
                  onChange={(e) => setWasteForm({ ...wasteForm, remarks: e.target.value })}
                  placeholder="Add kitchen notes..."
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal"
                />
              </label>

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b3159] px-4 py-3 text-sm font-semibold text-white hover:bg-[#263f70] disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Save Wastage Record
              </button>
            </form>

            {/* Wastage Chart */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">Prepared vs Wasted</h3>
                  <p className="mt-1 text-xs text-slate-500">Recorded quantities by meal</p>
                </div>
                <div className="rounded-xl bg-rose-50 p-2.5 text-rose-600">
                  <TrendingDown className="h-5 w-5" />
                </div>
              </div>

              {wastage.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  No wastage records available yet.
                </div>
              ) : (
                <div className="mt-6 space-y-5">
                  {wastage.slice(0, 8).map((record) => {
                    const prepared = Number(record.preparedKg) || 0;
                    const wasted = Number(record.wastedKg) || 0;
                    const preparedWidth = (prepared / maxWaste) * 100;
                    const wastedWidth = (wasted / maxWaste) * 100;

                    return (
                      <div key={record.id}>
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-slate-700">
                              {MEAL_LABELS[record.mealType] || record.mealType}
                            </p>
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              {formatDate(record.date)}
                            </p>
                          </div>
                          <p className="text-xs font-semibold text-slate-600">
                            {wasted} / {prepared} kg wasted
                          </p>
                        </div>
                        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{ width: `${preparedWidth}%` }}
                          />
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-rose-400"
                            style={{ width: `${wastedWidth}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-5 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
                  Prepared
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />
                  Wasted
                </span>
              </div>
            </div>
          </div>

          {/* Wastage Records */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h3 className="font-bold text-slate-900">Wastage Records</h3>
              <p className="mt-1 text-xs text-slate-500">
                Latest saved kitchen records
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-4 py-3">Meal</th>
                    <th className="px-4 py-3">Prepared</th>
                    <th className="px-4 py-3">Wasted</th>
                    <th className="px-4 py-3">Remarks</th>
                    <th className="px-4 py-3">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {wastage.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-5 py-10 text-center text-xs text-slate-400">
                        No records found.
                      </td>
                    </tr>
                  ) : (
                    wastage.map((record) => (
                      <tr key={record.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 text-xs text-slate-600">{formatDate(record.date)}</td>
                        <td className="px-4 py-3 text-xs font-semibold text-slate-700">{MEAL_LABELS[record.mealType] || record.mealType}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{record.preparedKg} kg</td>
                        <td className="px-4 py-3 text-xs font-semibold text-rose-600">{record.wastedKg} kg</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{record.remarks || '—'}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{record.recordedBy?.name || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
