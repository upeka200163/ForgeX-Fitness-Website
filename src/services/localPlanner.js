// Built-in, rule-based fitness & nutrition planner.
// It returns the same shape as the Gemini planner and is used when no Gemini API key is
// configured or when the AI service is unavailable (rate limits, network errors...).
// Everything in the plan is derived from the details the member entered.

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Which weekdays (0 = Monday) are training days for N sessions per week.
const TRAINING_DAYS = {
  1: [2],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

// ---------------------------------------------------------------- exercises
// [name, coaching note, timed?]  (timed exercises are holds, not repetitions)
const MOBILITY = [
  ['Foam Rolling', 'Slow passes, pause on tight spots', true],
  ['Hip Flexor Stretch', 'Squeeze the glute of the back leg', true],
  ['Thoracic Rotations', 'Open up the upper back', true],
  ['Cat-Cow', 'Move with your breathing', true],
  ['Downward Dog to Cobra Flow', 'Smooth and controlled', true],
  ['90/90 Hip Switches', 'Sit tall through the spine', true],
  ["World's Greatest Stretch", 'Lunge, rotate and reach, then switch sides', true],
  ['Hamstring Stretch', 'Hold without bouncing', true],
  ["Child's Pose", 'Relax your shoulders and breathe slowly', true],
  ['Pigeon Stretch', 'Keep the hips square to the floor', true],
  ['Seated Spinal Twist', 'Lengthen first, then rotate', true],
];

const LIBRARY = {
  chest: {
    gym: [['Barbell Bench Press', 'Shoulder blades pinched, control the lowering phase'], ['Incline Dumbbell Press', 'Press up and slightly in, full stretch at the bottom'], ['Cable Chest Fly', 'Soft elbows, squeeze at the centre'], ['Chest Dip', 'Lean forward slightly, stop if shoulders pinch'], ['Dumbbell Pullover', 'Keep the ribs down and stretch the chest']],
    home: [['Push-Ups', 'Body in a straight line, chest to the floor'], ['Decline Push-Ups', 'Feet on a chair, keep your core tight'], ['Wide Push-Ups', 'Hands wider than shoulders, slow tempo'], ['Diamond Push-Ups', 'Elbows tucked, great for triceps too'], ['Archer Push-Ups', 'Shift your weight side to side']],
  },
  back: {
    gym: [['Lat Pulldown', 'Pull to the upper chest, avoid swinging'], ['Seated Cable Row', 'Chest tall, squeeze shoulder blades together'], ['Barbell Row', 'Flat back, pull to the lower ribs'], ['Face Pull', 'Pull to eye level, rotate thumbs back'], ['Single-Arm Dumbbell Row', 'Pull the elbow to the hip, no twisting']],
    home: [['Backpack Rows', 'Load a backpack, hinge forward, pull to the hip'], ['Superman Hold', 'Lift chest and legs, squeeze glutes', true], ['Towel Door Rows', 'Lean back safely, pull chest to the door'], ['Reverse Snow Angels', 'Slow arcs, keep ribs down'], ['Prone Y Raises', 'Thumbs up, lift with the upper back']],
  },
  legs: {
    gym: [['Barbell Back Squat', 'Brace your core, knees track over toes'], ['Romanian Deadlift', 'Hinge at the hips, keep the bar close'], ['Leg Press', 'Full range, do not lock your knees'], ['Walking Lunges', 'Long stride, upright torso'], ['Leg Curl', 'Slow lowering phase'], ['Standing Calf Raise', 'Pause at the top'], ['Goblet Squat', 'Elbows inside the knees at the bottom']],
    home: [['Bodyweight Squats', 'Sit back and down, heels flat'], ['Reverse Lunges', 'Step back, front knee over the ankle'], ['Glute Bridges', 'Drive through heels, squeeze at the top'], ['Bulgarian Split Squats', 'Back foot on a chair, torso upright'], ['Step-Ups', 'Drive through the heel of the top foot'], ['Single-Leg Calf Raises', 'Slow and controlled'], ['Wall Sit', 'Thighs parallel to the floor', true]],
  },
  shoulders: {
    gym: [['Dumbbell Shoulder Press', 'Press overhead without arching your back'], ['Lateral Raises', 'Lead with the elbows, light weight'], ['Rear Delt Fly', 'Slight bend in the elbows, squeeze the back'], ['Arnold Press', 'Rotate as you press, stay smooth']],
    home: [['Pike Push-Ups', 'Hips high, head between the arms'], ['Water Bottle Lateral Raises', 'Slow and controlled'], ['Plank Shoulder Taps', 'Keep hips still'], ['Backpack Overhead Press', 'Press straight up, ribs down']],
  },
  arms: {
    gym: [['Barbell Curl', 'Elbows pinned to your sides'], ['Triceps Rope Pushdown', 'Fully extend and squeeze'], ['Hammer Curl', 'Neutral grip, no swinging'], ['Skull Crushers', 'Lower to the forehead, elbows in']],
    home: [['Backpack Curls', 'Slow lowering phase'], ['Bench Dips', 'Shoulders down, elbows back'], ['Close-Grip Push-Ups', 'Elbows tight to the body'], ['Backpack Hammer Curls', 'Neutral grip, no swinging']],
  },
  core: {
    gym: [['Hanging Knee Raise', 'Avoid swinging, curl the pelvis up'], ['Cable Crunch', 'Round the spine, exhale on the crunch'], ['Ab Wheel Rollout', 'Brace first, stop before your back arches'], ['Cable Woodchop', 'Rotate through the torso, not the arms']],
    home: [['Plank', 'Squeeze glutes, do not sag', true], ['Dead Bug', 'Lower back stays on the floor'], ['Bicycle Crunches', 'Slow rotation, no neck pulling'], ['Mountain Climbers', 'Quick feet, steady hips'], ['Lying Leg Raises', 'Press the lower back into the floor'], ['Side Plank', 'Stack the hips, lift tall', true], ['Russian Twists', 'Rotate the ribs, keep the chest lifted']],
  },
  cardio: {
    gym: [['Treadmill Intervals', 'Hard effort, then easy recovery'], ['Rowing Machine', 'Legs, then back, then arms'], ['Stationary Bike Sprints', 'Short hard efforts, easy recovery'], ['Cross-Trainer Steady State', 'Keep a conversational pace'], ['Stair Climber', 'Stand tall, do not lean on the rails']],
    home: [['Jump Rope or Skipping', 'Stay light on your feet'], ['High Knees', 'Drive the knees up, pump the arms'], ['Burpees', 'Smooth rhythm, land softly'], ['Brisk Walk or Jog', 'Steady, conversational pace'], ['Jumping Jacks', 'Land softly on the balls of your feet'], ['Shadow Boxing', 'Stay light, turn the hips into each punch'], ['Skater Hops', 'Sideways bounds, soft landings']],
  },
};
LIBRARY.mobility = { gym: MOBILITY, home: MOBILITY };

// When a muscle group runs out of fresh exercises, borrow from a related group instead of repeating.
const FALLBACK = {
  chest: ['shoulders', 'arms', 'core'],
  back: ['arms', 'shoulders', 'core'],
  legs: ['core', 'cardio'],
  shoulders: ['arms', 'chest'],
  arms: ['shoulders', 'chest', 'back'],
  core: ['mobility', 'legs'],
  cardio: ['core', 'legs'],
  mobility: ['core', 'legs'],
};

const SESSIONS = {
  push: { focus: 'Push: Chest, Shoulders & Triceps', groups: ['chest', 'chest', 'shoulders', 'shoulders', 'arms', 'arms', 'core', 'core'] },
  pull: { focus: 'Pull: Back & Biceps', groups: ['back', 'back', 'back', 'arms', 'arms', 'shoulders', 'core', 'core'] },
  legs: { focus: 'Legs & Glutes', groups: ['legs', 'legs', 'legs', 'legs', 'legs', 'core', 'core', 'cardio'] },
  upper: { focus: 'Upper Body Strength', groups: ['chest', 'back', 'shoulders', 'chest', 'back', 'arms', 'arms', 'core'] },
  lower: { focus: 'Lower Body & Core', groups: ['legs', 'legs', 'legs', 'core', 'legs', 'core', 'legs', 'cardio'] },
  fullA: { focus: 'Full Body A', groups: ['legs', 'chest', 'back', 'shoulders', 'core', 'legs', 'arms', 'cardio'] },
  fullB: { focus: 'Full Body B', groups: ['legs', 'back', 'chest', 'arms', 'core', 'legs', 'shoulders', 'cardio'] },
  cardio: { focus: 'Cardio & Conditioning', groups: ['cardio', 'cardio', 'cardio', 'core', 'cardio', 'core', 'mobility', 'cardio'] },
  hiit: { focus: 'HIIT & Core', groups: ['cardio', 'core', 'legs', 'cardio', 'core', 'cardio', 'legs', 'core'] },
  mobility: { focus: 'Mobility & Flexibility', groups: ['mobility', 'mobility', 'mobility', 'mobility', 'mobility', 'mobility', 'core', 'mobility'] },
  endurance: { focus: 'Endurance Intervals', groups: ['cardio', 'cardio', 'legs', 'core', 'cardio', 'core', 'cardio', 'mobility'] },
};

const splitFor = (goal, days) => {
  if (goal === 'Endurance') return ['endurance', 'fullA', 'cardio', 'legs', 'endurance', 'mobility', 'cardio'].slice(0, days);
  if (goal === 'Flexibility') return ['mobility', 'fullA', 'mobility', 'fullB', 'mobility', 'cardio', 'mobility'].slice(0, days);
  const bySplit = {
    1: ['fullA'],
    2: ['fullA', 'fullB'],
    3: ['fullA', 'fullB', 'fullA'],
    4: ['upper', 'lower', 'upper', 'lower'],
    5: ['push', 'pull', 'legs', 'upper', 'cardio'],
    6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'],
    7: ['push', 'pull', 'legs', 'upper', 'lower', 'cardio', 'mobility'],
  };
  const plan = [...bySplit[days]];
  if (goal === 'Weight Loss' && days >= 3) plan[plan.length - 1] = days === 3 ? 'fullB' : 'hiit';
  return plan;
};

const SESSION_SIZE = { '30 min': 4, '45 min': 5, '60 min': 7, '90 min': 9 };

const prescription = (goal, level) => {
  const sets = { Beginner: 3, Intermediate: 4, Advanced: 5 }[level] || 3;
  const table = {
    'Muscle Gain': { reps: '8-12', accessory: '10-15', rest: '75s' },
    'Weight Loss': { reps: '12-15', accessory: '15-20', rest: '45s' },
    Endurance: { reps: '15-20', accessory: '20-25', rest: '30s' },
    Flexibility: { reps: '10-12', accessory: '12-15', rest: '30s' },
    'General Health': { reps: '10-12', accessory: '12-15', rest: '60s' },
  };
  return { sets, ...(table[goal] || table['General Health']) };
};

const rotate = (list, by) => {
  if (!list.length) return list;
  const n = ((by % list.length) + list.length) % list.length;
  return [...list.slice(n), ...list.slice(0, n)];
};

// Picks `count` different exercises for a session. Exercises never repeat inside a session, and
// `variant` rotates the choices so the same kind of session differs from day to day.
const pickExercises = ({ groups, count, source, variant }) => {
  const used = new Set();
  const picked = [];
  let cursor = 0;
  let idle = 0;

  while (picked.length < count && idle < groups.length + 2) {
    const group = groups[cursor % groups.length];
    cursor += 1;
    const candidates = [group, ...(FALLBACK[group] || [])];
    let found = null;
    for (const g of candidates) {
      found = rotate(LIBRARY[g][source], variant * 2).find(([name]) => !used.has(name));
      if (found) {
        picked.push({ group: g, item: found });
        used.add(found[0]);
        break;
      }
    }
    idle = found ? 0 : idle + 1;
  }
  return picked;
};

const WORK_REST = {
  'Weight Loss': '40s on / 20s off',
  Endurance: '3 min tempo',
  Flexibility: '30s steady',
  'Muscle Gain': '30-45s hard',
  'General Health': '30-45s work',
};

const buildSession = (sessionKey, { goal, level, equipment, count, variant }) => {
  const { focus, groups } = SESSIONS[sessionKey];
  const source = equipment === 'Home Only' ? 'home' : 'gym';
  const rx = prescription(goal, level);
  const picked = pickExercises({ groups, count, source, variant });

  const exercises = picked.map(({ group, item }, i) => {
    const [name, notes, timed] = item;
    const isCardio = group === 'cardio';
    const isMobility = group === 'mobility';
    const compound = i < 2 && !isCardio && !isMobility;

    let sets = compound ? rx.sets : Math.max(2, rx.sets - 1);
    let reps = compound ? rx.reps : rx.accessory;
    let rest = rx.rest;
    if (isCardio) {
      sets = clamp(rx.sets + 1, 4, 6);
      reps = WORK_REST[goal] || WORK_REST['General Health'];
      rest = '60s';
    } else if (isMobility || timed) {
      sets = goal === 'Flexibility' ? 3 : 2;
      reps = goal === 'Flexibility' ? '45-60s hold' : '30-45s hold';
      rest = '15s';
    }
    return { name, sets, reps, rest, notes };
  });
  return { focus, exercises };
};

const WARMUPS = {
  mobility: '3 minutes of light movement (walking, arm and hip circles) before you start.',
  cardio: '5 minutes at an easy pace plus leg swings and walking lunges.',
  strength: '5 minutes of easy cardio, then 1-2 light sets of your first exercise.',
};

const sessionKind = (key) => (['mobility'].includes(key) ? 'mobility' : ['cardio', 'hiit', 'endurance'].includes(key) ? 'cardio' : 'strength');

// Exercises for a standalone routine (used by the Workouts page for custom routines).
export const routineExercises = ({ category = 'Strength', minutes = 30, level = 'Beginner', equipment = 'Both' } = {}) => {
  const key = { Strength: 'fullA', Cardio: 'cardio', HIIT: 'hiit' }[category] || 'fullA';
  const count = clamp(Math.round(num(minutes, 30) / 7), 3, 9);
  const goal = category === 'Strength' ? 'Muscle Gain' : category === 'HIIT' ? 'Weight Loss' : 'Endurance';
  return buildSession(key, { goal, level, equipment, count, variant: 0 }).exercises;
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


// ------------------------------------------------------------- portion sizes
// Each food gets a role with a typical calorie amount per serving. A meal's servings are scaled so
// the foods add up to the calories planned for that meal.
const ROLE_RULES = [
  ['protein', /chicken|fish|salmon|egg|omelette|tofu|tempeh|yogurt|paneer|beef|steak|prawn|turkey|bacon|cheese|whey|protein|dhal|lentil|chickpea|bean|hummus|cottage/i],
  ['carb', /rice|oat|toast|hoppers|potato|quinoa|pita|crackers|roti|noodle|bread/i],
  ['veg', /salad|vegetable|broccoli|spinach|greens|mallum|cauliflower|zucchini|carrot|cucumber|stir-fry|curry|stew|soup|celery/i],
  ['fat', /avocado|nut|almond|walnut|peanut|olive|coconut|butter|seeds|chia/i],
  ['fruit', /banana|apple|papaya|berries|fruit/i],
];
const ROLE_KCAL = { protein: 220, carb: 190, veg: 70, fat: 140, fruit: 90, mixed: 180 };
const roleOf = (name) => (ROLE_RULES.find(([, re]) => re.test(name)) || ['mixed'])[0];

const roundQuarter = (n) => Math.round(n * 4) / 4;

const scaleName = (name, mult) => {
  let scaled = false;
  let out = name.replace(/(\d+)g\b/g, (_, n) => {
    scaled = true;
    return `${Math.max(5, Math.round((Number(n) * mult) / 5) * 5)}g`;
  });
  out = out.replace(/\((\d+)\)/g, (_, n) => {
    scaled = true;
    return `(${Math.max(1, Math.round(Number(n) * mult))})`;
  });
  out = out.replace(/(\d+(?:\.\d+)?)\s*(cups?)/i, (_, n) => {
    scaled = true;
    const amount = roundQuarter(Number(n) * mult);
    return `${amount} ${amount === 1 ? 'cup' : 'cups'}`;
  });
  if (!scaled && Math.abs(mult - 1) > 0.12) {
    const amount = roundQuarter(mult);
    out += ` x ${amount} ${amount === 1 ? 'serving' : 'servings'}`;
  }
  return out;
};

const buildMeals = (diet, allergies, macros) => {
  const catalog = FOODS[diet] || FOODS.Standard;
  const blocked = new Set((allergies || []).map((a) => String(a).toLowerCase()));

  return MEALS.map(({ meal, time, share, items }) => {
    const safe = catalog[meal].filter((food) => !food.a.some((allergen) => blocked.has(allergen)));
    const names = safe.slice(0, items).map((food) => food.name);
    for (const swap of SAFE_SWAPS[meal]) {
      if (names.length >= Math.min(items, 2)) break;
      names.push(swap);
    }

    const mealCalories = Math.round((macros.calories * share) / 5) * 5;
    const base = names.map((name) => ROLE_KCAL[roleOf(name)]);
    const total = base.reduce((sum, v) => sum + v, 0);
    const mult = clamp(mealCalories / total, 0.5, 2.5);

    return {
      meal,
      time,
      calories: mealCalories,
      foods: names.map((name, i) => `${scaleName(name, mult)} (~${Math.round((base[i] * mult) / 5) * 5} kcal)`),
      macros: {
        protein: Math.round(macros.protein * share),
        carbs: Math.round(macros.carbs * share),
        fats: Math.round(macros.fats * share),
      },
    };
  });
};

// ---------------------------------------------------------------- calories
const parseWeeks = (timeline) => {
  const match = /(\d+)\s*(week|month)/i.exec(timeline || '');
  if (!match) return 8;
  return Number(match[1]) * (match[2].toLowerCase() === 'month' ? 4.345 : 1);
};

const GOAL_ADJUST = { 'Weight Loss': -450, 'Muscle Gain': 300, Endurance: 150, Flexibility: 0, 'General Health': 0 };

const computeMacros = ({ age, gender, height, weight, goal, diet, days, calorieTarget, targetWeight, weeks }) => {
  const bmr = 10 * weight + 6.25 * height - 5 * age + (gender === 'Male' ? 5 : gender === 'Female' ? -161 : -78);
  const tdee = bmr * (1.2 + Math.min(days, 6) * 0.07);
  const floor = gender === 'Male' ? 1500 : 1200;

  const delta = targetWeight ? targetWeight - weight : 0;
  const hasTarget = Math.abs(delta) >= 0.5;
  const conflict = hasTarget && ((goal === 'Muscle Gain' && delta < 0) || (goal === 'Weight Loss' && delta > 0));

  let adjust = GOAL_ADJUST[goal] ?? 0;
  let wantedRate = null;
  let safeRate = null;
  let capped = false;

  if (hasTarget && !conflict) {
    wantedRate = Math.abs(delta) / weeks;
    if (delta < 0) {
      safeRate = Math.max(0.25, weight * 0.01); // up to 1% of bodyweight per week
      const rate = Math.min(wantedRate, safeRate);
      capped = wantedRate > safeRate;
      adjust = -clamp(Math.round((rate * 7700) / 7), 250, 800);
    } else {
      safeRate = Math.max(0.15, weight * 0.005); // lean gains: about 0.5% per week
      const rate = Math.min(wantedRate, safeRate);
      capped = wantedRate > safeRate;
      adjust = clamp(Math.round((rate * 7700) / 7), 150, 500);
    }
  }

  let calories = tdee + adjust;
  const manual = calorieTarget >= 1000 && calorieTarget <= 6000;
  if (manual) calories = calorieTarget;
  const floored = calories < floor;
  calories = Math.max(floor, calories);

  const proteinPerKg =
    ({ 'Muscle Gain': 2.0, 'Weight Loss': 2.0, Endurance: 1.6, Flexibility: 1.4, 'General Health': 1.6 }[goal] ?? 1.6) +
    (diet === 'Vegan' ? 0.2 : 0);
  const protein = Math.min(Math.round(weight * proteinPerKg), Math.round((calories * 0.35) / 4));

  let fats;
  let carbs;
  if (diet === 'Keto') {
    carbs = 30;
    fats = Math.max(40, Math.round((calories - protein * 4 - carbs * 4) / 9));
  } else {
    fats = Math.max(Math.round(weight * 0.7), Math.round((calories * 0.27) / 9));
    carbs = Math.max(50, Math.round((calories - protein * 4 - fats * 9) / 4));
  }

  // Report the calories the macros actually add up to, so every number on screen agrees.
  const finalCalories = Math.round((protein * 4 + carbs * 4 + fats * 9) / 10) * 10;
  const weeklyChange = ((finalCalories - tdee) * 7) / 7700;

  return {
    protein,
    carbs,
    fats,
    calories: finalCalories,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    proteinPerKg: Math.round((protein / weight) * 10) / 10,
    weeklyChange: Math.round(weeklyChange * 100) / 100,
    wantedRate,
    safeRate,
    capped,
    conflict,
    manual,
    floored,
    floor,
    delta,
  };
};

// -------------------------------------------------------------------- tips
const goalTips = {
  'Weight Loss': 'Add a 20-30 minute walk on rest days. A steady calorie deficit and daily movement drive fat loss.',
  'Muscle Gain': 'Spread your protein across 4 meals and add reps or weight whenever your sets feel easy (progressive overload).',
  Endurance: 'Increase weekly cardio volume by no more than about 10% to build stamina without overuse injuries.',
  Flexibility: 'Spend 10 minutes on mobility work every day. Consistency matters more than how deep you stretch.',
  'General Health': 'Aim for 7,000-10,000 steps a day on top of your training sessions.',
};

const levelTips = {
  Beginner: 'Focus on form before load. When you can finish every set at the top of the rep range, add the smallest weight jump.',
  Intermediate: 'Track your weights. Try to beat last week by one rep or a small weight increase on your main lifts.',
  Advanced: 'Rotate intensity: plan one easier week every 4 to 6 weeks and use tempo or pauses to keep progressing.',
};

const dietTips = {
  Vegan: 'Take a vitamin B12 supplement and combine legumes with grains or seeds so you get all essential amino acids.',
  Vegetarian: 'Pair iron-rich foods (lentils, spinach, chickpeas) with vitamin C such as lime or tomato to absorb more iron.',
  Keto: 'Add extra salt and drink plenty of water to avoid the "keto flu", and keep carbs under about 30 g a day.',
  Paleo: 'Choose starchy vegetables such as sweet potato around your training sessions for energy.',
  Mediterranean: 'Cook with olive oil, eat fish twice a week and fill half your plate with vegetables.',
  Standard: 'Build each plate from a protein, a smart carbohydrate and vegetables, and keep processed snacks occasional.',
};

const buildTips = (ctx) => {
  const { macros, days, level, equipment, duration, diet, allergies, goal, weight, target, timeline } = ctx;
  const tips = [];
  const abs = (n) => Math.abs(n).toFixed(2);

  if (macros.conflict) {
    tips.push(`Your target weight (${target} kg) does not match a ${goal} goal, so your calories follow the goal instead. Change the target weight if you would like the plan to aim for it.`);
  } else if (macros.wantedRate !== null && macros.capped) {
    const weeksNeeded = Math.ceil(Math.abs(macros.delta) / Math.abs(macros.weeklyChange || macros.safeRate));
    tips.push(`Reaching ${target} kg in ${timeline} would need about ${abs(macros.wantedRate)} kg per week, faster than the safe ${abs(macros.safeRate)} kg per week. This plan uses about ${abs(macros.weeklyChange)} kg per week, so expect to get there in roughly ${weeksNeeded} weeks. A longer timeline is easier to stick to.`);
  } else if (macros.wantedRate !== null) {
    tips.push(`At about ${abs(macros.weeklyChange)} kg per week you should reach ${target} kg within your ${timeline}. Weigh yourself on the same day each week and adjust calories by 100-150 if you stall for two weeks.`);
  } else {
    tips.push(goalTips[goal] || goalTips['General Health']);
  }

  tips.push(`Eat about ${macros.protein} g of protein a day (${macros.proteinPerKg} g per kg of bodyweight), spread across your meals, and keep to roughly ${macros.calories} kcal.`);
  const litres = Math.round(weight * 0.035 * 10) / 10;
  tips.push(`Drink about ${litres} litres of water a day (roughly ${Math.round(litres * 4)} glasses) and add 500 ml on training days.`);
  if (days === 7) {
    tips.push('You train every day, so keep one session light (the mobility day) and listen to your body. Sleep 7-9 hours and take a full rest day whenever you feel run down.');
  } else if (days === 1) {
    tips.push('With one session a week, make it count: train the whole body and add two or three easy walks so you stay active between sessions.');
  } else {
    tips.push(`You train ${days} days a week and rest ${7 - days}. Treat rest days seriously, sleep 7-9 hours and keep moving with an easy walk.`);
  }
  tips.push(levelTips[level] || levelTips.Beginner);
  if (target && !macros.conflict) tips.push(goalTips[goal] || goalTips['General Health']);

  if (equipment === 'Home Only') {
    tips.push('Training at home: make exercises harder with slower lowering phases (3 seconds), pauses at the bottom, single-leg versions or a loaded backpack.');
  } else if (equipment === 'Full Gym') {
    tips.push('Make the most of the gym: do your heaviest lift first while you are fresh and note your weights after every session.');
  }
  tips.push(`Your ${duration} sessions are built around ${duration === '30 min' ? 'fewer, focused exercises' : 'a full warm-up, main lifts and accessory work'}. Keep rests close to the times shown so a session fits in the time you have.`);
  tips.push(dietTips[diet] || dietTips.Standard);
  if (allergies.length) tips.push(`Your meal plan avoids: ${allergies.join(', ')}. Always check food labels too.`);
  if (macros.manual) tips.push(`This plan uses the calorie target you entered (${macros.calories} kcal).`);
  if (macros.floored) tips.push(`Calories are kept at a safe minimum of ${macros.floor} kcal a day. Please do not go lower without medical advice.`);
  tips.push('Portion sizes in the meal plan are scaled to each meal calories. Adjust them to your hunger and re-check your progress every two weeks.');
  tips.push('This plan is general guidance, not medical advice. Check with a doctor before starting if you have a health condition or injury.');
  return tips;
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
  const timeline = form.timeline || '8 weeks';
  const allergies = Array.isArray(form.allergies) ? form.allergies : [];
  const days = clamp(Math.round(num(form.daysPerWeek, level === 'Beginner' ? 3 : 4)), 1, 7);
  const age = num(form.age, 28);
  const height = num(form.height, 170);
  const weight = num(form.weight, 70);
  const target = num(form.targetWeight, 0);
  const gender = form.gender || 'Other';

  const macros = computeMacros({
    age,
    gender,
    height,
    weight,
    goal,
    diet,
    days,
    calorieTarget: Number(form.calorieTarget),
    targetWeight: target,
    weeks: parseWeeks(timeline),
  });

  const trainingDays = TRAINING_DAYS[days];
  const split = splitFor(goal, days);
  const count = SESSION_SIZE[duration] || 5;
  const seen = {};
  const weeklyWorkout = DAY_NAMES.map((day, i) => {
    const slot = trainingDays.indexOf(i);
    if (slot === -1) {
      return { day, focus: i === 6 ? 'Complete Rest' : 'Rest & Recovery', isRest: true, exercises: [] };
    }
    const key = split[slot];
    const variant = seen[key] || 0;
    seen[key] = variant + 1;
    const { focus, exercises } = buildSession(key, { goal, level, equipment, count, variant });
    return {
      day,
      focus,
      isRest: false,
      exercises,
      warmup: WARMUPS[sessionKind(key)],
      cooldown: '5 minutes of easy walking and stretching for the muscles you trained.',
    };
  });

  const targetText = target && !macros.conflict ? ` from ${weight} kg towards ${target} kg` : '';
  const allergyText = allergies.length ? `, avoiding ${allergies.join(', ').toLowerCase()}` : '';
  const summary =
    `${name}, here is your ${timeline} ${goal.toLowerCase()} plan, built for a ${Math.round(age)}-year-old ` +
    `${gender === 'Other' ? 'athlete' : gender.toLowerCase()} (${Math.round(height)} cm, ${weight} kg${targetText}). ` +
    `You train ${days} days a week for ${duration} at ${level.toLowerCase()} level (${equipment.toLowerCase()} equipment). ` +
    `Your daily target is about ${macros.calories} kcal with ${macros.protein} g of protein on a ${diet.toLowerCase()} diet${allergyText}.`;

  return {
    summary,
    profile: { name, age: Math.round(age), gender, height: Math.round(height), weight, targetWeight: target || null, goal, timeline, level, days, duration, equipment, diet, allergies },
    weeklyWorkout,
    mealPlan: buildMeals(diet, allergies, macros),
    macros: { protein: macros.protein, carbs: macros.carbs, fats: macros.fats, calories: macros.calories },
    insights: { bmr: macros.bmr, tdee: macros.tdee, weeklyChange: macros.weeklyChange, proteinPerKg: macros.proteinPerKg },
    tips: buildTips({ macros, days, level, equipment, duration, diet, allergies, goal, weight, target, timeline }),
    source: 'local',
  };
};
