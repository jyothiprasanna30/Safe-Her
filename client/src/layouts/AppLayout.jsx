import { NavLink, Outlet, Navigate, useLocation } from 'react-router-dom';
import { History, LayoutDashboard, LogOut, Mic, UserRound, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { MonitorProvider } from '../context/MonitorContext.jsx';
import AlertOverlay from '../components/AlertOverlay.jsx';
import { Logo, Spinner, Disclaimer } from '../components/ui.jsx';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/voice', label: 'Voice', icon: Mic },
  { to: '/history', label: 'History', icon: History },
  { to: '/profile', label: 'Profile', icon: UserRound }
];

export default function AppLayout() {
  const { user, loading, logout } = useAuth();
  const loc = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;

  const linkCls = ({ isActive }) =>
    `flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-brand-800 text-white' : 'text-brand-800 hover:bg-brand-100'}`;

  return (
    <MonitorProvider>
      <div className="min-h-screen pb-24 md:pb-0">
        <header className="sticky top-0 z-30 border-b border-lav-200 bg-white/85 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
            <Logo to="/dashboard" />
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
              {NAV.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={linkCls}><Icon size={16} aria-hidden />{label}</NavLink>)}
            </nav>
            <button onClick={logout} className="btn-ghost !min-h-[40px] !px-3"><LogOut size={16} aria-hidden /><span className="hidden sm:inline">Log out</span></button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8"><Outlet /></main>
        <footer className="mx-auto max-w-6xl px-4 pb-8"><Disclaimer /></footer>
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-lav-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Main">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${isActive ? 'text-brand-800' : 'text-brand-500'}`}>
              <Icon size={20} aria-hidden />{label}
            </NavLink>
          ))}
        </nav>
        <AlertOverlay />
      </div>
    </MonitorProvider>
  );
}
