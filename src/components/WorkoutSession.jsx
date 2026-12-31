import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ChevronRight, Clock, Flame, Pause, Play, SkipForward, Timer, Trophy, X } from 'lucide-react';
import { estimateCalories, restSeconds } from '../utils/progression';

const fmtClock = (totalSeconds) => {
  const s = Math.max(0, Math.round(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

// Guided workout: one set at a time with a rest countdown between sets.
// `onFinish({ minutes, completedSets, totalSets })` saves the session, `onClose` leaves without saving.
const WorkoutSession = ({ routine, onFinish, onClose }) => {
  // Every set of every exercise, in order.
  const queue = useMemo(
    () => routine.exercises.flatMap((exercise, exIndex) => Array.from({ length: exercise.sets }, (_, i) => ({ exIndex, set: i + 1 }))),
    [routine]
  );
  const totalSets = queue.length;

  const [step, setStep] = useState(0); // index of the current set = number of sets already completed
  const [rest, setRest] = useState(null); // { endsAt } while resting
  const [finished, setFinished] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [stoppedAt, setStoppedAt] = useState(null);
  const restTimer = useRef(null);
  // Blocks a second tap on "Complete set" while the screen is still animating out (it would count twice).
  const busy = useRef(false);

  // Clock for the elapsed time and the rest countdown (display only).
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  useEffect(() => () => clearTimeout(restTimer.current), []);

  const current = queue[Math.min(step, totalSets - 1)];
  const exercise = routine.exercises[current.exIndex];
  const doneSets = step;
  const next = queue[step + 1];
  const nextExercise = next ? routine.exercises[next.exIndex] : null;
  const restLeft = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0;
  const elapsedSeconds = Math.max(0, ((stoppedAt || now) - startedAt) / 1000);
  const minutes = Math.max(1, Math.round(elapsedSeconds / 60));
  const percent = Math.round((doneSets / totalSets) * 100);

  // The step already moved on when the set was completed, so ending the rest only clears the countdown.
  const advance = () => {
    clearTimeout(restTimer.current);
    setRest(null);
    busy.current = false;
  };

  const startRest = (seconds) => {
    clearTimeout(restTimer.current);
    setRest({ endsAt: Date.now() + seconds * 1000 });
    restTimer.current = setTimeout(advance, seconds * 1000);
  };

  const completeSet = () => {
    if (busy.current) return;
    busy.current = true;
    if (step >= totalSets - 1) {
      setStep(totalSets);
      setStoppedAt(Date.now());
      setFinished(true);
      return;
    }
    // Move on to the next set straight away; the rest period is a countdown before it starts.
    setStep((s) => s + 1);
    startRest(restSeconds(exercise.rest));
  };

  const extendRest = () => {
    if (!rest) return;
    clearTimeout(restTimer.current);
    const endsAt = rest.endsAt + 15000;
    setRest({ endsAt });
    restTimer.current = setTimeout(advance, Math.max(0, endsAt - Date.now()));
  };

  const finishEarly = () => {
    busy.current = true;
    clearTimeout(restTimer.current);
    setRest(null);
    setStoppedAt(Date.now());
    setFinished(true);
  };

  // Escape asks for confirmation instead of silently losing the session.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !finished && setConfirmQuit(true);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finished]);

  const resting = Boolean(rest) && !finished;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={`${routine.title} workout`}
      className="fixed inset-0 z-[120] flex flex-col overflow-y-auto bg-[#050505] text-white"
    >
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6 sm:py-10">
        {/* header */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-primary">{routine.category} · {routine.level}</p>
            <h2 className="truncate font-heading text-3xl uppercase leading-none">{routine.title}</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 font-mono text-sm" aria-label="Elapsed time">
              <Clock className="h-4 w-4 text-primary" aria-hidden="true" /> {fmtClock(elapsedSeconds)}
            </div>
            {!finished && (
              <button
                type="button"
                onClick={() => setConfirmQuit(true)}
                aria-label="Quit workout"
                className="rounded-full border border-white/10 bg-white/5 p-2.5 text-white/60 transition-colors hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {/* progress */}
        <div className="mb-8">
          <div className="mb-2 flex justify-between text-[10px] font-bold uppercase tracking-widest text-white/40">
            <span>{doneSets} of {totalSets} sets</span>
            <span>{percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Workout progress"
            aria-valuemin={0}
            aria-valuemax={totalSets}
            aria-valuenow={doneSets}
            className="h-2 overflow-hidden rounded-full bg-white/10"
          >
            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${percent}%` }} />
          </div>
        </div>

        <AnimatePresence mode="wait">
          {finished ? (
            <motion.div key="done" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Trophy className="h-10 w-10" aria-hidden="true" />
              </div>
              <h3 className="font-heading text-5xl uppercase">{doneSets === totalSets ? 'Workout complete' : 'Nice effort'}</h3>
              <p className="mt-3 max-w-sm text-sm text-white/50">
                {doneSets === totalSets ? 'You finished every set. Save your session to earn XP.' : 'You finished part of the routine. Save it to earn XP for the sets you completed.'}
              </p>
              <dl className="mt-8 grid w-full max-w-md grid-cols-3 gap-3">
                {[
                  ['Time', `${minutes} min`],
                  ['Sets', `${doneSets}/${totalSets}`],
                  ['Calories', `~${estimateCalories(routine.category, minutes)}`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <dd className="font-heading text-2xl leading-none">{value}</dd>
                    <dt className="mt-2 text-[10px] font-bold uppercase tracking-widest text-white/40">{label}</dt>
                  </div>
                ))}
              </dl>
              <div className="mt-8 flex w-full max-w-md flex-col gap-3">
                <button
                  type="button"
                  disabled={doneSets === 0}
                  onClick={() => onFinish({ minutes, completedSets: doneSets, totalSets })}
                  className="w-full rounded-2xl bg-primary py-4 text-xs font-bold uppercase tracking-widest text-black transition-all hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Save workout
                </button>
                <button type="button" onClick={onClose} className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/40 transition-colors hover:text-white">
                  Discard
                </button>
              </div>
            </motion.div>
          ) : resting ? (
            <motion.div key="rest" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-1 flex-col items-center justify-center text-center">
              <Timer className="mb-4 h-8 w-8 text-primary" aria-hidden="true" />
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/40">Rest</p>
              <div className="my-4 font-heading text-[7rem] leading-none sm:text-[9rem]" role="timer" aria-live="off" aria-label="Rest time remaining">
                {fmtClock(restLeft)}
              </div>
              <p className="text-sm text-white/50">
                Up next: <span className="font-semibold text-white">{exercise.name}</span>, set {current.set} of {exercise.sets}
              </p>
              <div className="mt-8 flex gap-3">
                <button type="button" onClick={extendRest} className="rounded-2xl border border-white/15 bg-white/5 px-7 py-4 text-[11px] font-bold uppercase tracking-widest transition-colors hover:border-primary hover:text-primary">
                  +15 s
                </button>
                <button type="button" onClick={advance} className="flex items-center gap-2 rounded-2xl bg-primary px-8 py-4 text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-white">
                  <SkipForward className="h-4 w-4" aria-hidden="true" /> Skip rest
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div key={`set-${step}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} className="flex flex-1 flex-col">
              <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 sm:p-9">
                <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
                  Exercise {current.exIndex + 1} of {routine.exercises.length}
                </p>
                <h3 className="mt-3 font-heading text-5xl uppercase leading-none sm:text-6xl">{exercise.name}</h3>
                <p className="mt-4 text-sm leading-relaxed text-white/50">{exercise.notes}</p>

                <div className="mt-8 grid grid-cols-3 gap-3">
                  {[
                    ['Set', `${current.set} / ${exercise.sets}`],
                    ['Target', `${exercise.reps}`],
                    ['Rest', `${exercise.rest}`],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-2xl border border-white/10 bg-black/30 p-4 text-center">
                      <div className="font-heading text-2xl leading-none sm:text-3xl">{value}</div>
                      <div className="mt-2 text-[10px] font-bold uppercase tracking-widest text-white/40">{label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={completeSet}
                className="mt-6 flex w-full items-center justify-center gap-3 rounded-2xl bg-primary py-5 text-xs font-bold uppercase tracking-[0.2em] text-black shadow-[0_0_30px_rgba(211,165,35,0.25)] transition-all hover:bg-white"
              >
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> Complete set
              </button>

              <div className="mt-5 flex items-center justify-between gap-4 text-xs text-white/40">
                <span className="flex min-w-0 items-center gap-2">
                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {nextExercise ? `Next: ${nextExercise.name}${next.exIndex === current.exIndex ? ` (set ${next.set})` : ''}` : 'Last set of the workout'}
                  </span>
                </span>
                {step > 0 && (
                  <button type="button" onClick={finishEarly} className="flex shrink-0 items-center gap-1.5 font-bold uppercase tracking-widest text-white/50 transition-colors hover:text-primary">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" /> Finish early
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* quit confirmation */}
      <AnimatePresence>
        {confirmQuit && !finished && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="alertdialog"
            aria-label="Quit workout?"
            className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#0e0e0e] p-7 text-center">
              <h3 className="font-heading text-3xl uppercase">Quit workout?</h3>
              <p className="mt-3 text-sm text-white/50">
                {step > 0 ? 'You can save the sets you have completed, or leave without saving.' : 'Your session has not started yet. Leave without saving?'}
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <button type="button" onClick={() => setConfirmQuit(false)} className="rounded-2xl bg-primary py-3.5 text-[11px] font-bold uppercase tracking-widest text-black hover:bg-white">
                  <Play className="mr-2 inline h-3.5 w-3.5" aria-hidden="true" /> Keep going
                </button>
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmQuit(false);
                      finishEarly();
                    }}
                    className="rounded-2xl border border-white/15 py-3.5 text-[11px] font-bold uppercase tracking-widest text-white hover:border-primary hover:text-primary"
                  >
                    <Pause className="mr-2 inline h-3.5 w-3.5" aria-hidden="true" /> Stop and review
                  </button>
                )}
                <button type="button" onClick={onClose} className="text-[11px] font-bold uppercase tracking-[0.2em] text-red-400 hover:text-red-300">
                  Leave without saving
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default WorkoutSession;
