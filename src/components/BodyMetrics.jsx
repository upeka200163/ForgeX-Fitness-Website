import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calculator } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ACTIVITY_LEVELS, calculateBodyMetrics } from '../utils/bodyMetrics';

const STORAGE_KEY = 'forgex_body_metrics';

const fieldClass =
  'w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none transition-colors focus:border-primary/60';

const Stat = ({ label, value, unit, hint }) => (
  <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">{label}</div>
    <div className="mt-2 font-heading text-3xl leading-none text-white">
      {value} {unit && <span className="text-sm text-white/40">{unit}</span>}
    </div>
    {hint && <div className="mt-2 text-xs text-white/40">{hint}</div>}
  </div>
);

// Body metrics calculator: BMI, healthy weight range, BMR and daily calorie targets.
const BodyMetrics = () => {
  const { user } = useAuth();
  const [form, setForm] = useState(() => {
    const defaults = {
      heightCm: '',
      weightKg: user?.stats?.currentWeight ? String(user.stats.currentWeight) : '',
      age: '',
      gender: 'male',
      activity: 'moderate',
    };
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') };
    } catch {
      return defaults;
    }
  });

  const update = (field) => (e) => {
    const next = { ...form, [field]: e.target.value };
    setForm(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage unavailable; the calculator still works.
    }
  };

  const result = calculateBodyMetrics(form);
  // BMI scale marker position: 15 -> 40 mapped to 0 -> 100%
  const marker = result ? Math.min(100, Math.max(0, ((result.bmi - 15) / 25) * 100)) : 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      aria-labelledby="body-metrics-title"
      className="mt-10 rounded-[2rem] border border-white/10 bg-white/5 p-6 sm:p-10"
    >
      <div className="mb-8 flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
          <Calculator className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h3 id="body-metrics-title" className="font-heading text-xl uppercase tracking-widest">Body Metrics</h3>
          <p className="text-xs text-white/40">BMI, healthy weight range and daily calorie targets</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="block">
          <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Height (cm)</span>
          <input type="number" inputMode="decimal" placeholder="175" value={form.heightCm} onChange={update('heightCm')} className={fieldClass} />
        </label>
        <label className="block">
          <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Weight (kg)</span>
          <input type="number" inputMode="decimal" placeholder="75" value={form.weightKg} onChange={update('weightKg')} className={fieldClass} />
        </label>
        <label className="block">
          <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Age</span>
          <input type="number" inputMode="numeric" placeholder="25" value={form.age} onChange={update('age')} className={fieldClass} />
        </label>
        <label className="block">
          <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Gender</span>
          <select value={form.gender} onChange={update('gender')} className={fieldClass}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </label>
        <label className="block sm:col-span-2 lg:col-span-1">
          <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Activity</span>
          <select value={form.activity} onChange={update('activity')} className={fieldClass}>
            {ACTIVITY_LEVELS.map((a) => (
              <option key={a.id} value={a.id}>{a.label}</option>
            ))}
          </select>
        </label>
      </div>

      {result ? (
        <div className="mt-8" aria-live="polite">
          <div className="mb-8">
            <div className="mb-3 flex items-end justify-between gap-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Your BMI</div>
                <div className="font-heading text-5xl leading-none">{result.bmi}</div>
              </div>
              <div className={`text-sm font-bold ${result.category.tone}`}>{result.category.label}</div>
            </div>
            <div className="relative h-3 overflow-hidden rounded-full bg-gradient-to-r from-blue-500 via-green-500 via-60% to-red-500">
              <span
                className="absolute top-0 h-full w-1 -translate-x-1/2 rounded-full bg-white shadow-[0_0_0_2px_rgba(0,0,0,0.6)]"
                style={{ left: `${marker}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[10px] font-bold uppercase tracking-widest text-white/30">
              <span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Healthy weight range" value={`${result.healthyMin}-${result.healthyMax}`} unit="kg" hint="BMI 18.5 to 24.9 at your height" />
            <Stat label="Resting calories (BMR)" value={result.bmr} unit="kcal" hint="What your body burns at rest" />
            <Stat label="Maintain weight" value={result.maintain} unit="kcal/day" hint="Based on your activity level" />
            <Stat label="Lose / gain" value={`${result.lose} / ${result.gain}`} unit="kcal" hint="About -0.5 kg or +0.3 kg per week" />
          </div>
          <p className="mt-6 text-xs leading-relaxed text-white/30">
            These are estimates for adults and are not medical advice. Muscle mass can raise BMI without extra body fat.
          </p>
        </div>
      ) : (
        <p className="mt-8 rounded-2xl border border-dashed border-white/15 px-6 py-8 text-center text-sm text-white/40">
          Enter your height, weight and age to see your BMI and daily calorie targets.
        </p>
      )}
    </motion.section>
  );
};

export default BodyMetrics;
