import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Check, Copy, Lock, Loader2, MapPin, Clock, Tag, ShieldCheck } from 'lucide-react';
import AuthAlert from './AuthAlert';
import { describeAuthError } from '../utils/authErrors';
import { CONTACT } from '../constants/contact';
import { BANK_DETAILS, DEMO_CHECKOUT, GYM_HOLD_HOURS, PAYMENT_METHODS, PROMO_CODES } from '../constants/payment';
import {
  BRAND_LABELS,
  applyPromo,
  detectCardBrand,
  formatCardNumber,
  formatExpiry,
  formatMoney,
  isDeclinedTestCard,
  validateCard,
} from '../utils/payments';

const inputClass =
  'w-full bg-white/5 border rounded-2xl py-3.5 px-4 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-sm';
const labelClass = 'block text-[10px] font-bold tracking-[0.2em] uppercase text-white/40 mb-2 ml-1';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const Field = ({ id, label, error, children }) => (
  <div>
    <label htmlFor={id} className={labelClass}>{label}</label>
    {children}
    {error && (
      <p id={`${id}-error`} role="alert" className="mt-1.5 ml-1 text-xs font-medium text-red-400">{error}</p>
    )}
  </div>
);

// Live preview of the card being typed. Uses fixed colours so it looks the same in both themes.
const CardPreview = ({ name, number, expiry, brand }) => (
  <div
    aria-hidden="true"
    className="relative mx-auto aspect-[1.586/1] w-full max-w-sm overflow-hidden rounded-2xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
    style={{ background: 'linear-gradient(135deg,#1b1b1b 0%,#2d2615 55%,#8a6a12 130%)', color: '#ffffff' }}
  >
    <div className="flex items-start justify-between">
      <div className="h-8 w-11 rounded-md" style={{ background: 'linear-gradient(135deg,#f3d27a,#b8891a)' }} />
      <span className="text-sm font-bold tracking-widest" style={{ color: '#f3d27a' }}>
        {brand === 'unknown' ? 'FORGEX' : BRAND_LABELS[brand].toUpperCase()}
      </span>
    </div>
    <div className="absolute inset-x-6 bottom-6">
      <div className="mb-4 font-mono text-lg tracking-[0.18em] sm:text-xl">
        {number || '\u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022'}
      </div>
      <div className="flex items-end justify-between text-xs">
        <div className="min-w-0">
          <div className="text-[9px] uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.5)' }}>Card holder</div>
          <div className="truncate font-semibold uppercase tracking-wider">{name || 'Your name'}</div>
        </div>
        <div className="shrink-0 pl-4">
          <div className="text-[9px] uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.5)' }}>Expires</div>
          <div className="font-semibold tracking-wider">{expiry || 'MM/YY'}</div>
        </div>
      </div>
    </div>
  </div>
);

const CopyRow = ({ label, value }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable (for example plain http): the value is still visible to copy by hand.
    }
  };
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 py-3 last:border-0">
      <div className="min-w-0">
        <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">{label}</div>
        <div className="truncate text-sm font-semibold text-white">{value}</div>
      </div>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${label}`}
        className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white/60 transition-colors hover:border-primary hover:text-primary"
      >
        {copied ? <><Check className="h-3 w-3" /> Copied</> : <><Copy className="h-3 w-3" /> Copy</>}
      </button>
    </div>
  );
};

// Payment method selection and details. `onComplete` receives { method, card, promo, amount }.
const PaymentStep = ({ plan, memberName = '', onBack, onComplete, onNoticeAction, backLabel = 'Back to plans' }) => {
  const [method, setMethod] = useState('card');
  const [card, setCard] = useState({ name: memberName, number: '', expiry: '', cvc: '' });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState(null);
  const [promoMessage, setPromoMessage] = useState({ ok: false, text: '' });
  const [processing, setProcessing] = useState(false);
  const [notice, setNotice] = useState(null);

  const brand = detectCardBrand(card.number);
  const subtotal = plan.price;
  const discount = promo?.discount || 0;
  const total = Math.max(0, subtotal - discount);
  const reference = `FX-${(memberName || 'MEMBER').replace(/\W/g, '').toUpperCase().slice(0, 8) || 'MEMBER'}`;
  const isCard = method === 'card';

  const update = (field, value) => {
    const next = { ...card, [field]: value };
    setCard(next);
    if (touched[field]) setErrors(validateCard(next));
  };

  const blur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateCard(card));
  };

  const applyPromoCode = () => {
    const result = applyPromo(promoInput, subtotal, PROMO_CODES);
    if (!promoInput.trim()) {
      setPromo(null);
      setPromoMessage({ ok: false, text: 'Enter a promo code first.' });
      return;
    }
    setPromo(result.valid ? result : null);
    setPromoMessage({ ok: result.valid, text: result.message });
  };

  const submit = async (e) => {
    e.preventDefault();
    setNotice(null);

    if (isCard) {
      const found = validateCard(card);
      setErrors(found);
      setTouched({ name: true, number: true, expiry: true, cvc: true });
      if (Object.keys(found).length) return;
    }

    setProcessing(true);
    try {
      if (isCard) {
        await wait(1400); // simulated payment processing
        if (isDeclinedTestCard(card.number)) {
          setNotice({
            kind: 'error',
            title: 'Payment declined',
            message: 'Your card was declined. Please try a different card or another payment method.',
          });
          return;
        }
      } else {
        await wait(500);
      }
      await onComplete({
        method,
        card: isCard ? { brand, last4: card.number.replace(/\D/g, '').slice(-4) } : null,
        promo,
        amount: total,
      });
    } catch (err) {
      setNotice(describeAuthError(err));
    } finally {
      setProcessing(false);
    }
  };

  const submitLabel = isCard ? `Pay ${formatMoney(total)} & Join` : 'Reserve my membership';

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-5" aria-label="Payment">
      <div className="space-y-6 lg:col-span-3">
        {/* Method selector */}
        <div role="radiogroup" aria-label="Payment method" className="grid gap-3 sm:grid-cols-3">
          {PAYMENT_METHODS.map((m) => {
            const active = method === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setMethod(m.id);
                  setNotice(null);
                }}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  active ? 'border-primary bg-primary/10' : 'border-white/10 bg-white/5 hover:border-white/30'
                }`}
              >
                <m.icon className={`mb-3 h-5 w-5 ${active ? 'text-primary' : 'text-white/50'}`} aria-hidden="true" />
                <div className="text-xs font-bold leading-tight text-white">{m.label}</div>
                <div className="mt-1 text-[11px] leading-snug text-white/40">{m.description}</div>
              </button>
            );
          })}
        </div>

        {/* Card */}
        {isCard && (
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5 sm:p-7">
            <CardPreview name={card.name} number={card.number} expiry={card.expiry} brand={brand} />

            <div className="mt-6 space-y-4">
              <Field id="card-name" label="Name on card" error={touched.name && errors.name}>
                <input
                  id="card-name"
                  type="text"
                  autoComplete="cc-name"
                  placeholder="As shown on your card"
                  value={card.name}
                  onChange={(e) => update('name', e.target.value)}
                  onBlur={() => blur('name')}
                  aria-invalid={Boolean(touched.name && errors.name)}
                  className={`${inputClass} ${touched.name && errors.name ? 'border-red-500/60' : 'border-white/10'}`}
                />
              </Field>

              <Field id="card-number" label="Card number" error={touched.number && errors.number}>
                <div className="relative">
                  <input
                    id="card-number"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    placeholder="1234 5678 9012 3456"
                    value={card.number}
                    onChange={(e) => update('number', formatCardNumber(e.target.value))}
                    onBlur={() => blur('number')}
                    aria-invalid={Boolean(touched.number && errors.number)}
                    className={`${inputClass} pr-24 font-mono tracking-wider ${touched.number && errors.number ? 'border-red-500/60' : 'border-white/10'}`}
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase tracking-widest text-primary">
                    {brand !== 'unknown' && BRAND_LABELS[brand]}
                  </span>
                </div>
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field id="card-expiry" label="Expiry (MM/YY)" error={touched.expiry && errors.expiry}>
                  <input
                    id="card-expiry"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="MM/YY"
                    value={card.expiry}
                    onChange={(e) => update('expiry', formatExpiry(e.target.value))}
                    onBlur={() => blur('expiry')}
                    aria-invalid={Boolean(touched.expiry && errors.expiry)}
                    className={`${inputClass} font-mono ${touched.expiry && errors.expiry ? 'border-red-500/60' : 'border-white/10'}`}
                  />
                </Field>
                <Field id="card-cvc" label={brand === 'amex' ? 'Security code (4 digits)' : 'Security code (CVC)'} error={touched.cvc && errors.cvc}>
                  <input
                    id="card-cvc"
                    type="password"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder={brand === 'amex' ? '1234' : '123'}
                    maxLength={brand === 'amex' ? 4 : 3}
                    value={card.cvc}
                    onChange={(e) => update('cvc', e.target.value.replace(/\D/g, ''))}
                    onBlur={() => blur('cvc')}
                    aria-invalid={Boolean(touched.cvc && errors.cvc)}
                    className={`${inputClass} font-mono ${touched.cvc && errors.cvc ? 'border-red-500/60' : 'border-white/10'}`}
                  />
                </Field>
              </div>
            </div>

            {DEMO_CHECKOUT && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-white/15 px-4 py-3 text-xs text-white/50">
                <span>Demo tip: use card 4242 4242 4242 4242 with any future date. 4000 0000 0000 0002 is declined.</span>
                <button
                  type="button"
                  onClick={() => {
                    setCard({ name: card.name || 'Demo Member', number: '4242 4242 4242 4242', expiry: '12/30', cvc: '123' });
                    setErrors({});
                    setTouched({});
                  }}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white/70 transition-colors hover:border-primary hover:text-primary"
                >
                  Fill demo card
                </button>
              </div>
            )}
          </div>
        )}

        {/* Bank transfer */}
        {method === 'bank' && (
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5 sm:p-7">
            <h3 className="mb-1 text-sm font-bold text-white">Pay by bank transfer</h3>
            <p className="mb-4 text-xs leading-relaxed text-white/50">
              Transfer {formatMoney(total)} using the details below and include the reference. Your membership is
              activated as soon as we confirm the payment, usually within one business day.
            </p>
            <div>
              <CopyRow label="Bank" value={BANK_DETAILS.bank} />
              <CopyRow label="Account name" value={BANK_DETAILS.accountName} />
              <CopyRow label="Account number" value={BANK_DETAILS.accountNumber} />
              <CopyRow label="Branch" value={BANK_DETAILS.branch} />
              <CopyRow label="Payment reference" value={reference} />
            </div>
            <p className="mt-4 text-xs text-white/40">
              Email your transfer slip to <span className="font-semibold text-primary">{CONTACT.email}</span>.
            </p>
          </div>
        )}

        {/* Pay at the gym */}
        {method === 'gym' && (
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5 sm:p-7">
            <h3 className="mb-1 text-sm font-bold text-white">Reserve now, pay at reception</h3>
            <p className="mb-5 text-xs leading-relaxed text-white/50">
              We hold your membership for {GYM_HOLD_HOURS} hours. Pay {formatMoney(total)} in cash or by card at the
              front desk to activate it.
            </p>
            <ul className="space-y-3 text-sm text-white/70">
              <li className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{CONTACT.address}</li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{CONTACT.hours.split('|').map((part) => <span key={part} className="block">{part.trim()}</span>)}</span>
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* Order summary */}
      <aside className="lg:col-span-2" aria-label="Order summary">
        <div className="space-y-5 rounded-3xl border border-white/10 bg-white/5 p-5 sm:p-7 lg:sticky lg:top-28">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/40">Order summary</h3>

          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="font-heading text-2xl uppercase leading-none">{plan.name} plan</div>
              <div className="mt-1 text-xs text-white/40">Billed monthly, cancel anytime</div>
            </div>
            <div className="font-heading text-2xl">{formatMoney(plan.price)}</div>
          </div>

          <div>
            <label htmlFor="promo" className={labelClass}>Promo code</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" aria-hidden="true" />
                <input
                  id="promo"
                  type="text"
                  autoComplete="off"
                  placeholder="FORGEX10"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      applyPromoCode();
                    }
                  }}
                  className={`${inputClass} border-white/10 pl-10 uppercase`}
                />
              </div>
              <button
                type="button"
                onClick={applyPromoCode}
                className="rounded-2xl border border-white/15 px-5 text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:border-primary hover:text-primary"
              >
                Apply
              </button>
            </div>
            {promoMessage.text && (
              <p role="status" className={`mt-2 ml-1 text-xs font-medium ${promoMessage.ok ? 'text-green-500' : 'text-red-400'}`}>
                {promoMessage.text}
              </p>
            )}
          </div>

          <dl className="space-y-3 border-t border-white/10 pt-5 text-sm">
            <div className="flex justify-between text-white/60"><dt>Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
            {discount > 0 && (
              <div className="flex justify-between text-green-500"><dt>Promo ({promo.code})</dt><dd>-{formatMoney(discount)}</dd></div>
            )}
            <div className="flex items-end justify-between border-t border-white/10 pt-4">
              <dt className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                {isCard ? 'Total due today' : 'Total to pay'}
              </dt>
              <dd className="font-heading text-4xl leading-none text-white">{formatMoney(total)}</dd>
            </div>
          </dl>

          <AnimatePresence>
            {notice && <AuthAlert notice={notice} onDismiss={() => setNotice(null)} onAction={onNoticeAction} />}
          </AnimatePresence>

          <button
            type="submit"
            disabled={processing}
            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-primary py-4 text-xs font-bold uppercase tracking-widest text-black shadow-[0_0_30px_rgba(211,165,35,0.25)] transition-all duration-300 hover:bg-white disabled:cursor-wait disabled:opacity-70"
          >
            {processing ? (
              <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Processing...</>
            ) : (
              <>{isCard && <Lock className="h-4 w-4" aria-hidden="true" />} {submitLabel}</>
            )}
          </button>

          <button
            type="button"
            onClick={onBack}
            disabled={processing}
            className="w-full text-center text-[10px] font-bold uppercase tracking-[0.2em] text-white/30 transition-colors hover:text-white disabled:opacity-50"
          >
            {backLabel}
          </button>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-white/40">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            {DEMO_CHECKOUT
              ? 'Demo checkout: no payment is processed. Card details are only checked in your browser and are never stored.'
              : 'Your payment details are encrypted and processed securely.'}
          </p>
        </div>
      </aside>
    </form>
  );
};

export default PaymentStep;
