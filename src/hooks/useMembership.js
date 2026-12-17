import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '../context/AuthContext';
import { addMonths } from '../utils/payments';
import { getPlan } from '../constants/plans';
import {
  claimPendingMembership,
  loadMembership,
  loadPayments,
  saveMembershipData,
} from '../utils/membership';

const CHANGE_EVENT = 'forgex-membership-change';
const EMPTY = JSON.stringify({ membership: null, payments: [] });

const subscribe = (callback) => {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
};

const snapshotFor = (userId) =>
  userId ? JSON.stringify({ membership: loadMembership(userId), payments: loadPayments(userId) }) : EMPTY;

// Reads and updates the signed-in member's membership and billing history.
export const useMembership = () => {
  const { user } = useAuth();
  const userId = user?.id;
  const email = user?.email;

  const snapshot = useSyncExternalStore(subscribe, () => snapshotFor(userId), () => EMPTY);
  const data = useMemo(() => JSON.parse(snapshot), [snapshot]);

  // A membership paid for before email confirmation is attached on the first sign-in.
  useEffect(() => {
    if (userId && claimPendingMembership(userId, email)) window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [userId, email]);

  const commit = (next) => {
    saveMembershipData(userId, next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  // Stores the records produced by a completed checkout.
  const startMembership = (records) => commit(records);

  const cancel = () => {
    if (!data.membership) return;
    commit({
      ...data,
      membership: { ...data.membership, status: 'cancelled', cancelledAt: new Date().toISOString() },
    });
  };

  const resume = () => {
    if (!data.membership) return;
    const rest = { ...data.membership };
    delete rest.cancelledAt;
    const stillCovered = new Date(rest.nextBillingAt) > new Date();
    commit({
      ...data,
      membership: {
        ...rest,
        status: rest.method?.type === 'card' ? 'active' : 'pending',
        nextBillingAt: stillCovered ? rest.nextBillingAt : addMonths(new Date(), 1).toISOString(),
      },
    });
  };

  // The new plan is shown straight away and billed from the next billing date.
  const changePlan = (planId) => {
    const plan = getPlan(planId);
    if (!plan || !data.membership) return;
    commit({
      ...data,
      membership: { ...data.membership, planId: plan.id, planName: plan.name, price: plan.price },
    });
  };

  return { membership: data.membership, payments: data.payments, startMembership, cancel, resume, changePlan };
};
