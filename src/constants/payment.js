import { Building2, CreditCard, Store } from 'lucide-react';

// This checkout is a demo: no payment gateway is connected and nothing is charged.
// To accept real payments, connect a provider (for example Stripe or PayHere) and replace
// the simulated processing in src/components/PaymentStep.jsx.
export const DEMO_CHECKOUT = true;

export const PAYMENT_METHODS = [
  { id: 'card', label: 'Credit / Debit Card', description: 'Visa, Mastercard or American Express', icon: CreditCard },
  { id: 'bank', label: 'Bank Transfer', description: 'Activated once we confirm your transfer', icon: Building2 },
  { id: 'gym', label: 'Pay at the Gym', description: 'Reserve now, pay at reception', icon: Store },
];

// TODO: replace with the gym's real bank account details before going live.
export const BANK_DETAILS = {
  bank: 'Your Bank Name',
  accountName: 'ForgeX Fitness (Pvt) Ltd',
  accountNumber: '0000 0000 0000',
  branch: 'Kadawatha',
};

// Demo promo codes: percentage off the first month.
export const PROMO_CODES = {
  FORGEX10: { percent: 10, label: '10% off your first month' },
  WELCOME20: { percent: 20, label: '20% off your first month' },
};

// Hours a "pay at the gym" reservation is held for.
export const GYM_HOLD_HOURS = 48;
