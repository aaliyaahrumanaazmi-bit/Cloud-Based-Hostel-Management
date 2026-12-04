
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Search,
  Plus,
  RefreshCw,
  BedDouble,
  Building2,
  Users,
  CheckCircle2,
  AlertCircle,
  X,
  Moon,
  BookOpen,
  GraduationCap,
  IndianRupee,
  Layers3,
  WandSparkles,
  ArrowRight,
} from 'lucide-react';
import { apiRequest } from '../../api/client';

const initialRoom = {
  blockId: '',
  roomNumber: '',
  floor: 1,
  capacity: 2,
  roomType: 'DOUBLE',
  monthlyRent: 6500,
};

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10';

export default function RoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [unallocated, setUnallocated] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [matching, setMatching] = useState(false);
  const [allocatingRoom, setAllocatingRoom] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [newRoom, setNewRoom] = useState(initialRoom);

  const notify = (text, isError = false) => {
    setMessage(text);
    setError(isError);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [roomsRes, blocksRes, studentsRes] = await Promise.all([
        apiRequest('/rooms'),
        apiRequest('/rooms/blocks'),
        apiRequest('/students?unallocated=true'),
      ]);

      setRooms(roomsRes.data || []);
      setBlocks(blocksRes.data || []);
      setUnallocated(studentsRes.data || []);

      setNewRoom((prev) => ({
        ...prev,
        blockId: prev.blockId || blocksRes.data?.[0]?.id || '',
      }));

      setSelectedStudentId((prev) => {
        if (prev && studentsRes.data?.some((s) => s.id === prev)) return prev;
        return studentsRes.data?.[0]?.id || '';
      });
    } catch (err) {
      notify(err.message || 'Unable to load room information.', true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const totalBeds = rooms.reduce((sum, room) => sum + Number(room.capacity || 0), 0);
    const occupied = rooms.reduce(
      (sum, room) => sum + Number(room.currentOccupancy || 0),
      0
    );

    return {
      total: rooms.length,
      available: rooms.filter((room) => room.isAvailable).length,
      occupied,
      beds: totalBeds,
      vacant: Math.max(totalBeds - occupied, 0),
      unallocated: unallocated.length,
    };
  }, [rooms, unallocated]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      const text = `${room.roomNumber} ${room.block?.name || ''} ${room.roomType || ''}`
        .toLowerCase();

      const matchesSearch = text.includes(search.toLowerCase());
      const matchesFilter =
        filter === 'ALL' ||
        (filter === 'AVAILABLE' && room.isAvailable) ||
        (filter === 'FULL' && !room.isAvailable);

      return matchesSearch && matchesFilter;
    });
  }, [rooms, search, filter]);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      await apiRequest('/rooms', {
        method: 'POST',
        body: newRoom,
      });

      notify(`Room ${newRoom.roomNumber} created successfully.`);
      setNewRoom((prev) => ({ ...prev, roomNumber: '' }));
      setShowForm(false);
      await loadData();
    } catch (err) {
      notify(err.message || 'Unable to create room.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleFindMatches = async () => {
    if (!selectedStudentId) return;

    setMatching(true);
    setSuggestions([]);
    setMessage('');

    try {
      const res = await apiRequest(`/rooms/smart-match/${selectedStudentId}`);
      setSuggestions(res.suggestions || []);

      if (!res.suggestions?.length) {
        notify('No compatible room suggestions found.', true);
      }
    } catch (err) {
      notify(err.message || 'Unable to find room matches.', true);
    } finally {
      setMatching(false);
    }
  };

  const handleAllocate = async (roomId, matchScore) => {
    if (!selectedStudentId) return;

    setAllocatingRoom(roomId);

    try {
      await apiRequest('/rooms/allocate', {
        method: 'POST',
        body: {
          studentId: selectedStudentId,
          roomId,
          matchScore,
        },
      });

      notify('Student allocated to room successfully!');
      setSuggestions([]);
      await loadData();
    } catch (err) {
      notify(err.message || 'Room allocation failed.', true);
    } finally {
      setAllocatingRoom('');
    }
  };

  return (
    <div className="space-y-7 pb-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101b38] via-[#172b55] to-[#263f78] p-6 text-white shadow-xl shadow-slate-900/10 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-indigo-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-100">
              <Building2 size={14} />
              HOSTEL ACCOMMODATION
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Rooms & Smart Allocation
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
              Manage hostel rooms, monitor occupancy and find compatible
              roommates using the smart allocation engine.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>

            <button
              onClick={() => setShowForm((prev) => !prev)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#172b55] shadow-lg transition hover:bg-indigo-50"
            >
              {showForm ? <X size={17} /> : <Plus size={17} />}
              {showForm ? 'Close Form' : 'Add New Room'}
            </button>
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: 'Total Rooms', value: stats.total, icon: Building2 },
            { label: 'Available Rooms', value: stats.available, icon: CheckCircle2 },
            { label: 'Occupied Beds', value: stats.occupied, icon: Users },
            { label: 'Vacant Beds', value: stats.vacant, icon: BedDouble },
            { label: 'Unallocated Students', value: stats.unallocated, icon: GraduationCap },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-300">{item.label}</span>
                  <Icon size={16} className="text-indigo-200" />
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight">{item.value}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Notifications */}
      {message && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
            error
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {error ? <AlertCircle size={19} /> : <CheckCircle2 size={19} />}
          <p className="flex-1">{message}</p>
          <button onClick={() => setMessage('')} aria-label="Dismiss message">
            <X size={17} />
          </button>
        </div>
      )}

      {/* Smart Allocation */}
      <section className="overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 to-white p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
              <WandSparkles size={23} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Smart Allocation Engine</h2>
              <p className="mt-1 text-xs text-slate-500">
                Find compatible rooms for unallocated students
              </p>
            </div>
          </div>

          <span className="w-fit rounded-full bg-indigo-100 px-3 py-1.5 text-xs font-bold text-indigo-700">
            AI-assisted matching
          </span>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="grid gap-3 md:grid-cols-[1fr_auto]">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                Select Student
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => {
                  setSelectedStudentId(e.target.value);
                  setSuggestions([]);
                }}
                className={inputClass}
              >
                <option value="">Select unallocated student...</option>
                {unallocated.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.user?.name} ({student.rollNumber} · {student.sleepSchedule} · {student.studyHabit})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={handleFindMatches}
                disabled={!selectedStudentId || matching}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
              >
                <Sparkles size={17} />
                {matching ? 'Finding Matches...' : 'Find Best Match'}
              </button>
            </div>
          </div>

          {unallocated.length === 0 && !loading && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
              <GraduationCap size={27} className="mx-auto text-slate-400" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No unallocated students
              </p>
              <p className="mt-1 text-xs text-slate-500">
                All currently listed students have room allocations.
              </p>
            </div>
          )}

          {suggestions.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800">
                  Recommended Room Matches
                </h3>
                <span className="text-xs text-slate-500">
                  {suggestions.length} suggestions
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {suggestions.map((item) => (
                  <article
                    key={item.roomId}
                    className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/60 p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          {item.blockName}
                        </p>
                        <h3 className="mt-1 text-xl font-bold text-slate-900">
                          Room {item.roomNumber}
                        </h3>
                      </div>
                      <div className="rounded-xl bg-emerald-100 px-3 py-2 text-center">
                        <p className="text-lg font-extrabold text-emerald-700">
                          {item.matchScore}%
                        </p>
                        <p className="text-[10px] font-bold uppercase text-emerald-700">
                          Match
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between rounded-xl bg-white p-3 text-xs text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <Users size={14} />
                        {item.currentOccupancy}/{item.capacity} beds
                      </span>
                      <span className="flex items-center gap-1">
                        <IndianRupee size={13} />
                        {Number(item.monthlyRent).toLocaleString('en-IN')}/mo
                      </span>
                    </div>

                    <div className="mt-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                        Compatibility Reasons
                      </p>
                      <ul className="space-y-2">
                        {item.reasons?.map((reason, index) => (
                          <li key={`${reason}-${index}`} className="flex gap-2 text-xs leading-5 text-slate-600">
                            <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                            {reason}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      onClick={() => handleAllocate(item.roomId, item.matchScore)}
                      disabled={!!allocatingRoom}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#172b55] px-4 py-3 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {allocatingRoom === item.roomId
                        ? 'Allocating...'
                        : 'Allocate This Room'}
                      <ArrowRight size={15} />
                    </button>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Add Room Form */}
      {showForm && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Plus size={20} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Create New Room</h2>
              <p className="mt-1 text-xs text-slate-500">
                Add accommodation details to the hostel
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateRoom} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">Block</label>
              <select
                required
                value={newRoom.blockId}
                onChange={(e) => setNewRoom({ ...newRoom, blockId: e.target.value })}
                className={inputClass}
              >
                <option value="">Select block</option>
                {blocks.map((block) => (
                  <option key={block.id} value={block.id}>{block.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">Room Number</label>
              <input
                required
                placeholder="e.g. 301"
                value={newRoom.roomNumber}
                onChange={(e) => setNewRoom({ ...newRoom, roomNumber: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">Floor</label>
              <input
                type="number"
                min="0"
                required
                value={newRoom.floor}
                onChange={(e) => setNewRoom({ ...newRoom, floor: Number(e.target.value) })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">Room Capacity</label>
              <select
                value={newRoom.capacity}
                onChange={(e) => setNewRoom({ ...newRoom, capacity: Number(e.target.value) })}
                className={inputClass}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>{n} {n === 1 ? 'Person' : 'Persons'}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">Room Type</label>
              <select
                value={newRoom.roomType}
                onChange={(e) => setNewRoom({ ...newRoom, roomType: e.target.value })}
                className={inputClass}
              >
                {['SINGLE', 'DOUBLE', 'TRIPLE', 'SHARED'].map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">Monthly Rent (INR)</label>
              <input
                type="number"
                min="0"
                required
                value={newRoom.monthlyRent}
                onChange={(e) => setNewRoom({ ...newRoom, monthlyRent: Number(e.target.value) })}
                className={inputClass}
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-2 sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={saving || !blocks.length}
                className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus size={17} />
                {saving ? 'Creating Room...' : 'Create Room'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Room Directory */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Accommodation Overview
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              All Hostel Rooms
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              View room availability, occupancy and assigned students.
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search room or block..."
              className={`${inputClass} pl-10`}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { label: 'All Rooms', value: 'ALL', count: stats.total },
            { label: 'Available', value: 'AVAILABLE', count: stats.available },
            { label: 'Full', value: 'FULL', count: stats.total - stats.available },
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
              <span className="ml-2 opacity-70">{item.count}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-48 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-5 py-12 text-center">
            <BedDouble size={34} className="mx-auto text-slate-300" />
            <h3 className="mt-3 font-bold text-slate-800">No rooms found</h3>
            <p className="mt-1 text-sm text-slate-500">
              Try another search or change the availability filter.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredRooms.map((room) => {
              const occupied = Number(room.currentOccupancy || 0);
              const capacity = Number(room.capacity || 0);
              const percentage = capacity
                ? Math.min((occupied / capacity) * 100, 100)
                : 0;

              return (
                <article
                  key={room.id}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-slate-900/5"
                >
                  <div className="flex items-start justify-between gap-3 p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 transition group-hover:bg-indigo-600 group-hover:text-white">
                        <BedDouble size={23} />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          {room.block?.name || 'Hostel Block'}
                        </p>
                        <h3 className="text-lg font-extrabold text-slate-900">
                          Room {room.roomNumber}
                        </h3>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                        room.isAvailable
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {room.isAvailable ? 'AVAILABLE' : 'FULL'}
                    </span>
                  </div>

                  <div className="mx-5 rounded-xl bg-slate-50 p-3">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">Bed Occupancy</span>
                      <span className="font-bold text-slate-800">{occupied}/{capacity}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all ${
                          percentage >= 100 ? 'bg-slate-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <p className="mt-2 text-right text-[10px] font-medium text-slate-500">
                      {Math.max(capacity - occupied, 0)} beds remaining
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-5">
                    <div className="flex items-center gap-2">
                      <Layers3 size={15} className="text-indigo-500" />
                      <div>
                        <p className="text-[10px] text-slate-400">Room Type</p>
                        <p className="text-xs font-bold text-slate-700">{room.roomType || 'Standard'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <IndianRupee size={15} className="text-indigo-500" />
                      <div>
                        <p className="text-[10px] text-slate-400">Monthly Rent</p>
                        <p className="text-xs font-bold text-slate-700">
                          {Number(room.monthlyRent || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                  </div>

                  {room.allocations?.length > 0 && (
                    <div className="border-t border-slate-100 px-5 py-4">
                      <p className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-600">
                        <Users size={14} />
                        Allocated Students
                      </p>
                      <div className="space-y-3">
                        {room.allocations.map((allocation) => (
                          <div key={allocation.id} className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                              {(allocation.student?.user?.name || 'S').charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-800">
                                {allocation.student?.user?.name || 'Student'}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                {allocation.student?.branch || 'Branch not available'}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(!room.allocations || room.allocations.length === 0) && (
                    <div className="border-t border-slate-100 px-5 py-4">
                      <p className="text-xs text-slate-400">
                        No students currently allocated
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
