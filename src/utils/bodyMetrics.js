// Body metric calculations (BMI, healthy weight range, BMR and daily calories).

export const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Sedentary (desk job, little exercise)', factor: 1.2 },
  { id: 'light', label: 'Light (1-3 workouts a week)', factor: 1.375 },
  { id: 'moderate', label: 'Moderate (3-5 workouts a week)', factor: 1.55 },
  { id: 'active', label: 'Very active (6-7 workouts a week)', factor: 1.725 },
];

export const bmiCategory = (bmi) => {
  if (bmi < 18.5) return { label: 'Underweight', tone: 'text-blue-400' };
  if (bmi < 25) return { label: 'Healthy weight', tone: 'text-green-500' };
  if (bmi < 30) return { label: 'Overweight', tone: 'text-amber-400' };
  return { label: 'Obese range', tone: 'text-red-500' };
};

// Returns null when the inputs are not usable yet.
export const calculateBodyMetrics = ({ heightCm, weightKg, age, gender, activity = 'moderate' }) => {
  const height = Number(heightCm);
  const weight = Number(weightKg);
  const years = Number(age);
  if (!(height >= 100 && height <= 250) || !(weight >= 25 && weight <= 300) || !(years >= 12 && years <= 100)) {
    return null;
  }

  const meters = height / 100;
  const bmi = weight / (meters * meters);
  const bmr = 10 * weight + 6.25 * height - 5 * years + (gender === 'female' ? -161 : 5);
  const factor = (ACTIVITY_LEVELS.find((a) => a.id === activity) || ACTIVITY_LEVELS[2]).factor;
  const tdee = bmr * factor;

  return {
    bmi: Math.round(bmi * 10) / 10,
    category: bmiCategory(bmi),
    healthyMin: Math.round(18.5 * meters * meters * 10) / 10,
    healthyMax: Math.round(24.9 * meters * meters * 10) / 10,
    bmr: Math.round(bmr),
    maintain: Math.round(tdee / 10) * 10,
    lose: Math.max(1200, Math.round((tdee - 500) / 10) * 10),
    gain: Math.round((tdee + 300) / 10) * 10,
  };
};
