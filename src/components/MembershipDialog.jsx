import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import PlanPicker from './PlanPicker';
import PaymentStep from './PaymentStep';
import CheckoutSuccess from './CheckoutSuccess';
import { DEFAULT_PLAN_ID, getPlan } from '../constants/plans';
import { buildCheckoutRecords } from '../utils/membership';

// Plan -> payment -> receipt, shown in a dialog for members who are already signed in.
const MembershipDialog = ({ onClose, onActivate, memberName, initialPlanId = DEFAULT_PLAN_ID, title = 'Choose your plan' }) => {
  const [step, setStep] = useState('plan');
  const [planId, setPlanId] = useState(initialPlanId);
  const [result, setResult] = useState(null);
  const plan = getPlan(planId);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const complete = async ({ method, card, promo, amount }) => {
    const records = buildCheckoutRecords({ plan, method, card, promo, amount });
    onActivate(records);
    setResult({ membership: records.membership, payment: records.payments[0] });
    setStep('success');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[110] flex items-start justify-center overflow-y-auto bg-black/80 px-4 py-8 backdrop-blur-md sm:py-14"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-[2rem] border border-white/10 bg-[#0e0e0e] p-5 shadow-2xl sm:p-9"
      >
        <div className="mb-7 flex items-center justify-between gap-4">
          <h2 className="font-heading text-3xl uppercase tracking-tight">
            {step === 'plan' ? title : step === 'payment' ? 'Payment' : 'All set'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full border border-white/10 bg-white/5 p-2.5 text-white/60 transition-colors hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {step === 'plan' && (
          <>
            <PlanPicker selectedId={planId} onSelect={setPlanId} />
            <button
              type="button"
              onClick={() => setStep('payment')}
              className="mt-7 w-full rounded-2xl bg-primary py-4 text-xs font-bold uppercase tracking-widest text-black transition-all hover:bg-white sm:w-auto sm:px-12"
            >
              Continue to payment
            </button>
          </>
        )}
        {step === 'payment' && (
          <PaymentStep plan={plan} memberName={memberName} onBack={() => setStep('plan')} onComplete={complete} />
        )}
        {step === 'success' && (
          <CheckoutSuccess membership={result.membership} payment={result.payment} onContinue={onClose} continueLabel="Done" />
        )}
      </motion.div>
    </motion.div>
  );
};

export default MembershipDialog;
