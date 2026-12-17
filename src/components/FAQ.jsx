import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { CONTACT } from '../constants/contact';
import { PLANS } from '../constants/plans';
import { scrollToSection } from '../utils/scrollToSection';

const planSummary = PLANS.map((p) => `${p.name} ($${p.price}/month)`).join(', ');

const QUESTIONS = [
  {
    q: 'What membership plans do you offer?',
    a: `We have three monthly plans: ${planSummary}. Elite and Premium include 24/7 access, and every plan comes with a personalized workout plan. See the Pricing section for everything that is included.`,
  },
  {
    q: 'How can I pay?',
    a: 'You can pay by credit or debit card (Visa, Mastercard or American Express), by bank transfer, or reserve your spot online and pay at the gym reception. Promo codes can be applied at checkout.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. Memberships are billed monthly and you can cancel whenever you like from Settings, in the Membership & billing section. You keep your access until the end of the period you have paid for.',
  },
  {
    q: 'How do class bookings work?',
    a: 'Members book sessions from the Classes page. Pick a day, choose your instructor and confirm. You can set a reminder, cancel any time, and join the waitlist when a class is full.',
  },
  {
    q: 'What are your opening hours?',
    a: `Our staffed hours are ${CONTACT.hours.replace('|', 'and')}. Elite and Premium members can train 24/7.`,
  },
  {
    q: 'Do I need to be experienced to join?',
    a: 'Not at all. Our trainers work with beginners and athletes alike. Start with the free AI Planner to get a workout and nutrition plan matched to your level, equipment and goals.',
  },
  {
    q: 'Is the AI Planner free?',
    a: 'Yes, it is free for everyone and does not need an account. It creates a weekly workout and meal plan with daily macros. It offers general guidance and is not medical advice.',
  },
  {
    q: 'Where are you located?',
    a: `You can find us at ${CONTACT.address} Call us on ${CONTACT.phone} or email ${CONTACT.email} and we will be happy to help.`,
  },
];

const Item = ({ item, index, open, onToggle }) => {
  const id = `faq-${index}`;
  return (
    <div className="border-b border-black/10 dark:border-white/10">
      <h3>
        <button
          type="button"
          id={`${id}-button`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
          className="group flex w-full items-center justify-between gap-6 py-6 text-left"
        >
          <span className={`text-base font-semibold transition-colors md:text-lg ${open ? 'text-primary' : 'text-black dark:text-white group-hover:text-primary'}`}>
            {item.q}
          </span>
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${open ? 'border-primary bg-primary text-black' : 'border-black/15 text-black dark:border-white/20 dark:text-white'}`}>
            <Plus className={`h-4 w-4 transition-transform duration-300 ${open ? 'rotate-45' : ''}`} aria-hidden="true" />
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`${id}-panel`}
            role="region"
            aria-labelledby={`${id}-button`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <p className="max-w-3xl pb-6 text-sm font-light leading-relaxed text-black/60 dark:text-[#b0b0b0] md:text-[15px]">{item.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Frequently asked questions (accordion).
const FAQ = () => {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="relative bg-white py-24 dark:bg-dark md:py-32">
      <div className="mx-auto grid max-w-[1800px] gap-12 px-4 md:px-10 lg:grid-cols-5 lg:gap-20 lg:px-16">
        <div className="lg:col-span-2">
          <div className="mb-6 flex items-center gap-4">
            <div className="h-[2px] w-12 bg-primary" />
            <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">Good to know</span>
          </div>
          <h2 className="font-heading text-6xl uppercase leading-[0.9] tracking-tight text-black dark:text-white md:text-7xl">
            Got <span className="text-primary">questions?</span>
          </h2>
          <p className="mt-6 max-w-sm text-sm font-light leading-relaxed text-black/60 dark:text-[#b0b0b0]">
            Everything you need to know before you join. Cannot find your answer? Send us a message and we will get back to you.
          </p>
          <button
            type="button"
            onClick={() => scrollToSection('contact')}
            className="mt-8 border border-black/20 px-8 py-4 text-[11px] font-bold uppercase tracking-[0.2em] text-black transition-colors hover:border-primary hover:text-primary dark:border-white/20 dark:text-white"
          >
            Contact us
          </button>
        </div>

        <div className="lg:col-span-3">
          {QUESTIONS.map((item, index) => (
            <Item
              key={item.q}
              item={item}
              index={index}
              open={openIndex === index}
              onToggle={() => setOpenIndex(openIndex === index ? -1 : index)}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FAQ;
