import React, { useState } from 'react';
import { Droplets, Minus, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { dayKey, hydrationStreak } from '../utils/hydration';

const DEFAULT_GOAL = 8; // glasses (about 250 ml each)

// Daily water intake tracker saved in the browser.
const HydrationTracker = () => {
  const { user } = useAuth();
  const storageKey = `forgex_hydration_${user?.id || 'guest'}`;
  const [state, setState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return { goal: saved.goal || DEFAULT_GOAL, log: saved.log || {} };
    } catch {
      return { goal: DEFAULT_GOAL, log: {} };
    }
  });

  const today = new Date();
  const todayKey = dayKey(today);
  const count = state.log[todayKey] || 0;
  const percent = Math.min(100, Math.round((count / state.goal) * 100));
  const reached = count >= state.goal;

  const commit = (next) => {
    setState(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Storage unavailable; tracking still works for this session.
    }
  };

  const setCount = (value) => commit({ ...state, log: { ...state.log, [todayKey]: Math.max(0, Math.min(24, value)) } });
  const setGoal = (value) => commit({ ...state, goal: Math.max(4, Math.min(16, value)) });

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i));
    return { key: dayKey(d), label: d.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2), value: state.log[dayKey(d)] || 0 };
  });
  const streak = hydrationStreak(state.log, state.goal, today);

  return (
    <section aria-labelledby="hydration-title" className="mt-10 rounded-[2rem] border border-white/10 bg-white/5 p-6 sm:p-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10 text-blue-400">
            <Droplets className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h3 id="hydration-title" className="font-heading text-xl uppercase tracking-widest">Hydration</h3>
            <p className="text-xs text-white/40">One glass is about 250 ml</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs text-white/50">
          <span className="font-bold uppercase tracking-widest">Daily goal</span>
          <button type="button" aria-label="Decrease daily goal" onClick={() => setGoal(state.goal - 1)} className="rounded-lg border border-white/10 p-1.5 hover:border-primary hover:text-primary">
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[4.5rem] text-center font-bold text-white">{state.goal} glasses</span>
          <button type="button" aria-label="Increase daily goal" onClick={() => setGoal(state.goal + 1)} className="rounded-lg border border-white/10 p-1.5 hover:border-primary hover:text-primary">
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="mb-3 flex items-end justify-between">
            <div className="font-heading text-5xl leading-none">
              {count}<span className="text-xl text-white/40"> / {state.goal}</span>
            </div>
            <div className={`text-sm font-bold ${reached ? 'text-green-500' : 'text-white/50'}`} role="status">
              {reached ? 'Goal reached, great job!' : `${state.goal - count} to go`}
            </div>
          </div>
          <div
            role="progressbar"
            aria-label="Water intake today"
            aria-valuemin={0}
            aria-valuemax={state.goal}
            aria-valuenow={Math.min(count, state.goal)}
            className="h-3 overflow-hidden rounded-full bg-white/10"
          >
            <div className={`h-full rounded-full transition-all duration-500 ${reached ? 'bg-green-500' : 'bg-blue-500'}`} style={{ width: `${percent}%` }} />
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {Array.from({ length: state.goal }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Set water intake to ${i + 1} glasses`}
                aria-pressed={i < count}
                onClick={() => setCount(i + 1 === count ? i : i + 1)}
                className={`flex h-11 w-9 items-center justify-center rounded-lg border transition-all ${i < count ? 'border-blue-500/40 bg-blue-500/20 text-blue-400' : 'border-white/10 text-white/25 hover:border-white/30'}`}
              >
                <Droplets className="h-4 w-4" aria-hidden="true" />
              </button>
            ))}
          </div>

          <div className="mt-6 flex gap-3">
            <button type="button" onClick={() => setCount(count + 1)} className="rounded-2xl bg-primary px-7 py-3.5 text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-white">
              + Add a glass
            </button>
            <button type="button" onClick={() => setCount(count - 1)} disabled={count === 0} className="rounded-2xl border border-white/15 px-6 py-3.5 text-[11px] font-bold uppercase tracking-widest text-white/70 transition-colors hover:border-primary hover:text-primary disabled:opacity-40">
              Undo
            </button>
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
            <span>Last 7 days</span>
            <span>{streak} day streak</span>
          </div>
          <div className="flex h-36 items-end gap-2" role="img" aria-label="Water intake for the last seven days">
            {week.map((d, i) => {
              const h = Math.min(100, Math.round((d.value / state.goal) * 100));
              return (
                <div key={d.key} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-28 w-full items-end overflow-hidden rounded-lg bg-white/5">
                    <div className={`w-full rounded-lg ${d.value >= state.goal ? 'bg-green-500' : 'bg-blue-500/70'} ${i === 6 ? 'opacity-100' : 'opacity-80'}`} style={{ height: `${h}%` }} />
                  </div>
                  <span className={`text-[10px] font-bold uppercase ${i === 6 ? 'text-primary' : 'text-white/30'}`}>{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HydrationTracker;
