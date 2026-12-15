import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Dumbbell,
  TrendingUp,
  Settings,
  Calendar,
  BookOpen,
  Sparkles,
  LogOut,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import DemoModeNotice from './DemoModeNotice';

const NAV_SECTIONS = [
  {
    label: 'Training',
    items: [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: 'Classes', path: '/classes', icon: Calendar },
      { name: 'Workouts', path: '/workouts', icon: Dumbbell },
      { name: 'Progress', path: '/progress', icon: TrendingUp },
    ],
  },
  {
    label: 'Discover',
    items: [
      { name: 'Knowledge', path: '/knowledge', icon: BookOpen },
      { name: 'AI Planner', path: '/ai-planner', icon: Sparkles },
    ],
  },
];

// Items shown in the bottom tab bar on small screens.
const TAB_ITEMS = [
  { name: 'Home', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Classes', path: '/classes', icon: Calendar },
  { name: 'Workouts', path: '/workouts', icon: Dumbbell },
  { name: 'Progress', path: '/progress', icon: TrendingUp },
  { name: 'Learn', path: '/knowledge', icon: BookOpen },
  { name: 'Settings', path: '/settings', icon: Settings },
];

const initialsOf = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'FX';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const points = user?.stats?.points || 0;
  const level = user?.stats?.level || 1;
  const progress = points % 100;

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate('/');
    }
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        aria-label="Member navigation"
        className="hidden lg:flex flex-col w-64 h-screen fixed left-0 top-0 pt-[5.5rem] pb-5 px-4 bg-[#080808]/90 backdrop-blur-2xl border-r border-white/10 z-40"
      >
        {/* Profile */}
        <div className="mt-3 mb-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-amber-600 font-heading text-lg text-black">
            {initialsOf(user?.name)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-white">{user?.name || 'Athlete'}</div>
            <div className="truncate text-[11px] text-white/40">{user?.email || 'Guest member'}</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-4 overflow-y-auto pr-1">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <h4 className="mb-2 ml-3 text-[10px] font-bold uppercase tracking-[0.25em] text-white/30">{section.label}</h4>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      aria-current={isActive ? 'page' : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${
                        isActive ? 'bg-primary/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {isActive && <span className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-primary" />}
                      <item.icon
                        className={`h-[18px] w-[18px] shrink-0 transition-colors ${isActive ? 'text-primary' : 'text-white/40 group-hover:text-white/70'}`}
                      />
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <DemoModeNotice compact />

        {/* Level */}
        <div className="mb-2 rounded-2xl border border-white/10 bg-white/5 p-3">
          <div className="mb-2 flex items-end justify-between">
            <div className="font-heading text-xl leading-none text-primary">LVL {level}</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-white/50">
              {progress}/100 XP
            </div>
          </div>
          <div
            role="progressbar"
            aria-label="Progress to next level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-1.5 overflow-hidden rounded-full bg-white/10"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              className="h-full rounded-full bg-gradient-to-r from-primary to-amber-500"
            />
          </div>
        </div>

        <Link
          to="/settings"
          aria-current={location.pathname === '/settings' ? 'page' : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${
            location.pathname === '/settings' ? 'bg-primary/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'
          }`}
        >
          <Settings className={`h-[18px] w-[18px] ${location.pathname === '/settings' ? 'text-primary' : 'text-white/40'}`} /> Settings
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold text-white/50 transition-colors hover:bg-red-500/10 hover:text-red-500"
        >
          <LogOut className="h-[18px] w-[18px]" /> Sign out
        </button>
      </aside>

      {/* Mobile / tablet bottom tab bar */}
      <nav
        aria-label="Member navigation"
        className="fx-tabbar fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-white/10 bg-[#080808]/95 px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-2xl lg:hidden"
      >
        {TAB_ITEMS.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition-colors ${
                isActive ? 'text-primary' : 'text-white/50'
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </>
  );
};

export default Sidebar;
