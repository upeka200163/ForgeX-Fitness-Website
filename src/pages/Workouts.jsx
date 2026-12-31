import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Award, CalendarClock, CheckCircle2, Clock, Dumbbell, Flame, ListChecks, Play, Plus, Search, Trophy, X, Zap } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import RoutineDetailDialog from '../components/RoutineDetailDialog';
import WorkoutSession from '../components/WorkoutSession';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { BUILT_IN_ROUTINES } from '../constants/routines';
import { routineExercises } from '../services/localPlanner';
import { estimateCalories, levelFromPoints, minutesOf, streakFromDates } from '../utils/progression';
import { fmtShort } from '../utils/classSchedule';

const CUSTOM_KEY = 'forgex_custom_routines';
const EMPTY_FORM = { title: '', category: 'Strength', minutes: '30', level: 'Beginner', target: '' };

const CATEGORIES = [
  { name: 'Strength', icon: Dumbbell, color: 'text-primary' },
  { name: 'Cardio', icon: Flame, color: 'text-orange-500' },
  { name: 'HIIT', icon: Zap, color: 'text-yellow-400' },
];

// Older saved custom routines have no exercises yet, so give them some.
const withExercises = (routine) =>
  routine.exercises?.length
    ? routine
    : { ...routine, exercises: routineExercises({ category: routine.category, minutes: minutesOf(routine.duration), level: routine.level }) };

const StatCard = ({ icon: Icon, value, label }) => (
  <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5">
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
      <Icon className="h-5 w-5" aria-hidden="true" />
    </div>
    <div>
      <div className="font-heading text-2xl leading-none">{value}</div>
      <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/40">{label}</div>
    </div>
  </div>
);

const Workouts = () => {
  const { user, updateStats } = useAuth();
  const stats = user?.stats || {};

  const [activeCategory, setActiveCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState(null);
  const [session, setSession] = useState(null);
  const [saved, setSaved] = useState(null);
  const [history, setHistory] = useState([]);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [formError, setFormError] = useState('');
  const [customForm, setCustomForm] = useState(EMPTY_FORM);
  const [customRoutines, setCustomRoutines] = useState(() => {
    try {
      const savedRoutines = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]');
      return Array.isArray(savedRoutines) ? savedRoutines : [];
    } catch {
      return [];
    }
  });

  const allRoutines = useMemo(() => [...BUILT_IN_ROUTINES, ...customRoutines.map(withExercises)], [customRoutines]);
  const visibleRoutines = allRoutines.filter((r) => {
    const matchesCategory = activeCategory === 'All' || r.category === activeCategory;
    const text = `${r.title} ${r.target}`.toLowerCase();
    return matchesCategory && text.includes(query.trim().toLowerCase());
  });

  const loadHistory = useCallback(async () => {
    if (!user?.id) return [];
    try {
      const { data, error } = await supabase
        .from('workouts')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(60);
      if (error) throw error;
      setHistory(data || []);
      return data || [];
    } catch {
      return [];
    }
  }, [user?.id]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const persistCustom = (next) => {
    setCustomRoutines(next);
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
    } catch {
      // Storage unavailable; the routine still exists for this session.
    }
  };

  const updateForm = (field) => (e) => {
    setFormError('');
    setCustomForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleCreateCustom = (e) => {
    e.preventDefault();
    const title = customForm.title.trim();
    const minutes = Number(customForm.minutes);
    if (!title) return setFormError('Please give your workout a name.');
    if (!Number.isFinite(minutes) || minutes < 5 || minutes > 180) {
      return setFormError('Duration must be between 5 and 180 minutes.');
    }

    const rounded = Math.round(minutes);
    persistCustom([
      ...customRoutines,
      {
        id: `custom-${Date.now()}`,
        custom: true,
        category: customForm.category,
        title,
        duration: `${rounded} Min`,
        level: customForm.level,
        target: customForm.target.trim() || 'Full Body',
        image: null,
        xp: Math.max(10, Math.round(rounded * 1.2)),
        description: 'Your own routine, with exercises picked to match its type and length.',
        exercises: routineExercises({ category: customForm.category, minutes: rounded, level: customForm.level }),
      },
    ]);
    setCustomForm(EMPTY_FORM);
    setFormError('');
    setShowCustomForm(false);
    setActiveCategory('All');
  };

  const handleDeleteCustom = (id) => persistCustom(customRoutines.filter((r) => r.id !== id));

  const startRoutine = (routine) => {
    setDetail(null);
    setSession(routine);
  };

  // Called when the member saves a finished (or partly finished) guided session.
  const finishSession = async ({ minutes, completedSets, totalSets }) => {
    const routine = session;
    const fraction = completedSets / totalSets;
    const earnedXp = Math.max(5, Math.round(routine.xp * fraction));
    const calories = estimateCalories(routine.category, minutes);
    const previousPoints = stats.points || 0;
    const newPoints = previousPoints + earnedXp;
    const newLevel = levelFromPoints(newPoints);
    const now = new Date().toISOString();

    try {
      const { error } = await supabase.from('workouts').insert([
        { user_id: user.id, title: routine.title, type: routine.level, duration: `${minutes} Min`, calories, date: now },
      ]);
      if (error) throw error;
    } catch (err) {
      console.error('Could not save the workout history:', err.message || err);
    }

    const previous = await loadHistory();
    const streak = streakFromDates([...previous.map((h) => h.date), now]);
    await updateStats({
      workoutsCompleted: (stats.workoutsCompleted || 0) + 1,
      points: newPoints,
      level: newLevel,
      caloriesBurned: (stats.caloriesBurned || 0) + calories,
      totalHours: Math.round(((stats.totalHours || 0) + minutes / 60) * 10) / 10,
      streak,
    });

    setSession(null);
    setSaved({ routine, minutes, earnedXp, calories, completedSets, totalSets, newLevel, leveledUp: newLevel > levelFromPoints(previousPoints) });
  };

  const inputClass = 'w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white focus:outline-none focus:border-primary';

  return (
    <div className="fx-app min-h-screen bg-[#050505] bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-[#111] via-[#050505] to-black text-white font-sans pb-28 lg:pb-16">
      <Navbar />
      <Sidebar />

      <main className="pt-28 md:pt-36 px-4 md:px-8 lg:ml-64 lg:px-10 xl:px-14">
        <div className="mx-auto max-w-[1400px]">
          {/* Header */}
          <div className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.3em] text-primary">Training library</p>
              <h1 className="font-heading text-5xl uppercase leading-none tracking-tight md:text-6xl">
                Workout <span className="text-primary">Library</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm text-white/50">Pick a routine, preview every exercise, then train set by set with a built-in rest timer.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowCustomForm(true)}
              className="flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-primary px-7 py-4 text-[11px] font-bold uppercase tracking-widest text-black shadow-[0_0_30px_rgba(211,165,35,0.2)] transition-all hover:bg-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Custom Workout
            </button>
          </div>

          {/* Stats */}
          <div className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon={Dumbbell} value={stats.workoutsCompleted || 0} label="Workouts done" />
            <StatCard icon={Flame} value={`${stats.streak || 0} day${stats.streak === 1 ? '' : 's'}`} label="Current streak" />
            <StatCard icon={Clock} value={`${stats.totalHours || 0} h`} label="Time trained" />
            <StatCard icon={Award} value={(stats.caloriesBurned || 0).toLocaleString()} label="Calories burned" />
          </div>

          {/* Search + filters */}
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div role="group" aria-label="Filter by category" className="flex gap-3 overflow-x-auto pb-1">
              {['All', ...CATEGORIES.map((c) => c.name)].map((name) => {
                const cat = CATEGORIES.find((c) => c.name === name);
                const isActive = activeCategory === name;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setActiveCategory(name)}
                    aria-pressed={isActive}
                    className={`flex items-center gap-2 whitespace-nowrap rounded-full px-6 py-2.5 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                      isActive ? 'bg-primary text-black' : 'border border-white/10 bg-white/5 text-white hover:bg-white/10'
                    }`}
                  >
                    {cat && <cat.icon className={`h-3 w-3 ${isActive ? 'text-black' : cat.color}`} aria-hidden="true" />}
                    {name === 'All' ? 'All Routines' : name}
                  </button>
                );
              })}
            </div>
            <div className="relative md:w-72">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search routines"
                aria-label="Search routines"
                className="w-full rounded-full border border-white/10 bg-white/5 py-2.5 pl-11 pr-4 text-sm outline-none transition-colors placeholder:text-white/30 focus:border-primary/60"
              />
            </div>
          </div>

          {/* Routine grid */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3 min-[1800px]:grid-cols-4">
            {visibleRoutines.length === 0 && (
              <p className="col-span-full rounded-3xl border border-dashed border-white/15 py-16 text-center text-sm font-bold uppercase tracking-widest text-white/40">
                No {activeCategory === 'All' ? '' : `${activeCategory} `}routines match. Try another filter or create a custom workout.
              </p>
            )}
            {visibleRoutines.map((routine, i) => (
              <motion.article
                key={routine.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 8) * 0.05 }}
                className="group flex flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-white/5"
              >
                <div className="relative h-44 bg-gradient-to-br from-primary/30 via-[#111] to-black">
                  {routine.image ? (
                    <img src={routine.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Dumbbell className="h-14 w-14 text-primary/40" aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute left-4 top-4 flex gap-2">
                    <span className="rounded-full border border-primary/30 bg-black/60 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary backdrop-blur">{routine.level}</span>
                    <span className="rounded-full border border-white/15 bg-black/60 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/80 backdrop-blur">{routine.category}</span>
                  </div>
                  {routine.custom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustom(routine.id)}
                      aria-label={`Delete ${routine.title}`}
                      className="absolute right-4 top-4 rounded-full bg-black/60 p-2 text-white/70 backdrop-blur transition-colors hover:text-red-400"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-heading text-3xl uppercase leading-none tracking-tight">{routine.title}</h3>
                  <p className="mt-2 text-xs font-bold uppercase tracking-widest text-white/40">{routine.target}</p>

                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/50">
                    <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />{routine.duration}</span>
                    <span className="flex items-center gap-1.5"><ListChecks className="h-3.5 w-3.5 text-primary" aria-hidden="true" />{routine.exercises.length} exercises</span>
                    <span className="flex items-center gap-1.5"><Trophy className="h-3.5 w-3.5 text-primary" aria-hidden="true" />+{routine.xp} XP</span>
                  </div>

                  <div className="mt-6 grid grid-cols-5 gap-3">
                    <button
                      type="button"
                      onClick={() => setDetail(routine)}
                      className="col-span-2 rounded-2xl border border-white/15 bg-white/5 py-3.5 text-[11px] font-bold uppercase tracking-widest transition-colors hover:border-primary hover:text-primary"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => startRoutine(routine)}
                      aria-label={`Start ${routine.title}`}
                      className="col-span-3 flex items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-white"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" /> Start
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>

          {/* Recent activity */}
          <section className="mt-14" aria-labelledby="recent-workouts">
            <div className="mb-5 flex items-end justify-between gap-4">
              <h2 id="recent-workouts" className="font-heading text-3xl uppercase tracking-tight">
                Recent <span className="text-primary">Activity</span>
              </h2>
              <Link to="/progress" className="text-[11px] font-bold uppercase tracking-widest text-white/50 transition-colors hover:text-primary">
                View progress
              </Link>
            </div>
            {history.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-white/15 bg-white/5 px-6 py-10 text-center text-sm text-white/40">
                No sessions yet. Start a routine above and your workouts will appear here.
              </div>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {history.slice(0, 6).map((w) => (
                  <li key={w.id || w.date} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-500/10 text-green-500">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold">{w.title}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-white/40">
                        <CalendarClock className="h-3 w-3" aria-hidden="true" />
                        {fmtShort(new Date(w.date))} · {w.duration} · {w.calories} kcal
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>

      {/* Routine details */}
      <AnimatePresence>
        {detail && <RoutineDetailDialog routine={detail} onClose={() => setDetail(null)} onStart={startRoutine} />}
      </AnimatePresence>

      {/* Guided session */}
      <AnimatePresence>
        {session && <WorkoutSession routine={session} onFinish={finishSession} onClose={() => setSession(null)} />}
      </AnimatePresence>

      {/* Saved summary */}
      <AnimatePresence>
        {saved && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 px-4 backdrop-blur-md"
            onClick={() => setSaved(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="saved-title"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[#0e0e0e] p-8 text-center shadow-2xl"
            >
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/15 text-green-500">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </div>
              <h2 id="saved-title" className="font-heading text-4xl uppercase">Workout saved</h2>
              <p className="mt-2 text-sm text-white/50">{saved.routine.title}: {saved.completedSets}/{saved.totalSets} sets in {saved.minutes} min</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="font-heading text-3xl text-primary">+{saved.earnedXp}</div>
                  <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/40">XP earned</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="font-heading text-3xl">~{saved.calories}</div>
                  <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/40">Calories</div>
                </div>
              </div>
              {saved.leveledUp && (
                <p role="status" className="mt-5 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-bold text-primary">
                  Level up! You are now level {saved.newLevel}.
                </p>
              )}
              <div className="mt-7 flex flex-col gap-3">
                <button type="button" onClick={() => setSaved(null)} className="rounded-2xl bg-primary py-4 text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-white">
                  Done
                </button>
                <Link to="/progress" className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/40 transition-colors hover:text-primary">
                  See my progress
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom workout form */}
      <AnimatePresence>
        {showCustomForm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowCustomForm(false)} className="absolute inset-0 bg-black/90 backdrop-blur-xl" />
            <motion.form
              onSubmit={handleCreateCustom}
              noValidate
              role="dialog"
              aria-modal="true"
              aria-label="Create a custom workout"
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg rounded-[2.5rem] border border-white/10 bg-[#0a0a0a] p-8 shadow-[0_0_50px_rgba(211,165,35,0.1)] sm:p-10"
            >
              <div className="mb-8 flex items-center justify-between">
                <h2 className="font-heading text-3xl uppercase tracking-tight">Custom <span className="text-primary">Workout</span></h2>
                <button type="button" onClick={() => setShowCustomForm(false)} aria-label="Close" className="rounded-full bg-white/5 p-3 transition-colors hover:bg-white/10">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <label htmlFor="cw-title" className="text-[10px] font-bold uppercase tracking-widest text-white/50">Workout Name</label>
                  <input id="cw-title" type="text" value={customForm.title} onChange={updateForm('title')} maxLength={40} placeholder="e.g. Morning Mobility" className={inputClass} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="cw-category" className="text-[10px] font-bold uppercase tracking-widest text-white/50">Category</label>
                    <select id="cw-category" value={customForm.category} onChange={updateForm('category')} className={inputClass}>
                      {CATEGORIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="cw-level" className="text-[10px] font-bold uppercase tracking-widest text-white/50">Level</label>
                    <select id="cw-level" value={customForm.level} onChange={updateForm('level')} className={inputClass}>
                      <option>Beginner</option>
                      <option>Intermediate</option>
                      <option>Advanced</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="cw-minutes" className="text-[10px] font-bold uppercase tracking-widest text-white/50">Duration (min)</label>
                    <input id="cw-minutes" type="number" min="5" max="180" value={customForm.minutes} onChange={updateForm('minutes')} className={inputClass} />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="cw-target" className="text-[10px] font-bold uppercase tracking-widest text-white/50">Target Muscles</label>
                    <input id="cw-target" type="text" value={customForm.target} onChange={updateForm('target')} maxLength={40} placeholder="Full Body" className={inputClass} />
                  </div>
                </div>
              </div>

              {formError && <p role="alert" className="mt-5 text-[11px] font-bold uppercase tracking-widest text-red-400">{formError}</p>}

              <button type="submit" className="mt-8 w-full rounded-xl bg-primary py-4 text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-white">
                Create Workout
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Workouts;
