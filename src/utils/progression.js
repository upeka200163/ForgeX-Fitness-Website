import { addDays, startOfDay, toKey } from './classSchedule';

// Members level up every 100 XP (the sidebar and profile menu show the same 100 XP bar).
export const POINTS_PER_LEVEL = 100;
export const levelFromPoints = (points) => Math.floor(Math.max(0, Number(points) || 0) / POINTS_PER_LEVEL) + 1;

// Rough energy use per minute of training, by routine type.
const KCAL_PER_MINUTE = { Strength: 5.5, Cardio: 9, HIIT: 10 };
export const estimateCalories = (category, minutes) =>
  Math.round((KCAL_PER_MINUTE[category] || 6) * Math.max(0, Number(minutes) || 0));

// Consecutive training days ending today (or yesterday, if today's session has not happened yet).
export const streakFromDates = (isoDates, now = new Date()) => {
  const days = new Set(isoDates.map((d) => toKey(new Date(d))));
  let cursor = startOfDay(now);
  if (!days.has(toKey(cursor))) cursor = addDays(cursor, -1);
  let streak = 0;
  while (days.has(toKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
};

// "45 Min" or "45" -> 45
export const minutesOf = (duration) => Math.max(1, parseInt(String(duration), 10) || 30);

// "75s" -> 75 (rest between sets)
export const restSeconds = (rest, fallback = 60) => {
  const n = parseInt(String(rest), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
