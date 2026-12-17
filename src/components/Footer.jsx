import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowUp, ArrowRight, MapPin, Phone, Mail, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CONTACT } from '../constants/contact';
import { SOCIAL_URLS } from '../constants/social';
import { scrollToSection } from '../utils/scrollToSection';

const SOCIAL_LINKS = [
  { name: 'Facebook', href: SOCIAL_URLS.facebook, icon: (
    <svg fill="currentColor" viewBox="0 0 24 24" className="w-4 h-4"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
  ) },
  { name: 'Instagram', href: SOCIAL_URLS.instagram, icon: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg>
  ) },
  { name: 'TikTok', href: SOCIAL_URLS.tiktok, icon: (
    <svg fill="currentColor" viewBox="0 0 24 24" className="w-4 h-4"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.86-.6-4.12-1.31a6.34 6.34 0 01-2.22-2.23V14.5c0 3.33-1.88 6.55-5.18 7.6a7.28 7.28 0 01-9.66-4.32 7.28 7.28 0 014.34-9.66 7.25 7.25 0 013.92-.09c.14-.01.27.01.41.02V12.1c-.81-.24-1.72-.18-2.47.21-.75.39-1.29 1.1-1.48 1.94-.19.84-.03 1.74.45 2.45.48.71 1.25 1.18 2.09 1.3 2.11.3 4.25-1.07 4.25-3.51V.02z"/></svg>
  ) },
  { name: 'YouTube', href: SOCIAL_URLS.youtube, icon: (
    <svg fill="currentColor" viewBox="0 0 24 24" className="w-4 h-4"><path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
  ) },
];

const FOOTER_LINKS = {
  Navigate: [
    { name: 'Home', top: true },
    { name: 'About', section: 'about' },
    { name: 'Services', section: 'services' },
    { name: 'Pricing', section: 'pricing' },
    { name: 'Trainers', section: 'trainers' },
    { name: 'Testimonials', section: 'testimonials' },
    { name: 'FAQ', section: 'faq' },
  ],
  Services: [
    { name: 'Strength Training', section: 'services' },
    { name: 'Nutrition Plans', section: 'services' },
    { name: 'Combat Fitness', section: 'services' },
    { name: 'HIIT & Cardio', section: 'services' },
    { name: 'Personal Training', section: 'services' },
  ],
  'Member Area': [
    { name: 'Join / Sign In', to: '/register' },
    { name: 'AI Workout Planner', to: '/ai-planner' },
    { name: 'Contact Us', section: 'contact' },
  ],
};

const linkClass = 'text-neutral-600 dark:text-white/50 text-[14px] font-light hover:text-[#8a6208] dark:hover:text-primary transition-colors duration-300';

const Footer = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const renderLink = (link) => {
    if (link.to) {
      return (
        <a
          href={link.to}
          onClick={(e) => { e.preventDefault(); navigate(user && link.to === '/register' ? '/dashboard' : link.to); }}
          className={linkClass}
        >
          {link.to === '/register' && user ? 'Open Dashboard' : link.name}
        </a>
      );
    }
    return (
      <a
        href={link.top ? '#' : `#${link.section}`}
        onClick={(e) => { e.preventDefault(); if (link.top) scrollToTop(); else scrollToSection(link.section); }}
        className={linkClass}
      >
        {link.name}
      </a>
    );
  };

  return (
    <footer className="w-full relative z-20 bg-[#f1efe9] text-neutral-900 dark:bg-[#0b0b0b] dark:text-white">
      {/* Call to action */}
      <div className="border-y border-neutral-200 bg-gradient-to-r from-primary/10 via-transparent to-primary/10 dark:border-white/10">
        <div className="max-w-[1800px] mx-auto px-4 md:px-10 lg:px-16 py-12 md:py-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <h3 className="font-heading text-4xl md:text-5xl uppercase tracking-wide leading-none text-balance">
              Ready to <span className="text-primary">forge</span> your best self?
            </h3>
            <p className="text-neutral-600 dark:text-white/50 text-sm md:text-base font-light mt-3 max-w-xl">
              Join ForgeX today, or let our AI planner build a personalized workout and nutrition plan in minutes.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <button
              onClick={() => navigate(user ? '/dashboard' : '/register')}
              className="bg-primary text-black hover:bg-white transition-colors duration-300 px-8 py-4 text-[11px] font-bold tracking-[0.2em] uppercase rounded-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Join Now'} <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('/ai-planner')}
              className="border border-neutral-300 dark:border-white/20 hover:border-primary hover:text-[#8a6208] dark:hover:text-primary transition-colors duration-300 px-8 py-4 text-[11px] font-bold tracking-[0.2em] uppercase rounded-sm whitespace-nowrap shrink-0"
            >
              Try AI Planner
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-[1800px] mx-auto px-4 md:px-10 lg:px-16 py-16 md:py-20 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-12 xl:gap-8">
        {/* Brand */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="xl:col-span-3 flex flex-col items-start gap-6"
        >
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); scrollToTop(); }}
            aria-label="ForgeX Fitness, back to top"
            className="flex items-center gap-3 group"
          >
            <img
              src="/img/logo.jpg"
              alt="ForgeX Logo"
              className="h-12 w-12 rounded-full object-cover border-2 border-primary shadow-[0_0_10px_rgba(211,165,35,0.3)] transition-transform group-hover:scale-105"
            />
            <div className="font-heading tracking-widest flex items-baseline">
              <span className="text-4xl">F</span>
              <span className="text-3xl">ORGE</span>
              <span className="text-primary text-4xl">X</span>
            </div>
          </a>
          <p className="text-neutral-600 dark:text-white/50 text-[15px] leading-relaxed font-light max-w-sm">
            Where strength is built, limits are broken, and your best self is forged.
          </p>
          <div className="flex items-center gap-3">
            {SOCIAL_LINKS.map((social) => (
              <a
                key={social.name}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`ForgeX on ${social.name}`}
                className="w-10 h-10 rounded-full border border-neutral-300 dark:border-white/15 flex items-center justify-center text-neutral-600 dark:text-white/70 hover:bg-primary hover:border-primary hover:text-black transition-all duration-300"
              >
                {social.icon}
              </a>
            ))}
          </div>
        </motion.div>

        {/* Link columns */}
        <div className="xl:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-10">
          {Object.entries(FOOTER_LINKS).map(([title, links], idx) => (
            <motion.nav
              key={title}
              aria-label={title}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 * idx }}
            >
              <h4 className="text-[#8a6208] dark:text-primary text-[11px] font-bold tracking-[0.2em] uppercase mb-6">{title}</h4>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={`${title}-${link.name}`}>{renderLink(link)}</li>
                ))}
              </ul>
            </motion.nav>
          ))}
        </div>

        {/* Contact */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="xl:col-span-3"
        >
          <h4 className="text-[#8a6208] dark:text-primary text-[11px] font-bold tracking-[0.2em] uppercase mb-6">Visit & Contact</h4>
          <ul className="space-y-4 text-[14px] font-light text-neutral-600 dark:text-white/60">
            <li className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#8a6208] dark:text-primary mt-1 shrink-0" aria-hidden="true" />
              <span>{CONTACT.address}</span>
            </li>
            <li className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#8a6208] dark:text-primary mt-1 shrink-0" aria-hidden="true" />
              <a href={`tel:${CONTACT.phone.replace(/\s+/g, '')}`} className="hover:text-[#8a6208] dark:hover:text-primary transition-colors">{CONTACT.phone}</a>
            </li>
            <li className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#8a6208] dark:text-primary mt-1 shrink-0" aria-hidden="true" />
              <a href={`mailto:${CONTACT.email}`} className="hover:text-[#8a6208] dark:hover:text-primary transition-colors break-all">{CONTACT.email}</a>
            </li>
            <li className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#8a6208] dark:text-primary mt-1 shrink-0" aria-hidden="true" />
              <span>
                {CONTACT.hours.split('|').map((part) => (
                  <span key={part} className="block">{part.trim()}</span>
                ))}
              </span>
            </li>
          </ul>
        </motion.div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-neutral-200 dark:border-white/10">
        <div className="max-w-[1800px] mx-auto px-4 md:px-10 lg:px-16 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-neutral-500 dark:text-white/40 text-[12px] font-light tracking-wide uppercase text-center sm:text-left">
            © {new Date().getFullYear()} ForgeX Fitness. All rights reserved.
          </p>
          <button
            onClick={scrollToTop}
            aria-label="Back to top"
            className="flex items-center gap-2 text-neutral-600 dark:text-white/50 hover:text-[#8a6208] dark:hover:text-primary text-[11px] font-bold tracking-[0.2em] uppercase transition-colors"
          >
            Back to top <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
