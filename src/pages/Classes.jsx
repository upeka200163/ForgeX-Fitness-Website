import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  BellRing,
  CheckCircle2,
  Clock,
  Hourglass,
  MapPin,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

// ----------------------------------------------------------------- data
const COACHES = {
  'Kasun Perera': 'https://api.dicebear.com/7.x/avataaars/svg?seed=Kasun',
  'Chaminda Silva': 'https://api.dicebear.com/7.x/avataaars/svg?seed=Chaminda',
  'Dilini Jayawardena': 'https://api.dicebear.com/7.x/avataaars/svg?seed=Dilini',
  'Roshan Fernando': 'https://api.dicebear.com/7.x/avataaars/svg?seed=Roshan',
  'Amila Wijesinghe': 'https://api.dicebear.com/7.x/avataaars/svg?seed=Amila',
};

const CLASSES = {
  hiit: { id: 'hiit', title: 'HIIT Extreme', start: '18:00', end: '19:00', coaches: ['Kasun Perera', 'Amila Wijesinghe'], location: 'Studio A', capacity: 20, spotsLeft: 5, accent: 'bg-red-500' },
  core: { id: 'core', title: 'Core Power', start: '19:15', end: '20:00', coaches: ['Chaminda Silva', 'Roshan Fernando'], location: 'Studio B', capacity: 15, spotsLeft: 0, accent: 'bg-primary' },
  yoga: { id: 'yoga', title: 'Yoga Flow', start: '07:00', end: '08:00', coaches: ['Dilini Jayawardena'], location: 'Zen Room', capacity: 25, spotsLeft: 12, accent: 'bg-blue-500' },
  wod: { id: 'wod', title: 'Crossfit WOD', start: '17:00', end: '18:00', coaches: ['Roshan Fernando', 'Kasun Perera'], location: 'Main Floor', capacity: 12, spotsLeft: 2, accent: 'bg-orange-500' },
};

// Weekly timetable, indexed by JS weekday (0 = Sunday).
const TIMETABLE = {
  0: ['yoga'],
  1: ['hiit', 'core', 'yoga'],
  2: ['wod', 'core'],
  3: ['hiit', 'yoga', 'wod'],
  4: ['core', 'wod'],
  5: ['hiit', 'core', 'yoga', 'wod'],
  6: ['yoga', 'hiit'],
};

const REMINDER_OPTIONS = [
  { value: 0, label: 'Off' },
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '1 hour' },
];

// ----------------------------------------------------------------- date helpers
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const toKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const sameDay = (a, b) => toKey(a) === toKey(b);
// Monday-first start of week
const startOfWeek = (d) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));
const fmtLong = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtShort = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const sessionsFor = (date) => (TIMETABLE[date.getDay()] || []).map((id) => CLASSES[id]);

// ----------------------------------------------------------------- component
const Classes = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const today = useMemo(() => startOfDay(new Date()), []);
  const storageKey = `forgex_bookings_${user?.id || 'guest'}`;

  const [selected, setSelected] = useState(today);
  const [coachChoice, setCoachChoice] = useState({});
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [confirming, setConfirming] = useState(null); // { cls, key }
  const [reminder, setReminder] = useState(15);
  const [toast, setToast] = useState('');
  const [bookings, setBookings] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  });

  const persist = (next) => {
    setBookings(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Storage unavailable: bookings still work for this session.
    }
  };

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(''), 2800);
  };

  // Close dialogs with the Escape key.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setConfirming(null);
      setCalendarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const keyFor = (date, cls) => `${toKey(date)}|${cls.id}`;
  const weekStart = startOfWeek(selected);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const daySessions = sessionsFor(selected);
  const isPastDay = selected < today;

  const upcoming = Object.entries(bookings)
    .map(([key, value]) => {
      const [dateKey, classId] = key.split('|');
      const [y, m, d] = dateKey.split('-').map(Number);
      return { key, date: new Date(y, m - 1, d), cls: CLASSES[classId], ...value };
    })
    .filter((b) => b.cls && b.date >= today)
    .sort((a, b) => a.date - b.date || a.cls.start.localeCompare(b.cls.start));
  const bookedCount = upcoming.filter((b) => b.type !== 'waitlist').length;

  const confirmBooking = () => {
    const { cls, key } = confirming;
    const coach = coachChoice[key] || cls.coaches[0];
    persist({ ...bookings, [key]: { type: 'booked', coach, reminder } });
    setConfirming(null);
    showToast(`Booked ${cls.title} with ${coach.split(' ')[0]}.`);
  };

  const cancelBooking = (key, title) => {
    const next = { ...bookings };
    delete next[key];
    persist(next);
    showToast(`Cancelled ${title}.`);
  };

  const toggleWaitlist = (key, cls) => {
    if (bookings[key]) return cancelBooking(key, `${cls.title} waitlist`);
    persist({ ...bookings, [key]: { type: 'waitlist', coach: cls.coaches[0], reminder: 0 } });
    showToast(`You are on the ${cls.title} waitlist.`);
  };

  const toggleReminder = (key) => {
    const current = bookings[key];
    persist({ ...bookings, [key]: { ...current, reminder: current.reminder ? 0 : 15 } });
  };

  // ---- calendar helpers
  const monthStart = calendarMonth;
  const daysInMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate();
  const leadingBlanks = (monthStart.getDay() + 6) % 7;
  const monthCells = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(monthStart.getFullYear(), monthStart.getMonth(), i + 1)),
  ];

  return (
    <div className="fx-app min-h-screen bg-[#050505] bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-[#111] via-[#050505] to-black text-white font-sans pb-28 lg:pb-16">
      <Navbar />
      <Sidebar />

      <main className="pt-28 md:pt-36 px-4 md:px-8 lg:ml-64 lg:px-10 xl:px-14">
        <div className="max-w-[1400px] mx-auto">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-primary text-[11px] font-bold tracking-[0.3em] uppercase mb-3">Class Schedule</p>
              <h1 className="font-heading text-5xl md:text-6xl uppercase tracking-tight leading-none">
                Daily <span className="text-primary">Sessions</span>
              </h1>
              <p className="mt-4 text-white/50 text-sm font-medium">{fmtLong(selected)}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-3">
                <CalendarCheck className="h-5 w-5 text-primary" aria-hidden="true" />
                <div>
                  <div className="text-lg font-heading leading-none">{bookedCount}</div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-white/40">Upcoming bookings</div>
                </div>
              </div>
              <button
                onClick={() => {
                  setCalendarMonth(new Date(selected.getFullYear(), selected.getMonth(), 1));
                  setCalendarOpen(true);
                }}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.2em] text-white transition-colors hover:border-primary hover:text-primary"
              >
                <CalendarIcon className="h-4 w-4" /> Full calendar
              </button>
            </div>
          </div>

          {/* Week strip */}
          <div className="mb-10 flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setSelected(addDays(selected, -7))}
              aria-label="Previous week"
              className="shrink-0 rounded-xl border border-white/10 bg-white/5 p-3 text-white/60 transition-colors hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="grid flex-1 grid-cols-7 gap-2 sm:gap-3">
              {weekDays.map((day) => {
                const isSelected = sameDay(day, selected);
                const isToday = sameDay(day, today);
                const count = sessionsFor(day).length;
                return (
                  <button
                    key={toKey(day)}
                    onClick={() => setSelected(day)}
                    aria-pressed={isSelected}
                    className={`rounded-2xl border px-1 py-3 text-center transition-all sm:py-4 ${
                      isSelected
                        ? 'border-primary bg-primary text-black shadow-[0_10px_30px_rgba(211,165,35,0.25)]'
                        : 'border-white/10 bg-white/5 text-white hover:border-white/30'
                    }`}
                  >
                    <div className={`text-[10px] font-bold uppercase tracking-widest ${isSelected ? 'text-black/70' : 'text-white/40'}`}>
                      {day.toLocaleDateString('en-GB', { weekday: 'short' })}
                    </div>
                    <div className="font-heading text-2xl leading-tight sm:text-3xl">{day.getDate()}</div>
                    <div className={`text-[9px] font-bold uppercase tracking-wider ${isSelected ? 'text-black/70' : isToday ? 'text-primary' : 'text-white/30'}`}>
                      {isToday ? 'Today' : <span className="hidden sm:inline">{`${count} class${count === 1 ? '' : 'es'}`}</span>}
                    </div>
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setSelected(addDays(selected, 7))}
              aria-label="Next week"
              className="shrink-0 rounded-xl border border-white/10 bg-white/5 p-3 text-white/60 transition-colors hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Session cards */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 min-[1800px]:grid-cols-3">
            {daySessions.map((cls, i) => {
              const key = keyFor(selected, cls);
              const entry = bookings[key];
              const isBooked = entry?.type === 'booked';
              const onWaitlist = entry?.type === 'waitlist';
              const coach = coachChoice[key] || entry?.coach || cls.coaches[0];
              const spotsLeft = Math.max(0, cls.spotsLeft - (isBooked ? 1 : 0));
              const isFull = cls.spotsLeft === 0;
              const fill = Math.round(((cls.capacity - spotsLeft) / cls.capacity) * 100);

              return (
                <motion.article
                  key={key}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/5 p-6 sm:p-8"
                >
                  <div className={`absolute inset-x-0 top-0 h-1.5 ${cls.accent}`} />

                  <div className="mb-6 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="font-heading text-3xl uppercase leading-none tracking-tight sm:text-4xl">{cls.title}</h3>
                      <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-white/60">
                        <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> {cls.start} - {cls.end}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-xl border px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest ${
                        isFull ? 'border-white/20 bg-white/10 text-white/50' : 'border-primary/30 bg-primary/10 text-primary'
                      }`}
                    >
                      {isFull ? 'Full' : `${spotsLeft} left`}
                    </span>
                  </div>

                  {/* capacity */}
                  <div className="mb-6">
                    <div className="mb-2 flex justify-between text-[10px] font-bold uppercase tracking-widest text-white/40">
                      <span>Capacity</span>
                      <span>{cls.capacity - spotsLeft}/{cls.capacity} booked</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${fill}%` }} />
                    </div>
                  </div>

                  {/* coaches */}
                  <div className="mb-5">
                    <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-white/40">Instructor</div>
                    <div className="flex flex-wrap gap-2">
                      {cls.coaches.map((name) => (
                        <button
                          key={name}
                          disabled={isBooked}
                          onClick={() => setCoachChoice((prev) => ({ ...prev, [key]: name }))}
                          aria-pressed={coach === name}
                          className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold tracking-wide transition-all disabled:cursor-default ${
                            coach === name
                              ? 'border-primary/50 bg-primary/15 text-white'
                              : 'border-white/10 bg-white/5 text-white/60 hover:border-white/30 hover:text-white'
                          }`}
                        >
                          <img src={COACHES[name]} alt="" className="h-6 w-6 rounded-full bg-white/10" />
                          {name.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mb-7 flex items-center gap-3 rounded-2xl border border-white/5 bg-black/40 px-4 py-3">
                    <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/70">{cls.location}</span>
                  </div>

                  {/* actions */}
                  {isPastDay ? (
                    <div className="rounded-2xl border border-white/10 bg-white/5 py-4 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">
                      Class has ended
                    </div>
                  ) : isBooked ? (
                    <div className="flex gap-3">
                      <div className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-green-500/30 bg-green-500/15 px-4 py-4 text-[11px] font-bold uppercase tracking-[0.2em] text-green-500">
                        <CheckCircle2 className="h-4 w-4" /> Booked
                      </div>
                      <button
                        onClick={() => toggleReminder(key)}
                        aria-label={entry.reminder ? 'Turn reminder off' : 'Turn reminder on'}
                        aria-pressed={Boolean(entry.reminder)}
                        className={`rounded-2xl border px-4 transition-colors ${entry.reminder ? 'border-primary bg-primary text-black' : 'border-white/10 bg-white/10 text-white/50 hover:text-white'}`}
                      >
                        <BellRing className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => cancelBooking(key, cls.title)}
                        className="rounded-2xl border border-white/10 bg-white/5 px-5 text-[11px] font-bold uppercase tracking-widest text-white/60 transition-colors hover:border-red-500/50 hover:text-red-500"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : isFull ? (
                    <button
                      onClick={() => toggleWaitlist(key, cls)}
                      className={`flex w-full items-center justify-center gap-3 whitespace-nowrap rounded-2xl border px-6 py-4 text-[12px] font-bold uppercase tracking-[0.18em] transition-colors ${
                        onWaitlist
                          ? 'border-primary/40 bg-primary/10 text-primary'
                          : 'border-white/15 bg-white/5 text-white hover:border-primary hover:text-primary'
                      }`}
                    >
                      <Hourglass className="h-4 w-4" /> {onWaitlist ? 'On waitlist - tap to leave' : 'Join waitlist'}
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setReminder(15);
                        setConfirming({ cls, key });
                      }}
                      className="flex w-full items-center justify-center gap-3 whitespace-nowrap rounded-2xl bg-primary px-6 py-4 text-[12px] font-bold uppercase tracking-[0.18em] text-black transition-all hover:bg-white hover:shadow-[0_10px_30px_rgba(211,165,35,0.3)] active:scale-[0.98]"
                    >
                      Book this class <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </motion.article>
              );
            })}
          </div>

          {/* My bookings */}
          <section className="mt-14" aria-labelledby="my-bookings">
            <h2 id="my-bookings" className="mb-5 font-heading text-3xl uppercase tracking-tight">
              My <span className="text-primary">Bookings</span>
            </h2>
            {upcoming.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-white/15 bg-white/5 px-6 py-10 text-center text-sm text-white/40">
                You have no upcoming bookings yet. Pick a class above to reserve your spot.
              </div>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {upcoming.map((b) => (
                  <li key={b.key} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className={`h-12 w-1.5 shrink-0 rounded-full ${b.cls.accent}`} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-heading text-xl uppercase leading-none">{b.cls.title}</div>
                      <div className="mt-1 text-xs text-white/50">
                        {fmtShort(b.date)} · {b.cls.start} · {b.cls.location}
                      </div>
                      <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-primary">
                        {b.type === 'waitlist' ? 'Waitlist' : `With ${b.coach.split(' ')[0]}`}
                      </div>
                    </div>
                    <button
                      onClick={() => cancelBooking(b.key, b.cls.title)}
                      aria-label={`Cancel ${b.cls.title}`}
                      className="rounded-full border border-white/10 p-2 text-white/40 transition-colors hover:border-red-500/50 hover:text-red-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Community CTA */}
          <div className="relative mt-14 overflow-hidden rounded-[2rem] border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-8 md:p-10">
            <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-start gap-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/20 text-primary">
                  <Users className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-heading text-2xl uppercase tracking-wide">Train with the community</h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/50">
                    See how you rank against other members and keep your streak alive. Elite members get priority waitlist access.
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center gap-3 whitespace-nowrap rounded-2xl bg-white px-8 py-4 text-[12px] font-bold uppercase tracking-[0.18em] text-black transition-colors hover:bg-primary"
              >
                <Trophy className="h-4 w-4" /> View leaderboard
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Booking confirmation dialog */}
      <AnimatePresence>
        {confirming && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4 backdrop-blur-md"
            onClick={() => setConfirming(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-title"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[#0e0e0e] p-7 shadow-2xl sm:p-9"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">Confirm booking</p>
              <h2 id="confirm-title" className="mt-2 font-heading text-4xl uppercase leading-none">{confirming.cls.title}</h2>
              <p className="mt-3 text-sm text-white/50">
                {fmtShort(selected)} · {confirming.cls.start} - {confirming.cls.end} · {confirming.cls.location}
              </p>
              <p className="mt-1 text-sm text-white/50">
                Instructor: {(coachChoice[confirming.key] || confirming.cls.coaches[0])}
              </p>

              <div className="mt-7">
                <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-white/40">Remind me before class</div>
                <div className="grid grid-cols-4 gap-2">
                  {REMINDER_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setReminder(opt.value)}
                      aria-pressed={reminder === opt.value}
                      className={`rounded-xl border py-3 text-[11px] font-bold transition-colors ${
                        reminder === opt.value
                          ? 'border-primary bg-primary/15 text-primary'
                          : 'border-white/10 bg-white/5 text-white/60 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex gap-3">
                <button
                  onClick={() => setConfirming(null)}
                  className="flex-1 rounded-2xl border border-white/10 bg-white/5 py-4 text-[11px] font-bold uppercase tracking-widest text-white/60 transition-colors hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmBooking}
                  className="flex-[2] whitespace-nowrap rounded-2xl bg-primary py-4 text-[12px] font-bold uppercase tracking-[0.18em] text-black transition-all hover:bg-white"
                >
                  Confirm booking
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full calendar dialog */}
      <AnimatePresence>
        {calendarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 px-4 backdrop-blur-md"
            onClick={() => setCalendarOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Class calendar"
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] border border-white/10 bg-[#0e0e0e] p-6 shadow-2xl sm:p-8"
            >
              <div className="mb-6 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCalendarMonth(new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1))}
                    aria-label="Previous month"
                    className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-white/60 hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <h2 className="min-w-[10rem] text-center font-heading text-3xl uppercase tracking-tight">
                    {monthStart.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                  </h2>
                  <button
                    onClick={() => setCalendarMonth(new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1))}
                    aria-label="Next month"
                    className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-white/60 hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                <button
                  onClick={() => setCalendarOpen(false)}
                  aria-label="Close calendar"
                  className="rounded-full border border-white/10 bg-white/5 p-2.5 text-white/60 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center sm:gap-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d} className="pb-2 text-[10px] font-bold uppercase tracking-widest text-white/40">{d}</div>
                ))}
                {monthCells.map((date, i) => {
                  if (!date) return <div key={`blank-${i}`} />;
                  const isSelected = sameDay(date, selected);
                  const isToday = sameDay(date, today);
                  const count = sessionsFor(date).length;
                  const hasBooking = Object.keys(bookings).some((k) => k.startsWith(toKey(date)));
                  return (
                    <button
                      key={toKey(date)}
                      onClick={() => {
                        setSelected(date);
                        setCalendarOpen(false);
                      }}
                      aria-label={fmtLong(date)}
                      aria-pressed={isSelected}
                      className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border text-sm font-bold transition-all sm:rounded-2xl ${
                        isSelected
                          ? 'border-primary bg-primary text-black'
                          : isToday
                            ? 'border-primary/60 bg-primary/10 text-white'
                            : 'border-white/10 bg-white/5 text-white/80 hover:border-white/30'
                      }`}
                    >
                      <span className="font-heading text-xl leading-none">{date.getDate()}</span>
                      <span className={`mt-1 text-[9px] font-bold uppercase tracking-wider ${isSelected ? 'text-black/70' : 'text-white/40'}`}>
                        {count} class{count === 1 ? '' : 'es'}
                      </span>
                      {hasBooking && <span className={`absolute right-2 top-2 h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-black' : 'bg-green-500'}`} />}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center gap-2 text-[11px] text-white/40">
                <span className="h-2 w-2 rounded-full bg-green-500" /> You have a booking on this day
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 z-[120] -translate-x-1/2 rounded-full border border-white/10 bg-black/85 px-6 py-3 text-[11px] font-bold uppercase tracking-widest text-white backdrop-blur-xl lg:bottom-10"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Classes;
