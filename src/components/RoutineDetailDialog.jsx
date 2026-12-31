import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Clock, Dumbbell, Flame, ListChecks, Play, Target, X } from 'lucide-react';
import { estimateCalories, minutesOf } from '../utils/progression';

// Preview of a routine: description, key numbers and every exercise with sets, reps and rest.
const RoutineDetailDialog = ({ routine, onClose, onStart }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const totalSets = routine.exercises.reduce((sum, e) => sum + e.sets, 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[110] flex items-start justify-center overflow-y-auto bg-black/80 px-4 py-8 backdrop-blur-md sm:py-14"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="routine-title"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-[2rem] border border-white/10 bg-[#0e0e0e] shadow-2xl"
      >
        <div className="relative h-44 bg-gradient-to-br from-primary/30 via-[#111] to-black">
          {routine.image && <img src={routine.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0e0e0e] to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 rounded-full border border-white/10 bg-black/50 p-2.5 text-white/80 backdrop-blur transition-colors hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute bottom-4 left-6 flex gap-2">
            <span className="rounded-full border border-primary/30 bg-primary/15 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary">{routine.level}</span>
            <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/70">{routine.category}</span>
          </div>
        </div>

        <div className="p-6 sm:p-9">
          <h2 id="routine-title" className="font-heading text-4xl uppercase leading-none sm:text-5xl">{routine.title}</h2>
          {routine.description && <p className="mt-3 text-sm leading-relaxed text-white/50">{routine.description}</p>}

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [Clock, 'Duration', routine.duration],
              [ListChecks, 'Exercises', `${routine.exercises.length} (${totalSets} sets)`],
              [Flame, 'Calories', `~${estimateCalories(routine.category, minutesOf(routine.duration))}`],
              [Target, 'Focus', routine.target],
            ].map(([Icon, label, value]) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <Icon className="mb-2 h-4 w-4 text-primary" aria-hidden="true" />
                <dd className="text-sm font-bold leading-tight">{value}</dd>
                <dt className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/40">{label}</dt>
              </div>
            ))}
          </dl>

          <h3 className="mb-3 mt-8 text-[10px] font-bold uppercase tracking-[0.25em] text-white/40">Exercises</h3>
          <ol className="divide-y divide-white/10 rounded-2xl border border-white/10">
            {routine.exercises.map((exercise, index) => (
              <li key={exercise.name} className="flex items-start gap-4 px-4 py-4 sm:px-5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className="text-sm font-bold">{exercise.name}</span>
                    <span className="text-xs font-bold text-primary">{exercise.sets} x {exercise.reps}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-white/40">Rest {exercise.rest}. {exercise.notes}</p>
                </div>
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={() => onStart(routine)}
            className="mt-8 flex w-full items-center justify-center gap-3 rounded-2xl bg-primary py-4 text-xs font-bold uppercase tracking-[0.2em] text-black transition-all hover:bg-white"
          >
            <Play className="h-4 w-4" aria-hidden="true" /> Start workout <Dumbbell className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default RoutineDetailDialog;
