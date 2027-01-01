// Class timetable, date helpers and persisted bookings shared by the Classes page and the Dashboard.

export const COACHES = {
  'Kasun Perera': 'https://api.dicebear.com/7.x/avataaars/svg?seed=Kasun',
  'Chaminda Silva': 'https://api.dicebear.com/7.x/avataaars/svg?seed=Chaminda',
  'Dilini Jayawardena': 'https://api.dicebear.com/7.x/avataaars/svg?seed=Dilini',
  'Roshan Fernando': 'https://api.dicebear.com/7.x/avataaars/svg?seed=Roshan',
  'Amila Wijesinghe': 'https://api.dicebear.com/7.x/avataaars/svg?seed=Amila',
};

export const CLASSES = {
  hiit: { id: 'hiit', title: 'HIIT Extreme', start: '18:00', end: '19:00', coaches: ['Kasun Perera', 'Amila Wijesinghe'], location: 'Studio A', capacity: 20, spotsLeft: 5, accent: 'bg-red-500' },
  core: { id: 'core', title: 'Core Power', start: '19:15', end: '20:00', coaches: ['Chaminda Silva', 'Roshan Fernando'], location: 'Studio B', capacity: 15, spotsLeft: 0, accent: 'bg-primary' },
  yoga: { id: 'yoga', title: 'Yoga Flow', start: '07:00', end: '08:00', coaches: ['Dilini Jayawardena'], location: 'Zen Room', capacity: 25, spotsLeft: 12, accent: 'bg-blue-500' },
  wod: { id: 'wod', title: 'Crossfit WOD', start: '17:00', end: '18:00', coaches: ['Roshan Fernando', 'Kasun Perera'], location: 'Main Floor', capacity: 12, spotsLeft: 2, accent: 'bg-orange-500' },
};

// Weekly timetable, indexed by JS weekday (0 = Sunday).
export const TIMETABLE = {
  0: ['yoga'],
  1: ['hiit', 'core', 'yoga'],
  2: ['wod', 'core'],
  3: ['hiit', 'yoga', 'wod'],
  4: ['core', 'wod'],
  5: ['hiit', 'core', 'yoga', 'wod'],
  6: ['yoga', 'hiit'],
};

export const REMINDER_OPTIONS = [
  { value: 0, label: 'Off' },
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '1 hour' },
];

// ----------------------------------------------------------------- dates
export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const toKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const sameDay = (a, b) => toKey(a) === toKey(b);
// Monday-first start of week
export const startOfWeek = (d) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));
export const fmtLong = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtShort = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

// Parses "YYYY-MM-DD" into a local date, or returns null when it is not a real calendar date.
export const fromKey = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;
  const [y, m, d] = match.slice(1).map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
};

export const sessionsFor = (date) => (TIMETABLE[date.getDay()] || []).map((id) => CLASSES[id]);
export const bookingKey = (date, cls) => `${toKey(date)}|${cls.id}`;

export const sessionTime = (date, hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m);
};

export const dayLabel = (date, today = new Date()) => {
  const base = startOfDay(today);
  if (sameDay(date, base)) return 'Today';
  if (sameDay(date, addDays(base, 1))) return 'Tomorrow';
  return fmtShort(date);
};

// ------------------------------------------------------- upcoming sessions
// The next sessions to show on the dashboard: everything the member booked or waitlisted first,
// then the soonest open classes to fill the list. Sessions that have already ended are skipped.
export const upcomingSessions = (bookings, { now = new Date(), limit = 4, horizonDays = 14 } = {}) => {
  const today = startOfDay(now);
  const notEnded = (date, cls) => sessionTime(date, cls.end) > now;

  const mine = Object.entries(bookings || {})
    .map(([key, booking]) => {
      const [dateKey, classId] = key.split('|');
      const date = fromKey(dateKey);
      const cls = CLASSES[classId];
      return date && cls && notEnded(date, cls) ? { key, date, cls, booking } : null;
    })
    .filter(Boolean);

  const open = [];
  for (let i = 0; i < horizonDays && open.length < limit * 2; i += 1) {
    const date = addDays(today, i);
    for (const cls of sessionsFor(date)) {
      const key = bookingKey(date, cls);
      if (!bookings?.[key] && notEnded(date, cls)) open.push({ key, date, cls, booking: null });
    }
  }

  const byTime = (a, b) => sessionTime(a.date, a.cls.start) - sessionTime(b.date, b.cls.start);
  const chosen = [...mine.sort(byTime).slice(0, limit)];
  chosen.push(...open.sort(byTime).slice(0, Math.max(0, limit - chosen.length)));
  return chosen.sort(byTime);
};

// Number of upcoming sessions the member has actually booked (waitlist entries are not counted).
export const countUpcomingBooked = (bookings, now = new Date()) =>
  upcomingSessions(bookings, { now, limit: 1000, horizonDays: 0 }).filter((s) => s.booking?.type === 'booked').length;

// ------------------------------------------------------- persisted bookings
export const BOOKINGS_EVENT = 'forgex-bookings-change';
export const bookingsStorageKey = (userId) => `forgex_bookings_${userId || 'guest'}`;

// In-memory copy used only when localStorage is unavailable (for example some private-browsing modes).
const memory = new Map();

export const readBookings = (userId) => {
  const key = bookingsStorageKey(userId);
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return memory.get(key) || {};
  }
};

export const writeBookings = (userId, bookings) => {
  const key = bookingsStorageKey(userId);
  memory.set(key, bookings);
  try {
    localStorage.setItem(key, JSON.stringify(bookings));
  } catch {
    // Storage unavailable: bookings still work for this session.
  }
};
