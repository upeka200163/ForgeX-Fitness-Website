export const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Counts consecutive days (ending today, or yesterday if today is still in progress) that met the goal.
export const hydrationStreak = (log, goal, today = new Date()) => {
  let streak = 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if ((log[dayKey(cursor)] || 0) < goal) cursor.setDate(cursor.getDate() - 1);
  while ((log[dayKey(cursor)] || 0) >= goal) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};
