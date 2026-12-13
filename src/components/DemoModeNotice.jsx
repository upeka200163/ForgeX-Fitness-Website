import React from 'react';
import { Info } from 'lucide-react';
import { isDemoMode } from '../lib/supabase';

// Shown only when the app runs without Supabase keys (see lib/supabase.js).
const DemoModeNotice = ({ compact = false }) => {
  if (!isDemoMode) return null;

  if (compact) {
    return (
      <div
        title="No Supabase keys were found, so accounts and data are stored only in this browser."
        className="mb-4 flex items-center gap-2 rounded-2xl border border-primary/20 bg-primary/10 px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-primary"
      >
        <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
        Demo mode · saved in this browser
      </div>
    );
  }

  return (
    <div
      role="note"
      className="mx-auto mb-8 flex max-w-xl items-start gap-3 rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 text-left text-xs text-white/70"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <span>
        <strong className="text-primary">Demo mode.</strong> Accounts and data are saved only in this browser,
        so you can try everything without any setup.
      </span>
    </div>
  );
};

export default DemoModeNotice;
