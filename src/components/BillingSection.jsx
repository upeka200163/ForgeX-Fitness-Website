import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { CreditCard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMembership } from '../hooks/useMembership';
import MembershipDialog from './MembershipDialog';
import { PLANS } from '../constants/plans';
import { describeMethod, formatDate, STATUS_LABELS } from '../utils/membership';
import { formatMoney } from '../utils/payments';

const Badge = ({ status }) => {
  const { label, tone } = STATUS_LABELS[status] || STATUS_LABELS.pending;
  return <span className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${tone}`}>{label}</span>;
};

const Detail = ({ label, children }) => (
  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">{label}</div>
    <div className="mt-1.5 text-sm font-semibold text-white">{children}</div>
  </div>
);

// Membership, payment method and billing history (Settings page).
const BillingSection = () => {
  const { user } = useAuth();
  const { membership, payments, startMembership, cancel, resume, changePlan } = useMembership();
  const location = useLocation();
  const ref = useRef(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  useEffect(() => {
    if (location.hash === '#billing') ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.hash]);

  const planToShow = selectedPlan || membership?.planId;
  const planChanged = membership && planToShow !== membership.planId;
  const cancelled = membership?.status === 'cancelled';

  return (
    <>
      <motion.div
        ref={ref}
        id="billing"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="scroll-mt-32 rounded-[2rem] border border-white/10 bg-white/5 p-8 backdrop-blur-xl"
      >
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-500/10 text-green-500">
              <CreditCard className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="font-heading text-xl uppercase tracking-widest sm:text-2xl">Membership &amp; Billing</h2>
          </div>
          {membership && <Badge status={membership.status} />}
        </div>

        {!membership ? (
          <div className="rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center">
            <p className="text-sm text-white/50">You do not have a membership yet. Pick a plan to unlock 24/7 access, classes and coaching.</p>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="mt-6 rounded-2xl bg-primary px-10 py-4 text-xs font-bold uppercase tracking-widest text-black transition-all hover:bg-white"
            >
              Choose a plan
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Detail label="Plan">{membership.planName} ({formatMoney(membership.price)}/month)</Detail>
              <Detail label={cancelled ? 'Access until' : membership.status === 'pending' ? 'Payment due' : 'Next billing date'}>
                {formatDate(membership.nextBillingAt)}
              </Detail>
              <Detail label="Payment method">{describeMethod(membership.method)}</Detail>
            </div>

            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label htmlFor="change-plan" className="mb-2 ml-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
                  Change plan
                </label>
                <select
                  id="change-plan"
                  value={planToShow}
                  onChange={(e) => setSelectedPlan(e.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm outline-none focus:border-primary/50"
                >
                  {PLANS.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} - {formatMoney(p.price)}/month</option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={!planChanged}
                onClick={() => {
                  changePlan(selectedPlan);
                  setSelectedPlan(null);
                }}
                className="rounded-2xl border border-white/15 px-8 py-3.5 text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                Update plan
              </button>
              {cancelled ? (
                <button
                  type="button"
                  onClick={resume}
                  className="rounded-2xl bg-primary px-8 py-3.5 text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-white"
                >
                  Resume membership
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmCancel(true)}
                  className="rounded-2xl border border-white/10 px-8 py-3.5 text-[11px] font-bold uppercase tracking-widest text-white/60 transition-colors hover:border-red-500/50 hover:text-red-500"
                >
                  Cancel membership
                </button>
              )}
            </div>

            <AnimatePresence>
              {confirmCancel && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  role="alertdialog"
                  aria-label="Confirm cancellation"
                  className="mt-5 overflow-hidden rounded-2xl border border-red-500/30 bg-red-500/10"
                >
                  <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-white/70">
                      Cancel your {membership.planName} membership? You keep access until {formatDate(membership.nextBillingAt)}.
                    </p>
                    <div className="flex shrink-0 gap-3">
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(false)}
                        className="rounded-xl border border-white/15 px-5 py-2.5 text-[11px] font-bold uppercase tracking-widest text-white"
                      >
                        Keep it
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          cancel();
                          setConfirmCancel(false);
                        }}
                        className="rounded-xl bg-red-500 px-5 py-2.5 text-[11px] font-bold uppercase tracking-widest text-white"
                      >
                        Yes, cancel
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <h3 className="mb-3 mt-10 text-[10px] font-bold uppercase tracking-[0.25em] text-white/40">Billing history</h3>
            {payments.length === 0 ? (
              <p className="text-sm text-white/40">No payments yet.</p>
            ) : (
              <ul className="divide-y divide-white/10 rounded-2xl border border-white/10">
                {payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">{p.description}</div>
                      <div className="text-xs text-white/40">{formatDate(p.date)} · {describeMethod(p.method)} · {p.id}</div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-heading text-xl">{formatMoney(p.amount)}</span>
                      <Badge status={p.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </motion.div>

      <AnimatePresence>
        {dialogOpen && (
          <MembershipDialog
            memberName={user?.name || ''}
            onClose={() => setDialogOpen(false)}
            onActivate={startMembership}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default BillingSection;
