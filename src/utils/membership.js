import { addMonths, receiptNumber } from './payments';
import { getPlan } from '../constants/plans';

// Membership records live in localStorage, keyed by user id (demo checkout: there is no payments backend).
// Full card numbers and security codes are never stored, only the brand and the last four digits.

const key = (kind, id) => `forgex_${kind}_${id}`;

// In-memory copy used only when localStorage is unavailable (for example some private-browsing modes).
const memory = new Map();

const read = (storageKey, fallback) => {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return memory.has(storageKey) ? memory.get(storageKey) : fallback;
  }
};

const write = (storageKey, value) => {
  memory.set(storageKey, value);
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Storage unavailable: the in-memory copy keeps the checkout working for this session.
  }
};

export const loadMembership = (userId) => read(key('membership', userId), null);
export const loadPayments = (userId) => read(key('payments', userId), []);

export const saveMembershipData = (userId, { membership, payments }) => {
  write(key('membership', userId), membership);
  write(key('payments', userId), payments);
};

// When email confirmation delays sign-in, the paid membership waits under the email address.
const pendingKey = (email) => key('pending', String(email || '').trim().toLowerCase());
export const savePendingMembership = (email, data) => write(pendingKey(email), data);

export const claimPendingMembership = (userId, email) => {
  if (!email) return false;
  const pending = read(pendingKey(email), null);
  if (!pending?.membership) return false;
  if (!loadMembership(userId)) saveMembershipData(userId, pending);
  try {
    localStorage.removeItem(pendingKey(email));
  } catch {
    // ignore
  }
  return true;
};

// Builds the membership and the first payment record from a completed checkout.
export const buildCheckoutRecords = ({ plan, method, card, promo, amount, now = new Date(), random }) => {
  const isPaid = method === 'card';
  const methodInfo =
    method === 'card' ? { type: 'card', brand: card.brand, last4: card.last4 } : { type: method };

  const membership = {
    planId: plan.id,
    planName: plan.name,
    price: plan.price,
    status: isPaid ? 'active' : 'pending',
    method: methodInfo,
    promo: promo?.valid ? { code: promo.code, label: promo.message } : null,
    startedAt: now.toISOString(),
    nextBillingAt: addMonths(now, 1).toISOString(),
  };

  const payment = {
    id: receiptNumber(now, random),
    date: now.toISOString(),
    description: `${plan.name} membership (first month)`,
    amount,
    method: methodInfo,
    status: isPaid ? 'paid' : 'pending',
  };

  return { membership, payments: [payment] };
};

export const planFromRecord = (membership) => getPlan(membership?.planId);

export const describeMethod = (method) => {
  if (!method) return 'Not set';
  if (method.type === 'card') {
    const label = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex' }[method.brand] || 'Card';
    return `${label} \u2022\u2022\u2022\u2022 ${method.last4}`;
  }
  return method.type === 'bank' ? 'Bank transfer' : 'Pay at the gym';
};

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export const STATUS_LABELS = {
  active: { label: 'Active', tone: 'border-green-500/30 bg-green-500/15 text-green-500' },
  pending: { label: 'Awaiting payment', tone: 'border-primary/30 bg-primary/15 text-primary' },
  cancelled: { label: 'Cancelled', tone: 'border-red-500/30 bg-red-500/10 text-red-400' },
  paid: { label: 'Paid', tone: 'border-green-500/30 bg-green-500/15 text-green-500' },
};
