import React from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, MailCheck, X } from 'lucide-react';

const STYLES = {
  error: { Icon: AlertCircle, box: 'border-red-500/30 bg-red-500/10', title: 'text-red-400', iconColor: 'text-red-400' },
  info: { Icon: MailCheck, box: 'border-primary/30 bg-primary/10', title: 'text-primary', iconColor: 'text-primary' },
};

const ACTION_LABELS = {
  login: 'Sign in instead',
  guest: 'Continue as guest',
};

// A friendly, dismissible message box for authentication problems and notices.
const AuthAlert = ({ notice, onDismiss, onAction }) => {
  if (!notice) return null;
  const { Icon, box, title, iconColor } = STYLES[notice.kind] || STYLES.error;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      role={notice.kind === 'error' ? 'alert' : 'status'}
      className={`mx-auto mb-8 flex max-w-2xl items-start gap-4 rounded-2xl border p-5 text-left ${box}`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-bold ${title}`}>{notice.title}</p>
        <p className="mt-1 text-sm leading-relaxed text-white/70">{notice.message}</p>
        {notice.hint && <p className="mt-2 text-xs leading-relaxed text-white/40">{notice.hint}</p>}
        {notice.actions?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-3">
            {notice.actions.map((action) => (
              <button
                key={action}
                type="button"
                onClick={() => onAction?.(action)}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:border-primary hover:text-primary"
              >
                {ACTION_LABELS[action] || action}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="rounded-full p-1 text-white/40 transition-colors hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  );
};

export default AuthAlert;
