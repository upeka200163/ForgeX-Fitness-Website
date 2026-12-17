import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import DemoModeNotice from '../components/DemoModeNotice';
import AuthAlert from '../components/AuthAlert';
import { describeAuthError } from '../utils/authErrors';
import PlanPicker from '../components/PlanPicker';
import PaymentStep from '../components/PaymentStep';
import CheckoutSuccess from '../components/CheckoutSuccess';
import { DEFAULT_PLAN_ID, getPlan } from '../constants/plans';
import { buildCheckoutRecords, saveMembershipData, savePendingMembership } from '../utils/membership';
import { User, Mail, Lock, CheckCircle2 } from 'lucide-react';

export default function Register() {
  const [step, setStep] = useState(1);
  const [searchParams] = useSearchParams();
  const requestedPlan = searchParams.get('plan');
  const [planId, setPlanId] = useState(getPlan(requestedPlan) ? requestedPlan : DEFAULT_PLAN_ID);
  const [result, setResult] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [notice, setNotice] = useState(null);
  // Simple validation messages
  const setError = (message) =>
    setNotice(message ? { kind: 'error', title: 'Please check your details', message } : null);
  const handleNoticeAction = (action) => {
    if (action === 'login') switchMode('login');
    if (action === 'guest') {
      loginAsGuest();
      navigate('/dashboard');
    }
  };
  const { register, login, loginAsGuest } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('register'); // 'register' | 'login'
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setStep(1);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!loginData.email || !loginData.password) {
      setError('Please enter your email and password');
      return;
    }

    setSubmitting(true);
    try {
      await login(loginData.email.trim(), loginData.password);
      navigate('/dashboard');
    } catch (err) {
      setNotice(describeAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDetailsSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!formData.name.trim() || !formData.email.trim() || !formData.password) {
      setError('Please fill all fields');
      return;
    }
    if (formData.password.length < 6) {
      setNotice(describeAuthError(new Error('Password should be at least 6 characters.')));
      return;
    }
    setStep(2);
  };

  // Runs after the payment step succeeds: create the account, then store the membership.
  const completeCheckout = async ({ method, card, promo, amount }) => {
    const records = buildCheckoutRecords({ plan: getPlan(planId), method, card, promo, amount });
    const summary = { membership: records.membership, payment: records.payments[0] };

    let userId;
    try {
      const data = await register(formData);
      userId = data?.user?.id;
    } catch (err) {
      if (err?.code === 'confirm_email') {
        // The account exists but needs email confirmation: keep the membership until the first sign-in.
        savePendingMembership(formData.email, records);
        setResult({ ...summary, confirmEmail: true });
        setStep(4);
        return;
      }
      throw err;
    }

    if (userId) saveMembershipData(userId, records);
    setResult(summary);
    setStep(4);
  };

  return (
    <div className="fx-app min-h-screen bg-black text-white selection:bg-primary selection:text-black">
      <Navbar />
      
      <div className="pt-32 pb-20 px-4 relative overflow-clip">
        {/* Background Gradients */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] -z-10 translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] -z-10 -translate-x-1/2 translate-y-1/2" />

        <div className="max-w-4xl mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="font-heading text-5xl md:text-6xl text-white mb-4 uppercase tracking-tighter">
              {mode === 'register' ? <>JOIN THE <span className="text-primary">FORGE</span></> : <>WELCOME <span className="text-primary">BACK</span></>}
            </h1>
            <p className="text-white/40 max-w-lg mx-auto text-sm tracking-widest uppercase">
              {mode === 'register'
                ? 'Start your transformation journey today with elite training and nutrition.'
                : 'Sign in to continue your training.'}
            </p>
            {!(mode === 'register' && step === 4) && (
              <p className="mt-5 text-sm text-white/50">
              {mode === 'register' ? 'Already a member?' : 'New to ForgeX?'}{' '}
              <button
                type="button"
                onClick={() => switchMode(mode === 'register' ? 'login' : 'register')}
                className="font-bold text-primary hover:underline"
              >
                {mode === 'register' ? 'Sign in' : 'Create an account'}
              </button>
              </p>
            )}
          </motion.div>

          {!(mode === 'register' && step === 4) && <DemoModeNotice />}
          
          <AnimatePresence>
            {notice && <AuthAlert notice={notice} onDismiss={() => setNotice(null)} onAction={handleNoticeAction} />}
          </AnimatePresence>

          {mode === 'login' ? (
            <form
              onSubmit={handleLogin}
              className="mx-auto max-w-md space-y-6 rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl"
            >
              <div className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-[10px] font-bold tracking-[0.2em] uppercase text-white/40 mb-2 ml-1">Email Address</label>
                  <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-primary transition-colors" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="your@email.com"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-sm"
                      value={loginData.email}
                      onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="login-password" className="block text-[10px] font-bold tracking-[0.2em] uppercase text-white/40 mb-2 ml-1">Password</label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-primary transition-colors" />
                    <input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-sm"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary text-black font-bold py-4 rounded-2xl tracking-widest uppercase text-xs hover:bg-white disabled:opacity-60 transition-all duration-300"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>

              <button
                type="button"
                onClick={() => { loginAsGuest(); navigate('/dashboard'); }}
                className="w-full bg-white/5 border border-white/10 text-white font-bold py-4 rounded-2xl tracking-widest uppercase text-xs hover:bg-white/10 transition-all"
              >
                Continue as Guest
              </button>
            </form>
          ) : (
          <div>
            {/* Steps indicator */}
            <ol className="mx-auto mb-10 flex max-w-md items-center justify-center" aria-label="Checkout progress">
              {['Details', 'Plan', 'Payment'].map((label, index) => {
                const number = index + 1;
                const done = step > number || step === 4;
                const active = step === number;
                return (
                  <li key={label} className="flex items-center" aria-current={active ? 'step' : undefined}>
                    <div className="flex flex-col items-center gap-2">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-500 ${
                        done || active ? 'border-primary bg-primary font-bold text-black' : 'border-white/10 text-white/20'
                      }`}>
                        {done ? <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> : number}
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-widest ${done || active ? 'text-white' : 'text-white/20'}`}>{label}</span>
                    </div>
                    {number < 3 && <div className={`mx-3 mb-6 h-0.5 w-12 sm:w-20 transition-colors duration-500 ${step > number ? 'bg-primary' : 'bg-white/10'}`} />}
                  </li>
                );
              })}
            </ol>

            <AnimatePresence mode="wait">
              {step === 1 && (
                <div key="step1" className="mx-auto w-full max-w-xl">
                  <motion.form 
                    key="step1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="bg-white/5 border border-white/10 p-8 rounded-3xl backdrop-blur-xl space-y-6"
                    onSubmit={handleDetailsSubmit}
                  >
                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold tracking-[0.2em] uppercase text-white/40 mb-2 ml-1">Full Name</label>
                        <div className="relative group">
                          <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-primary transition-colors" />
                          <input 
                            type="text" 
                            placeholder="Enter your name"
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-sm"
                            value={formData.name}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold tracking-[0.2em] uppercase text-white/40 mb-2 ml-1">Email Address</label>
                        <div className="relative group">
                          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-primary transition-colors" />
                          <input 
                            type="email" 
                            placeholder="your@email.com"
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-sm"
                            value={formData.email}
                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold tracking-[0.2em] uppercase text-white/40 mb-2 ml-1">Password</label>
                        <div className="relative group">
                          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-primary transition-colors" />
                          <input 
                            type="password" 
                            placeholder="••••••••"
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-sm"
                            value={formData.password}
                            onChange={(e) => setFormData({...formData, password: e.target.value})}
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <button 
                      type="submit"
                      className="w-full bg-primary text-black font-bold py-4 rounded-2xl tracking-widest uppercase text-xs hover:bg-white transition-all duration-300 shadow-[0_0_30px_rgba(211,165,35,0.3)] hover:shadow-none"
                    >
                      Next Step
                    </button>

                    <div className="relative">
                      <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10"></div></div>
                      <div className="relative flex justify-center text-[10px] uppercase tracking-widest"><span className="bg-[#050505] px-4 text-white/20 font-bold">Or</span></div>
                    </div>

                    <button 
                      type="button"
                      onClick={() => { loginAsGuest(); navigate('/dashboard'); }}
                      className="w-full bg-white/5 border border-white/10 text-white font-bold py-4 rounded-2xl tracking-widest uppercase text-xs hover:bg-white/10 transition-all"
                    >
                      Continue as Guest
                    </button>
                  </motion.form>
                </div>
              )}

              {step === 2 && (
                <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="mx-auto w-full max-w-5xl">
                  <h2 className="mb-6 text-center font-heading text-3xl uppercase tracking-tight">Choose your plan</h2>
                  <PlanPicker selectedId={planId} onSelect={setPlanId} />
                  <div className="mx-auto mt-8 flex max-w-md flex-col gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="w-full rounded-2xl bg-primary py-4 text-xs font-bold uppercase tracking-widest text-black transition-all duration-300 hover:bg-white"
                    >
                      Continue to payment
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-center text-[10px] font-bold uppercase tracking-[0.2em] text-white/30 transition-colors hover:text-white"
                    >
                      Back to details
                    </button>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="w-full">
                  <PaymentStep
                    plan={getPlan(planId)}
                    memberName={formData.name}
                    onBack={() => setStep(2)}
                    onComplete={completeCheckout}
                    onNoticeAction={handleNoticeAction}
                  />
                </motion.div>
              )}

              {step === 4 && result && (
                <div key="step4">
                  <CheckoutSuccess
                    membership={result.membership}
                    payment={result.payment}
                    footnote={result.confirmEmail ? 'Your account needs email confirmation. Open the link we sent to your inbox, then sign in and your membership will be attached automatically.' : undefined}
                    continueLabel={result.confirmEmail ? 'Go to sign in' : 'Go to dashboard'}
                    onContinue={() => (result.confirmEmail ? switchMode('login') : navigate('/dashboard'))}
                  />
                </div>
              )}
            </AnimatePresence>
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
