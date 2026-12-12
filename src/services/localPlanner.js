// Built-in, rule-based fitness & nutrition planner.
// It returns the same shape as the Gemini planner, and is used when no Gemini API key
// is configured or when the AI service is unavailable (rate limits, network errors...).

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Which weekdays (0 = Monday) are training days for N sessions per week.
const TRAINING_DAYS = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
};

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

// ---------------------------------------------------------------- exercises
// [name, coaching note]
const LIBRARY = {
  chest: {
    gym: [['Barbell Bench Press', 'Shoulder blades pinched, control the lowering phase'], ['Incline Dumbbell Press', 'Press up and slightly in, full stretch at the bottom'], ['Cable Chest Fly', 'Soft elbows, squeeze at the centre'], ['Chest Dip', 'Lean forward slightly, stop if shoulders pinch']],
    home: [['Push-Ups', 'Body in a straight line, chest to the floor'], ['Decline Push-Ups', 'Feet on a chair, keep your core tight'], ['Wide Push-Ups', 'Hands wider than shoulders, slow tempo'], ['Diamond Push-Ups', 'Elbows tucked, great for triceps too']],
  },
  back: {
    gym: [['Lat Pulldown', 'Pull to the upper chest, avoid swinging'], ['Seated Cable Row', 'Chest tall, squeeze shoulder blades together'], ['Barbell Row', 'Flat back, pull to the lower ribs'], ['Face Pull', 'Pull to eye level, rotate thumbs back']],
    home: [['Backpack Rows', 'Load a backpack, hinge forward, pull to the hip'], ['Superman Hold', 'Lift chest and legs, squeeze glutes'], ['Towel Door Rows', 'Lean back safely, pull chest to the door'], ['Reverse Snow Angels', 'Slow arcs, keep ribs down']],
  },
  legs: {
    gym: [['Barbell Back Squat', 'Brace your core, knees track over toes'], ['Romanian Deadlift', 'Hinge at the hips, keep the bar close'], ['Leg Press', 'Full range, do not lock your knees'], ['Walking Lunges', 'Long stride, upright torso'], ['Standing Calf Raise', 'Pause at the top']],
    home: [['Bodyweight Squats', 'Sit back and down, heels flat'], ['Reverse Lunges', 'Step back, front knee over the ankle'], ['Glute Bridges', 'Drive through heels, squeeze at the top'], ['Bulgarian Split Squats', 'Back foot on a chair, torso upright'], ['Single-Leg Calf Raises', 'Slow and controlled']],
  },
  shoulders: {
    gym: [['Dumbbell Shoulder Press', 'Press overhead without arching your back'], ['Lateral Raises', 'Lead with the elbows, light weight'], ['Rear Delt Fly', 'Slight bend in the elbows, squeeze the back']],
    home: [['Pike Push-Ups', 'Hips high, head between the arms'], ['Water Bottle Lateral Raises', 'Slow and controlled'], ['Plank Shoulder Taps', 'Keep hips still']],
  },
  arms: {
    gym: [['Barbell Curl', 'Elbows pinned to your sides'], ['Triceps Rope Pushdown', 'Fully extend and squeeze'], ['Hammer Curl', 'Neutral grip, no swinging']],
    home: [['Backpack Curls', 'Slow lowering phase'], ['Bench Dips', 'Shoulders down, elbows back'], ['Close-Grip Push-Ups', 'Elbows tight to the body']],
  },
  core: {
    gym: [['Hanging Knee Raise', 'Avoid swinging, curl the pelvis up'], ['Cable Crunch', 'Round the spine, exhale on the crunch']],
    home: [['Plank', 'Squeeze glutes, do not sag'], ['Dead Bug', 'Lower back stays on the floor'], ['Bicycle Crunches', 'Slow rotation, no neck pulling'], ['Mountain Climbers', 'Quick feet, steady hips']],
  },
  cardio: {
    gym: [['Treadmill Intervals', '1 min fast, 1 min easy'], ['Rowing Machine', 'Legs, then back, then arms'], ['Stationary Bike Sprints', 'Short hard efforts, easy recovery']],
    home: [['Jump Rope or Skipping', 'Stay light on your feet'], ['High Knees', 'Drive the knees up, pump the arms'], ['Burpees', 'Smooth rhythm, land softly'], ['Brisk Walk or Jog', 'Steady, conversational pace']],
  },
  mobility: {
    gym: [['Foam Rolling', 'Slow passes, pause on tight spots'], ['Hip Flexor Stretch', 'Squeeze the glute of the back leg'], ['Thoracic Rotations', 'Open up the upper back']],
    home: [['Cat-Cow', 'Move with your breathing'], ['Downward Dog to Cobra Flow', 'Smooth and controlled'], ['90/90 Hip Switches', 'Sit tall through the spine'], ['Hamstring Stretch', 'Hold without bouncing']],
  },
};

const SESSIONS = {
  push: { focus: 'Push - Chest, Shoulders & Triceps', groups: ['chest', 'chest', 'shoulders', 'shoulders', 'arms', 'core'] },
  pull: { focus: 'Pull - Back & Biceps', groups: ['back', 'back', 'back', 'arms', 'shoulders', 'core'] },
  legs: { focus: 'Legs & Glutes', groups: ['legs', 'legs', 'legs', 'legs', 'core', 'cardio'] },
  upper: { focus: 'Upper Body Strength', groups: ['chest', 'back', 'shoulders', 'arms', 'chest', 'back'] },
  lower: { focus: 'Lower Body & Core', groups: ['legs', 'legs', 'legs', 'core', 'legs', 'core'] },
  fullA: { focus: 'Full Body A', groups: ['legs', 'chest', 'back', 'shoulders', 'core', 'cardio'] },
  fullB: { focus: 'Full Body B', groups: ['legs', 'back', 'chest', 'arms', 'core', 'cardio'] },
  cardio: { focus: 'Cardio & Conditioning', groups: ['cardio', 'cardio', 'cardio', 'core', 'core', 'mobility'] },
  mobility: { focus: 'Mobility & Flexibility', groups: ['mobility', 'mobility', 'mobility', 'mobility', 'core', 'mobility'] },
  endurance: { focus: 'Endurance Intervals', groups: ['cardio', 'cardio', 'legs', 'core', 'cardio', 'mobility'] },
};

const splitFor = (goal, days) => {
  if (goal === 'Endurance') {
    const base = ['endurance', 'fullA', 'cardio', 'legs', 'endurance', 'mobility'];
    return base.slice(0, days);
  }
  if (goal === 'Flexibility') {
    const base = ['mobility', 'fullA', 'mobility', 'fullB', 'mobility', 'cardio'];
    return base.slice(0, days);
  }
  const bySplit = {
    2: ['fullA', 'fullB'],
    3: ['fullA', 'fullB', 'fullA'],
    4: ['upper', 'lower', 'upper', 'lower'],
    5: ['push', 'pull', 'legs', 'upper', 'cardio'],
    6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'],
  };
  const plan = [...bySplit[days]];
  if (goal === 'Weight Loss' && days >= 3) plan[plan.length - 1] = days === 3 ? 'fullB' : 'cardio';
  return plan;
};

const SESSION_SIZE = { '30 min': 4, '45 min': 5, '60 min': 6, '90 min': 8 };

const prescription = (goal, level) => {
  const sets = { Beginner: 3, Intermediate: 4, Advanced: 5 }[level] || 3;
  const table = {
    'Muscle Gain': { reps: '8-12', rest: '75s' },
    'Weight Loss': { reps: '12-15', rest: '45s' },
    Endurance: { reps: '15-20', rest: '30s' },
    Flexibility: { reps: '10-12', rest: '30s' },
    'General Health': { reps: '10-12', rest: '60s' },
  };
  return { sets, ...(table[goal] || table['General Health']) };
};

const buildSession = (sessionKey, { goal, level, equipment, duration }) => {
  const { focus, groups } = SESSIONS[sessionKey];
  const count = SESSION_SIZE[duration] || 5;
  const sourceKey = equipment === 'Home Only' ? 'home' : 'gym';
  const rx = prescription(goal, level);
  const used = new Map();
  const exercises = [];

  for (let i = 0; i < count; i += 1) {
    const group = groups[i % groups.length];
    const pool = LIBRARY[group][sourceKey];
    const index = (used.get(group) || 0) % pool.length;
    used.set(group, index + 1);
    const [name, notes] = pool[index];

    const isTimed = group === 'mobility' || name === 'Plank' || name === 'Superman Hold';
    const isCardio = group === 'cardio';
    exercises.push({
      name,
      sets: isCardio ? Math.max(3, rx.sets) : rx.sets,
      reps: isCardio ? '30-45s work' : isTimed ? '30-45s hold' : rx.reps,
      rest: isCardio ? '30s' : rx.rest,
      notes: i === 0 ? `Warm up for 5-10 minutes first. ${notes}` : notes,
    });
  }
  return { focus, exercises };
};

// ---------------------------------------------------------------- nutrition
// Foods per diet and meal. `a` lists allergens: gluten, lactose, nuts, soy, eggs, shellfish.
const f = (name, ...a) => ({ name, a });

const FOODS = {
  Standard: {
    Breakfast: [f('Scrambled eggs (3)', 'eggs'), f('Oatmeal 80g with banana', 'gluten'), f('Whole-wheat toast (2)', 'gluten'), f('String hoppers (4) with dhal curry'), f('Greek yogurt 150g', 'lactose'), f('Fresh papaya or mixed fruit')],
    Lunch: [f('Grilled chicken breast 180g'), f('Red rice 150g cooked'), f('Mixed vegetable curry'), f('Dhal curry 1 cup'), f('Pan-seared fish 180g'), f('Green leaf salad with lime')],
    Dinner: [f('Baked fish 200g'), f('Sweet potato 200g'), f('Steamed broccoli and carrots'), f('Chicken and vegetable stir-fry'), f('Brown rice 120g cooked'), f('Mallum (greens with coconut)')],
    Snacks: [f('Boiled egg (2)', 'eggs'), f('Banana or apple'), f('Roasted chickpeas 40g'), f('Cottage cheese 100g', 'lactose'), f('Handful of almonds 30g', 'nuts'), f('Whey protein shake', 'lactose')],
  },
  Vegetarian: {
    Breakfast: [f('Vegetable omelette (3 eggs)', 'eggs'), f('Oatmeal 80g with berries', 'gluten'), f('Greek yogurt 150g with fruit', 'lactose'), f('String hoppers (4) with dhal curry'), f('Whole-grain toast with peanut butter', 'gluten', 'nuts')],
    Lunch: [f('Paneer and vegetable curry 150g', 'lactose'), f('Red rice 150g cooked'), f('Dhal curry 1.5 cups'), f('Chickpea salad with olive oil'), f('Tofu stir-fry 180g', 'soy'), f('Cucumber and tomato salad')],
    Dinner: [f('Lentil and vegetable stew'), f('Quinoa 120g cooked'), f('Grilled tofu or tempeh 180g', 'soy'), f('Steamed greens'), f('Egg curry (2 eggs)', 'eggs'), f('Brown rice 120g cooked')],
    Snacks: [f('Greek yogurt 150g', 'lactose'), f('Fruit and a handful of nuts', 'nuts'), f('Boiled egg (2)', 'eggs'), f('Roasted chickpeas 40g'), f('Hummus with carrot sticks')],
  },
  Vegan: {
    Breakfast: [f('Oatmeal 80g with banana and chia', 'gluten'), f('Tofu scramble 150g', 'soy'), f('Smoothie: banana, spinach, plant protein'), f('String hoppers (4) with dhal curry'), f('Fresh fruit bowl')],
    Lunch: [f('Lentil and vegetable curry 1.5 cups'), f('Red rice 150g cooked'), f('Chickpea and quinoa salad'), f('Tempeh or tofu stir-fry 180g', 'soy'), f('Roasted vegetables with olive oil')],
    Dinner: [f('Black bean and sweet potato bowl'), f('Quinoa 120g cooked'), f('Mallum (greens with coconut)'), f('Lentil soup with vegetables'), f('Brown rice 120g cooked')],
    Snacks: [f('Peanut butter on apple slices', 'nuts'), f('Roasted chickpeas 40g'), f('Fruit and seeds'), f('Hummus with vegetables'), f('Plant protein shake')],
  },
  Keto: {
    Breakfast: [f('Eggs fried in butter (3)', 'eggs', 'lactose'), f('Avocado half'), f('Cheese omelette', 'eggs', 'lactose'), f('Bacon or turkey slices'), f('Black coffee or green tea')],
    Lunch: [f('Grilled chicken thighs 200g'), f('Large green salad with olive oil'), f('Zucchini noodles with pesto', 'nuts', 'lactose'), f('Pan-seared fish 180g'), f('Steamed non-starchy vegetables')],
    Dinner: [f('Salmon or fatty fish 200g'), f('Cauliflower mash with butter', 'lactose'), f('Sauteed spinach in olive oil'), f('Steak or beef 180g'), f('Roasted broccoli')],
    Snacks: [f('Almonds or walnuts 30g', 'nuts'), f('Cheese cubes 40g', 'lactose'), f('Boiled egg (2)', 'eggs'), f('Celery with nut butter', 'nuts'), f('Olives')],
  },
  Paleo: {
    Breakfast: [f('Scrambled eggs (3) with vegetables', 'eggs'), f('Sweet potato hash'), f('Fresh fruit bowl'), f('Avocado half'), f('Smoked salmon 80g')],
    Lunch: [f('Grilled chicken breast 180g'), f('Roasted sweet potato 200g'), f('Large mixed salad with olive oil'), f('Pan-seared fish 180g'), f('Steamed vegetables')],
    Dinner: [f('Baked salmon 200g'), f('Roasted root vegetables'), f('Grilled lean beef 180g'), f('Sauteed greens in coconut oil'), f('Cauliflower rice')],
    Snacks: [f('Boiled egg (2)', 'eggs'), f('Apple or berries'), f('Handful of almonds 30g', 'nuts'), f('Coconut chunks'), f('Carrot and cucumber sticks')],
  },
  Mediterranean: {
    Breakfast: [f('Greek yogurt with honey and berries', 'lactose'), f('Whole-grain toast with olive oil and tomato', 'gluten'), f('Vegetable omelette (2 eggs)', 'eggs'), f('Fresh fruit'), f('Handful of walnuts 25g', 'nuts')],
    Lunch: [f('Grilled fish or chicken 180g'), f('Chickpea, cucumber and tomato salad'), f('Whole-grain pita 1', 'gluten'), f('Lentil soup'), f('Olive oil and lemon dressing')],
    Dinner: [f('Baked fish with herbs 200g'), f('Roasted vegetables with olive oil'), f('Quinoa or brown rice 120g cooked'), f('Grilled prawns 150g', 'shellfish'), f('Greens with feta', 'lactose')],
    Snacks: [f('Hummus with vegetables'), f('Olives and a few almonds', 'nuts'), f('Fresh fruit'), f('Greek yogurt 150g', 'lactose'), f('Whole-grain crackers', 'gluten')],
  },
};

const SAFE_SWAPS = {
  Breakfast: ['Fresh fruit bowl', 'Rice porridge with fruit', 'Banana and a glass of water'],
  Lunch: ['Steamed rice and vegetables', 'Mixed salad with lime', 'Grilled vegetables'],
  Dinner: ['Steamed vegetables', 'Baked sweet potato', 'Mixed green salad'],
  Snacks: ['Fresh fruit', 'Rice cakes', 'Carrot and cucumber sticks'],
};

const MEALS = [
  { meal: 'Breakfast', time: '7:30 AM', share: 0.25, items: 3 },
  { meal: 'Lunch', time: '12:30 PM', share: 0.35, items: 4 },
  { meal: 'Dinner', time: '7:30 PM', share: 0.3, items: 4 },
  { meal: 'Snacks', time: '4:00 PM', share: 0.1, items: 2 },
];

const buildMeals = (diet, allergies, macros) => {
  const catalog = FOODS[diet] || FOODS.Standard;
  const blocked = new Set((allergies || []).map((a) => String(a).toLowerCase()));

  return MEALS.map(({ meal, time, share, items }) => {
    const safe = catalog[meal].filter((food) => !food.a.some((allergen) => blocked.has(allergen)));
    const foods = safe.slice(0, items).map((food) => food.name);
    for (const swap of SAFE_SWAPS[meal]) {
      if (foods.length >= Math.min(items, 2)) break;
      foods.push(swap);
    }
    return {
      meal,
      time,
      calories: Math.round((macros.calories * share) / 5) * 5,
      foods,
      macros: {
        protein: Math.round(macros.protein * share),
        carbs: Math.round(macros.carbs * share),
        fats: Math.round(macros.fats * share),
      },
    };
  });
};

// ---------------------------------------------------------------- calories
const computeMacros = ({ age, gender, height, weight, goal, diet, days, calorieTarget }) => {
  const bmr = 10 * weight + 6.25 * height - 5 * age + (gender === 'Male' ? 5 : gender === 'Female' ? -161 : -78);
  const tdee = bmr * (1.2 + Math.min(days, 6) * 0.07);
  const adjust = { 'Weight Loss': -450, 'Muscle Gain': 300, Endurance: 150, Flexibility: 0, 'General Health': 0 }[goal] ?? 0;
  const floor = gender === 'Male' ? 1500 : 1200;

  let calories = Math.max(floor, tdee + adjust);
  // Only trust a manual target that is realistic.
  if (calorieTarget >= 1000 && calorieTarget <= 6000) calories = Math.max(floor, calorieTarget);
  calories = Math.round(calories / 10) * 10;

  const proteinPerKg = goal === 'Muscle Gain' || goal === 'Weight Loss' ? 2.0 : 1.6;
  const protein = Math.round(weight * proteinPerKg);

  let fats;
  let carbs;
  if (diet === 'Keto') {
    carbs = 30;
    fats = Math.max(30, Math.round((calories - protein * 4 - carbs * 4) / 9));
  } else {
    fats = Math.round((calories * 0.27) / 9);
    carbs = Math.max(50, Math.round((calories - protein * 4 - fats * 9) / 4));
  }
  return { protein, carbs, fats, calories };
};

// ---------------------------------------------------------------- public API
export const sanitizeCalorieTarget = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 1000 && n <= 6000 ? Math.round(n) : '';
};

export const generateLocalPlan = (form = {}) => {
  const name = (form.name || 'Athlete').trim() || 'Athlete';
  const goal = form.goal || 'General Health';
  const level = form.fitnessLevel || 'Beginner';
  const equipment = form.equipment || 'Both';
  const duration = form.sessionDuration || '45 min';
  const diet = form.dietType || 'Standard';
  const allergies = Array.isArray(form.allergies) ? form.allergies : [];
  const days = Math.min(6, Math.max(2, Math.round(num(form.daysPerWeek, level === 'Beginner' ? 3 : 4))));

  const macros = computeMacros({
    age: num(form.age, 28),
    gender: form.gender,
    height: num(form.height, 170),
    weight: num(form.weight, 70),
    goal,
    diet,
    days,
    calorieTarget: Number(form.calorieTarget),
  });

  const trainingDays = TRAINING_DAYS[days];
  const split = splitFor(goal, days);
  const weeklyWorkout = DAY_NAMES.map((day, i) => {
    const slot = trainingDays.indexOf(i);
    if (slot === -1) {
      return { day, focus: i === 6 ? 'Complete Rest' : 'Rest & Recovery', isRest: true, exercises: [] };
    }
    const { focus, exercises } = buildSession(split[slot], { goal, level, equipment, duration });
    return { day, focus, isRest: false, exercises };
  });

  const timeline = form.timeline || '8 weeks';
  const target = num(form.targetWeight, 0);
  const targetText = target ? ` with a target weight of ${target}kg` : '';
  const summary =
    `${name}, here is your ${timeline} ${goal.toLowerCase()} plan: ${days} training days per week ` +
    `(${duration} sessions, ${level.toLowerCase()} level, ${equipment.toLowerCase()} equipment)${targetText}. ` +
    `Your daily nutrition target is about ${macros.calories} kcal with ${macros.protein}g of protein (${diet.toLowerCase()} diet).`;

  const goalTips = {
    'Weight Loss': 'Add a 20-30 minute walk on rest days; a steady calorie deficit and daily movement drive fat loss.',
    'Muscle Gain': 'Spread your protein across 4 meals and add weight or reps every 1-2 weeks (progressive overload).',
    Endurance: 'Increase weekly cardio volume by no more than about 10% to build stamina without overuse injuries.',
    Flexibility: 'Spend 10 minutes on mobility work daily; consistency matters more than depth.',
    'General Health': 'Aim for 7,000-10,000 steps a day on top of your training sessions.',
  };
  const tips = [
    goalTips[goal] || goalTips['General Health'],
    'Drink at least 2.5-3 litres of water daily; hydration directly affects performance and recovery.',
    'Sleep 7-9 hours every night; this is when your body repairs and builds muscle.',
    'Warm up for 5-10 minutes before every session and stop any exercise that causes sharp pain.',
    'Portion sizes in the meal plan are a guide: adjust them so each meal matches its calorie target.',
    'This plan is general guidance, not medical advice. Check with a doctor before starting if you have a health condition.',
  ];
  if (allergies.length) tips.splice(1, 0, `Your meal plan avoids: ${allergies.join(', ')}. Always check food labels too.`);

  return {
    summary,
    weeklyWorkout,
    mealPlan: buildMeals(diet, allergies, macros),
    macros,
    tips,
    source: 'local',
  };
};
