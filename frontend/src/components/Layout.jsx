
import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Users,
  UtensilsCrossed,
  UserRoundCheck,
  X,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const STAFF_NAV = {
  ADMIN: [
    { to: '/warden', label: 'Analytics Dashboard', icon: LayoutDashboard },
    { to: '/rooms', label: 'Rooms & Smart Match', icon: Building2 },
    { to: '/students', label: 'Students', icon: Users },
    { to: '/fees', label: 'Fees & Receipts', icon: CreditCard },
    { to: '/complaints', label: 'Complaints & SLA', icon: ClipboardList },
    { to: '/visitors', label: 'Visitor Management', icon: UserRoundCheck },
    { to: '/scanner', label: 'QR Gate Scanner', icon: QrCode },
    { to: '/mess', label: 'Mess & Wastage', icon: UtensilsCrossed },
  ],
  WARDEN: [
    { to: '/warden', label: 'Warden Dashboard', icon: LayoutDashboard },
    { to: '/rooms', label: 'Rooms & Smart Match', icon: Building2 },
    { to: '/students', label: 'Students', icon: Users },
    { to: '/fees', label: 'Fee Dues', icon: CreditCard },
    { to: '/complaints', label: 'Complaints & SLA', icon: ClipboardList },
    { to: '/visitors', label: 'Visitor Management', icon: UserRoundCheck },
    { to: '/scanner', label: 'QR Gate Scanner', icon: QrCode },
    { to: '/mess', label: 'Mess & Wastage', icon: UtensilsCrossed },
  ],
  MESS_STAFF: [
    { to: '/mess', label: 'Mess & Wastage', icon: UtensilsCrossed },
  ],
};

const STUDENT_NAV = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/complaints', label: 'Complaints', icon: ClipboardList },
  { to: '/visitors', label: 'Visitors', icon: UserRoundCheck },
  { to: '/mess', label: 'Mess & Menu', icon: UtensilsCrossed },
  { to: '/fees', label: 'Fees & Receipts', icon: CreditCard },
];

function Brand({ subtitle = 'HOSTEL MANAGEMENT' }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 to-indigo-600 text-white shadow-lg shadow-blue-950/30">
        <Building2 className="h-6 w-6" />
      </div>
      <div>
        <p className="text-[17px] font-extrabold tracking-tight text-white">
          Cloud<span className="text-blue-400">Hostel</span>
        </p>
        <p className="mt-0.5 text-[9px] font-bold tracking-[0.19em] text-slate-400">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

function UserAvatar({ name }) {
  const initials = (name || 'User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-sm font-bold text-blue-800">
      {initials}
    </div>
  );
}

function NavigationLinks({ items, onNavigate, compact = false }) {
  return (
    <nav className="space-y-1.5">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-all duration-200 ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30'
                  : 'text-slate-400 hover:bg-white/10 hover:text-white'
              } ${compact ? 'py-2.5' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-500 group-hover:text-blue-300'
                  }`}
                />
                <span className="flex-1">{item.label}</span>
                {isActive && (
                  <ChevronRight className="h-4 w-4 text-blue-100" />
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isStudent = user?.role === 'STUDENT';
  const navItems = isStudent ? STUDENT_NAV : STAFF_NAV[user?.role] || [];

  const currentPage =
    navItems.find((item) => item.to === location.pathname)?.label ||
    'Dashboard';

  const roleLabel = (user?.role || 'USER').replaceAll('_', ' ');

  if (isStudent) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f4f7fc]">
        <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl">
          <div className="mx-auto flex h-[76px] max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#172542] to-[#3565a5] text-white shadow-lg shadow-blue-950/15">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-lg font-extrabold tracking-tight text-[#172542]">
                  Cloud<span className="text-blue-600">Hostel</span>
                </p>
                <p className="text-[10px] font-bold tracking-[0.18em] text-slate-400">
                  STUDENT PORTAL
                </p>
              </div>
            </div>

            <nav className="hidden items-center gap-1 xl:flex">
              {navItems.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-500 hover:bg-slate-100 hover:text-[#172542]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="max-w-[150px] truncate text-sm font-bold text-[#172542]">
                  {user?.name}
                </p>
                <p className="text-xs text-slate-500">
                  {user?.studentProfile?.rollNumber || 'Student'}
                </p>
              </div>

              <UserAvatar name={user?.name} />

              <button
                onClick={handleLogout}
                className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:flex"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>

              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 xl:hidden"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-xl xl:hidden">
              <NavigationLinks
                items={navItems}
                compact
                onNavigate={() => setMobileOpen(false)}
              />
              <button
                onClick={handleLogout}
                className="mt-3 flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-[18px] w-[18px]" />
                Sign out
              </button>
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} CloudHostel. Student Portal.
        </footer>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f4f7fc]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[270px] flex-col bg-[#111d35] text-white shadow-2xl shadow-slate-900/10 lg:flex">
        <div className="flex h-[88px] items-center border-b border-white/10 px-6">
          <Brand subtitle="MANAGEMENT CONSOLE" />
        </div>

        <div className="px-5 pb-3 pt-7">
          <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-500">
            Main workspace
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-5">
          <NavigationLinks items={navItems} />
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="mb-4 flex items-center gap-3 rounded-2xl bg-white/[0.06] p-3">
            <UserAvatar name={user?.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                {user?.name}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-400">
                {roleLabel}
              </p>
            </div>
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut className="h-[18px] w-[18px]" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:ml-[270px]">
        {/* Mobile topbar */}
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-white/10 bg-[#111d35] px-4 text-white shadow-lg lg:hidden">
          <Brand subtitle={roleLabel + ' CONSOLE'} />
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-xl p-2.5 text-white transition hover:bg-white/10"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </header>

        {/* Mobile navigation */}
        {mobileOpen && (
          <div className="fixed inset-x-0 top-[68px] z-30 max-h-[calc(100vh-68px)] overflow-y-auto border-b border-white/10 bg-[#111d35] px-4 py-4 shadow-2xl lg:hidden">
            <NavigationLinks
              items={navItems}
              compact
              onNavigate={() => setMobileOpen(false)}
            />
            <div className="mt-4 border-t border-white/10 pt-4">
              <div className="mb-3 flex items-center gap-3 px-2">
                <UserAvatar name={user?.name} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {user?.name}
                  </p>
                  <p className="text-xs text-slate-400">{roleLabel}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-rose-300 hover:bg-rose-500/10"
              >
                <LogOut className="h-[18px] w-[18px]" />
                Sign out
              </button>
            </div>
          </div>
        )}

        {/* Desktop topbar */}
        <header className="sticky top-0 z-20 hidden h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-8 backdrop-blur-xl lg:flex">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <span>CloudHostel</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-blue-600">{roleLabel}</span>
            </div>
            <h1 className="mt-1 text-lg font-extrabold tracking-tight text-[#172542]">
              {currentPage}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 md:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              System workspace
            </div>
            <div className="h-9 w-px bg-slate-200" />
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-bold text-[#172542]">
                  {user?.name}
                </p>
                <p className="text-xs text-slate-400">{roleLabel}</p>
              </div>
              <UserAvatar name={user?.name} />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} CloudHostel. All rights reserved.
        </footer>
      </div>
    </div>
  );
}
