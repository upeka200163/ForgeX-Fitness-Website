// A small in-browser stand-in for the parts of Supabase that ForgeX uses:
// authentication plus the `profiles` and `workouts` tables.
//
// It is used automatically when the Supabase environment variables are missing, so the
// whole app (sign up, sign in, dashboard, workouts, progress, leaderboard) works without
// any setup. Data is kept in localStorage, is private to this browser and is NOT a secure
// backend. Add real Supabase keys to .env for production use.

const STORAGE_KEY = 'forgex_demo_db';

const emptyDb = () => ({ users: [], session: null, profiles: [], workouts: [] });

// Used only if localStorage is unavailable (for example some private-browsing modes).
let memoryDb = null;

const loadDb = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    // An empty store really is empty (for example after "Clear site data"): do not resurrect old data.
    return raw ? { ...emptyDb(), ...JSON.parse(raw) } : emptyDb();
  } catch {
    // localStorage is unavailable or corrupted: fall back to the in-memory copy.
    return memoryDb ? { ...emptyDb(), ...memoryDb } : emptyDb();
  }
};

const saveDb = (db) => {
  memoryDb = db;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // storage unavailable: data lives in memory for this session only
  }
};

const clone = (value) => JSON.parse(JSON.stringify(value));

const newId = () =>
  `demo-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;

const makeError = (message, extra = {}) => Object.assign(new Error(message), extra);

const hashPassword = async (password) => {
  const text = `forgex-demo:${password}`;
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Non-secure contexts (plain http on a LAN address) have no SubtleCrypto.
  let hash = 5381;
  for (const ch of text) hash = ((hash << 5) + hash + ch.codePointAt(0)) | 0;
  return `x${hash}`;
};

const toAuthUser = (user) => ({
  id: user.id,
  email: user.email,
  user_metadata: user.user_metadata || {},
  created_at: user.created_at,
});

const currentSession = (db) => {
  const user = db.users.find((u) => u.id === db.session);
  return user ? { user: toAuthUser(user), access_token: 'demo-token' } : null;
};

// ---------------------------------------------------------------- auth
const listeners = new Set();
const emit = (event, session) => {
  listeners.forEach((callback) => {
    try {
      callback(event, session);
    } catch (err) {
      console.error('[demo auth] listener error:', err);
    }
  });
};

const failure = (message) => ({ data: { user: null, session: null }, error: makeError(message, { status: 400 }) });

const auth = {
  async getSession() {
    return { data: { session: currentSession(loadDb()) }, error: null };
  },

  onAuthStateChange(callback) {
    listeners.add(callback);
    return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
  },

  async signUp({ email, password, options } = {}) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/\S+@\S+\.\S+/.test(cleanEmail)) return failure('Please enter a valid email address.');
    if (String(password || '').length < 6) return failure('Password should be at least 6 characters.');

    const passwordHash = await hashPassword(password);
    const db = loadDb();
    if (db.users.some((u) => u.email === cleanEmail)) return failure('User already registered');

    const now = new Date().toISOString();
    const metadata = options?.data || {};
    const user = { id: newId(), email: cleanEmail, passwordHash, user_metadata: metadata, created_at: now };

    db.users.push(user);
    db.profiles.push({
      id: user.id,
      full_name: metadata.full_name || 'Athlete',
      workouts_completed: 0,
      streak: 0,
      total_hours: 0,
      points: 0,
      level: 1,
      calories_burned: 0,
      current_weight: 75,
      badges: [],
      updated_at: now,
    });
    db.session = user.id;
    saveDb(db);

    const session = currentSession(db);
    emit('SIGNED_IN', session);
    return { data: { user: toAuthUser(user), session }, error: null };
  },

  async signInWithPassword({ email, password } = {}) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const passwordHash = await hashPassword(password || '');
    const db = loadDb();
    const user = db.users.find((u) => u.email === cleanEmail && u.passwordHash === passwordHash);
    if (!user) return failure('Invalid login credentials');

    db.session = user.id;
    saveDb(db);
    const session = currentSession(db);
    emit('SIGNED_IN', session);
    return { data: { user: toAuthUser(user), session }, error: null };
  },

  async signOut() {
    const db = loadDb();
    db.session = null;
    saveDb(db);
    emit('SIGNED_OUT', null);
    return { error: null };
  },

  async updateUser({ data } = {}) {
    const db = loadDb();
    const user = db.users.find((u) => u.id === db.session);
    if (!user) return { data: { user: null }, error: makeError('Not signed in') };
    user.user_metadata = { ...user.user_metadata, ...(data || {}) };
    saveDb(db);
    return { data: { user: toAuthUser(user) }, error: null };
  },
};

// ------------------------------------------------------------- tables
const TABLES = ['profiles', 'workouts'];

class Query {
  constructor(table) {
    this.table = table;
    this.op = 'select';
    this.columns = '*';
    this.filters = [];
    this.payload = null;
    this.sort = null;
    this.max = null;
    this.mode = 'many'; // many | single | maybe
  }

  select(columns = '*') {
    if (this.op === 'select') this.columns = columns;
    return this;
  }
  insert(rows) {
    this.op = 'insert';
    this.payload = Array.isArray(rows) ? rows : [rows];
    return this;
  }
  update(values) {
    this.op = 'update';
    this.payload = values;
    return this;
  }
  upsert(values) {
    this.op = 'upsert';
    this.payload = values;
    return this;
  }
  delete() {
    this.op = 'delete';
    return this;
  }
  eq(column, value) {
    this.filters.push([column, value]);
    return this;
  }
  order(column, { ascending = true } = {}) {
    this.sort = { column, ascending };
    return this;
  }
  limit(count) {
    this.max = count;
    return this;
  }
  single() {
    this.mode = 'single';
    return this;
  }
  maybeSingle() {
    this.mode = 'maybe';
    return this;
  }

  then(resolve, reject) {
    return Promise.resolve().then(() => this.run()).then(resolve, reject);
  }

  matches(row) {
    return this.filters.every(([column, value]) => row[column] === value);
  }

  shape(rows) {
    let out = rows;
    if (this.columns && this.columns !== '*') {
      const wanted = this.columns.split(',').map((c) => c.trim()).filter(Boolean);
      out = out.map((row) => Object.fromEntries(wanted.map((c) => [c, row[c]])));
    }
    return clone(out);
  }

  finish(rows) {
    if (this.mode === 'many') return { data: this.shape(rows), error: null };
    if (rows.length === 1) return { data: this.shape(rows)[0], error: null };
    if (this.mode === 'maybe' && rows.length === 0) return { data: null, error: null };
    return {
      data: null,
      error: makeError('JSON object requested, multiple (or no) rows returned', { code: 'PGRST116' }),
    };
  }

  run() {
    if (!TABLES.includes(this.table)) {
      return { data: null, error: makeError(`Table "${this.table}" does not exist in demo mode.`, { code: '42P01' }) };
    }

    const db = loadDb();
    const rows = db[this.table];
    const now = new Date().toISOString();

    if (this.op === 'insert') {
      const created = this.payload.map((row) => ({ id: newId(), created_at: now, ...row }));
      rows.push(...created);
      saveDb(db);
      return this.finish(created);
    }

    if (this.op === 'update') {
      const updated = rows.filter((row) => this.matches(row));
      updated.forEach((row) => Object.assign(row, this.payload));
      saveDb(db);
      return this.finish(updated);
    }

    if (this.op === 'upsert') {
      const existing = rows.find((row) => row.id !== undefined && row.id === this.payload.id);
      if (existing) Object.assign(existing, this.payload);
      else rows.push({ ...this.payload });
      saveDb(db);
      return this.finish([existing || this.payload]);
    }

    if (this.op === 'delete') {
      const removed = rows.filter((row) => this.matches(row));
      db[this.table] = rows.filter((row) => !this.matches(row));
      saveDb(db);
      return this.finish(removed);
    }

    let result = rows.filter((row) => this.matches(row));
    if (this.sort) {
      const { column, ascending } = this.sort;
      result = [...result].sort((a, b) => {
        if (a[column] === b[column]) return 0;
        const order = a[column] > b[column] ? 1 : -1;
        return ascending ? order : -order;
      });
    }
    if (this.max !== null) result = result.slice(0, this.max);
    return this.finish(result);
  }
}

export const createDemoClient = () => ({
  isDemo: true,
  auth,
  from: (table) => new Query(table),
});
