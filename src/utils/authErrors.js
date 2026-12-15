// Turns raw authentication / network errors into short, friendly, actionable messages.

const NETWORK_PATTERNS = ['failed to fetch', 'networkerror', 'network request failed', 'load failed', 'fetch failed'];

export const describeAuthError = (err) => {
  const raw = String(err?.message || err || '').trim();
  const msg = raw.toLowerCase();

  if (err?.code === 'confirm_email') {
    return { kind: 'info', title: 'Check your inbox', message: raw };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      kind: 'error',
      title: "You're offline",
      message: 'Check your internet connection and try again.',
    };
  }

  if (NETWORK_PATTERNS.some((p) => msg.includes(p)) || err?.name === 'AuthRetryableFetchError') {
    return {
      kind: 'error',
      title: "Can't reach the server",
      message: 'We could not connect to the sign-in service. Check your internet connection and try again in a moment.',
      hint: import.meta.env.DEV
        ? 'Developer tip: VITE_SUPABASE_URL in your .env must be your real project URL. Remove the Supabase keys to use demo mode instead.'
        : undefined,
      actions: ['guest'],
    };
  }

  if (msg.includes('invalid login credentials')) {
    return {
      kind: 'error',
      title: 'Incorrect email or password',
      message: 'Double-check your details and try again.',
    };
  }

  if (msg.includes('already registered') || msg.includes('already been registered') || msg.includes('already exists')) {
    return {
      kind: 'error',
      title: 'Account already exists',
      message: 'An account with this email already exists. Try signing in instead.',
      actions: ['login'],
    };
  }

  if (msg.includes('email not confirmed')) {
    return {
      kind: 'error',
      title: 'Confirm your email',
      message: 'Please open the confirmation link we sent to your inbox, then sign in.',
    };
  }

  if (msg.includes('rate limit') || msg.includes('too many')) {
    return {
      kind: 'error',
      title: 'Too many attempts',
      message: 'Please wait a minute before trying again.',
    };
  }

  if (msg.includes('password should be at least') || msg.includes('weak password')) {
    return {
      kind: 'error',
      title: 'Password is too short',
      message: 'Use at least 6 characters for your password.',
    };
  }

  if (msg.includes('valid email') || msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return {
      kind: 'error',
      title: 'Invalid email address',
      message: 'Enter a valid email address, for example name@example.com.',
    };
  }

  if (msg.includes('signups not allowed') || msg.includes('signup is disabled')) {
    return {
      kind: 'error',
      title: 'Sign-ups are closed',
      message: 'New registrations are currently disabled. Please contact the gym.',
    };
  }

  return {
    kind: 'error',
    title: 'Something went wrong',
    message: raw || 'Please try again in a moment.',
  };
};
