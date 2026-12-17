// Single source of truth for membership plans (landing page, checkout and billing all use this).
export const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 29,
    popular: false,
    features: ['Personalized Workout Plans', 'Full Gym Access (Peak)', 'Water & Towel Service', 'Locker Room Access'],
  },
  {
    id: 'elite',
    name: 'Elite',
    price: 49,
    popular: true,
    features: [
      '24/7 Premium Access',
      'Unlimited Group Classes',
      'Monthly 1-on-1 Training',
      'Cryotherapy & Recovery',
      'Nutrition Consultation',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 89,
    popular: false,
    features: [
      'Everything in Elite',
      'Private VIP Lounge',
      'Weekly PT Sessions',
      'Free Guest Pass Always',
      'Custom Performance Kit',
    ],
  },
];

export const DEFAULT_PLAN_ID = 'elite';
export const getPlan = (id) => PLANS.find((p) => p.id === id) || null;
