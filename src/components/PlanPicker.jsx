import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { PLANS } from '../constants/plans';

// Selectable membership plan cards.
const PlanPicker = ({ selectedId, onSelect, currentPlanId }) => (
  <div role="radiogroup" aria-label="Membership plan" className="grid gap-4 md:grid-cols-3">
    {PLANS.map((plan) => {
      const active = selectedId === plan.id;
      return (
        <button
          key={plan.id}
          type="button"
          role="radio"
          aria-checked={active}
          onClick={() => onSelect(plan.id)}
          className={`relative flex flex-col rounded-3xl border p-6 text-left transition-all ${
            active
              ? 'border-primary bg-primary text-black shadow-[0_15px_40px_rgba(211,165,35,0.25)]'
              : 'border-white/10 bg-white/5 text-white hover:border-white/30'
          }`}
        >
          {plan.popular && (
            <span className={`absolute -top-3 right-5 rounded-full px-3 py-1 text-[9px] font-bold uppercase tracking-widest ${active ? 'bg-black text-primary' : 'bg-primary text-black'}`}>
              Most popular
            </span>
          )}
          <div className={`text-[10px] font-bold uppercase tracking-[0.25em] ${active ? 'text-black/60' : 'text-white/40'}`}>
            {plan.name}
            {currentPlanId === plan.id && ' (current)'}
          </div>
          <div className="mt-2 font-heading text-5xl leading-none">
            ${plan.price}
            <span className={`ml-1 text-sm ${active ? 'text-black/60' : 'text-white/40'}`}>/mo</span>
          </div>
          <ul className="mt-5 space-y-2.5">
            {plan.features.map((feature) => (
              <li key={feature} className={`flex items-start gap-2 text-xs ${active ? 'text-black/80' : 'text-white/70'}`}>
                <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${active ? 'text-black' : 'text-primary'}`} aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>
        </button>
      );
    })}
  </div>
);

export default PlanPicker;
