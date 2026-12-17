import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock } from 'lucide-react';
import { describeMethod, formatDate } from '../utils/membership';
import { formatMoney } from '../utils/payments';
import { BANK_DETAILS, GYM_HOLD_HOURS } from '../constants/payment';

const Row = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4 border-b border-white/10 py-3 last:border-0">
    <dt className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">{label}</dt>
    <dd className="text-right text-sm font-semibold text-white">{value}</dd>
  </div>
);

// Confirmation and receipt shown after a successful checkout.
const CheckoutSuccess = ({ membership, payment, onContinue, continueLabel = 'Go to dashboard', footnote }) => {
  const pending = membership.status === 'pending';
  const Icon = pending ? Clock : CheckCircle2;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      role="status"
      className="mx-auto max-w-xl rounded-[2rem] border border-white/10 bg-white/5 p-7 text-center sm:p-10"
    >
      <div className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${pending ? 'bg-primary/15 text-primary' : 'bg-green-500/15 text-green-500'}`}>
        <Icon className="h-8 w-8" aria-hidden="true" />
      </div>
      <h2 className="font-heading text-4xl uppercase tracking-tight">
        {pending ? 'Membership reserved' : 'Welcome to the forge'}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/50">
        {pending
          ? membership.method.type === 'bank'
            ? 'We will activate your membership as soon as your bank transfer is confirmed.'
            : `Pay at the front desk within ${GYM_HOLD_HOURS} hours to activate your membership.`
          : 'Your payment was received and your membership is active. See you in the gym!'}
      </p>

      <dl className="mt-7 rounded-2xl border border-white/10 bg-black/30 px-5 text-left">
        <Row label="Receipt" value={payment.id} />
        <Row label="Plan" value={`${membership.planName} (${formatMoney(membership.price)}/month)`} />
        <Row label={pending ? 'Amount due' : 'Amount paid'} value={formatMoney(payment.amount)} />
        <Row label="Payment method" value={describeMethod(membership.method)} />
        {membership.promo && <Row label="Promo" value={`${membership.promo.code} applied`} />}
        <Row label="Next billing date" value={formatDate(membership.nextBillingAt)} />
        {pending && membership.method.type === 'bank' && (
          <Row label="Reference account" value={BANK_DETAILS.accountNumber} />
        )}
      </dl>

      {footnote && <p className="mt-5 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs leading-relaxed text-white/70">{footnote}</p>}

      <button
        type="button"
        onClick={onContinue}
        className="mt-8 w-full rounded-2xl bg-primary py-4 text-xs font-bold uppercase tracking-widest text-black transition-all hover:bg-white"
      >
        {continueLabel}
      </button>
    </motion.div>
  );
};

export default CheckoutSuccess;
