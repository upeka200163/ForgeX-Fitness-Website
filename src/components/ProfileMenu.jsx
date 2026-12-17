import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Calendar,
  ChevronDown,
  CreditCard,
  Flame,
  LayoutDashboard,
  LogOut,
  Moon,
  Settings,
  Sun,
  TrendingUp,
  Dumbbell,
  Clock,
} from 'lucide-react';
import Avatar from './Avatar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useMembership } from '../hooks/useMembership';
import { STATUS_LABELS } from '../utils/membership';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/classes', label: 'My bookings', icon: Calendar },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/settings#billing', label: 'Membership & billing', icon: CreditCard },
  { to: '/settings', label: 'Account settings', icon: Settings },
];

const Stat = ({ icon: Icon, value, label }) => (
  <div className="rounded-2xl bg-neutral-100 p-3 text-center dark:bg-white/5">
    <Icon className="mx-auto mb-1 h-4 w-4 text-primary" aria-hidden="true" />
    <div className="font-heading text-xl leading-none text-neutral-900 dark:text-white">{value}</div>
    <div className="mt-1 text-[9px] font-bold uppercase tracking-widest text-neutral-500 dark:text-white/40">{label}</div>
  </div>
);

// Avatar button that opens an account menu: profile summary, membership, shortcuts, theme and sign out.
const ProfileMenu = ({ compact = false }) => {
  const { user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const { membership } = useMembership();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  // Close on outside click, Escape, and navigation.
  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    // Collapse the menu whenever the route changes.
    const id = setTimeout(() => setOpen(false), 0);
    return () => clearTimeout(id);
  }, [location.pathname, location.hash]);

  if (!user) return null;

  const stats = user.stats || {};
  const points = stats.points || 0;
  const level = stats.level || 1;
  const progress = points % 100;
  const firstName = (user.name || 'Athlete').split(' ')[0];

  const handleLogout = async () => {
    setOpen(false);
    try {
      await logout();
    } finally {
      navigate('/');
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
        className={`flex items-center gap-2 rounded-full border border-neutral-300 bg-white/70 text-neutral-900 transition-all hover:border-primary/60 dark:border-white/10 dark:bg-white/5 dark:text-white ${
          compact ? 'p-1' : 'py-1 pl-1 pr-3'
        }`}
      >
        <Avatar name={user.name} size="sm" />
        {!compact && (
          <>
            <span className="hidden max-w-[7rem] truncate text-[11px] font-bold tracking-wider xl:block">{firstName}</span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
          </>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="Account"
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-x-4 top-20 z-[70] max-h-[calc(100dvh-6rem)] overflow-y-auto sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:max-h-none sm:w-80 sm:overflow-visible origin-top-right rounded-3xl border border-neutral-200 bg-white p-4 text-neutral-900 shadow-2xl dark:border-white/10 dark:bg-[#0e0e0e] dark:text-white"
          >
            <div className="flex items-center gap-3">
              <Avatar name={user.name} size="lg" />
              <div className="min-w-0">
                <div className="truncate text-base font-bold">{user.name}</div>
                <div className="truncate text-xs text-neutral-500 dark:text-white/40">{user.email || 'Guest member'}</div>
                <div className="mt-1.5">
                  {membership ? (
                    <span className={`rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-widest ${STATUS_LABELS[membership.status].tone}`}>
                      {membership.planName} · {STATUS_LABELS[membership.status].label}
                    </span>
                  ) : (
                    <Link
                      to="/settings#billing"
                      role="menuitem"
                      className="rounded-full border border-primary/40 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-primary hover:bg-primary hover:text-black"
                    >
                      Get a membership
                    </Link>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-neutral-100 p-3 dark:bg-white/5">
              <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
                <span className="text-primary">Level {level}</span>
                <span className="text-neutral-500 dark:text-white/40">{progress}/100 XP</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-primary to-amber-500" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <Stat icon={Dumbbell} value={stats.workoutsCompleted || 0} label="Workouts" />
              <Stat icon={Flame} value={stats.streak || 0} label="Streak" />
              <Stat icon={Clock} value={stats.totalHours || 0} label="Hours" />
            </div>

            <div className="mt-3 space-y-0.5 border-t border-neutral-200 pt-3 dark:border-white/10">
              {LINKS.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  role="menuitem"
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-white/70 dark:hover:bg-white/5 dark:hover:text-white"
                >
                  <Icon className="h-4 w-4 text-neutral-400 dark:text-white/40" aria-hidden="true" />
                  {label}
                </Link>
              ))}
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={isDarkMode}
                onClick={toggleTheme}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 dark:text-white/70 dark:hover:bg-white/5"
              >
                <span className="flex items-center gap-3">
                  {isDarkMode ? <Moon className="h-4 w-4 text-neutral-400 dark:text-white/40" /> : <Sun className="h-4 w-4 text-neutral-400" />}
                  Dark mode
                </span>
                <span className={`relative h-5 w-9 rounded-full transition-colors ${isDarkMode ? 'bg-primary' : 'bg-neutral-300'}`}>
                  <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${isDarkMode ? 'left-[1.15rem]' : 'left-0.5'}`} />
                </span>
              </button>
            </div>

            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-red-500 transition-colors hover:bg-red-500/10"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProfileMenu;
