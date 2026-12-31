// Generates src/light-theme.css: light-mode equivalents for the dark colour utilities used in the
// member area (dashboard, classes, workouts, ...). The member pages are written dark-first with
// classes such as `text-white`, `bg-white/5` and `bg-[#050505]`; inside an element with the
// `fx-app` class, and only while the light theme is active, those utilities are re-mapped here.
//
// Run `npm run theme:light` after adding new colour classes to those pages.

import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');

// Files that never use the member-area (`fx-app`) styling.
const SKIP = ['Navbar.jsx', 'Footer.jsx', 'LandingPage.jsx', 'Hero.jsx', 'ErrorBoundary.jsx'];
const LANDING = ['About', 'Contact', 'Pricing', 'Services', 'Stats', 'Testimonials', 'Trainers', 'Marquee', 'ScrollToTop'];

const INK = [22, 24, 29];
const PAPER = [246, 244, 238];
const CARD = [255, 255, 255];

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

const files = walk(srcDir).filter(
  (f) =>
    f.endsWith('.jsx') &&
    !SKIP.some((s) => f.endsWith(s)) &&
    !LANDING.some((s) => f.endsWith(`${s}.jsx`))
);

const TOKEN =
  /^((?:[a-z0-9-]+:)*)(bg|text|border|from|via|to|ring|placeholder|fill|stroke|outline|decoration|caret|accent)-(white|black|primary|\[#[0-9a-fA-F]{3,8}\]|(?:red|green|amber|yellow|orange|blue|emerald|purple|pink)-(?:200|300|400|500))(?:\/(\d+|\[[0-9.]+\]))?$/;

const tokens = new Set();
for (const file of files) {
  for (const word of readFileSync(file, 'utf8').split(/[\s"'`{}<>=;,()]+/)) {
    if (TOKEN.test(word)) tokens.add(word);
  }
}

const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const rgba = (rgb, a = 1) => (a >= 0.999 ? `rgb(${rgb.join(' ')})` : `rgb(${rgb.join(' ')} / ${+a.toFixed(3)})`);

const TEXT_ROLES = ['text', 'fill', 'stroke', 'decoration', 'caret', 'accent', 'placeholder'];
const LINE_ROLES = ['border', 'ring', 'outline'];
const SURFACE_ROLES = ['bg', 'from', 'via', 'to'];

// Darker equivalents of status colours (the light shades are too pale on a light background).
const STATUS = {
  red: [220, 38, 38],
  green: [21, 128, 61],
  amber: [180, 83, 9],
  yellow: [161, 98, 7],
  orange: [234, 88, 12],
  blue: [37, 99, 235],
  emerald: [4, 120, 87],
  purple: [147, 51, 234],
  pink: [219, 39, 119],
};

const HEX_SURFACES = {
  '#050505': PAPER,
  '#080808': CARD,
  '#0a0a0a': CARD,
  '#0e0e0e': CARD,
  '#111': CARD,
  '#111111': CARD,
  '#121212': CARD,
  '#1a1a1a': CARD,
};

const warnings = [];

const mapColor = (role, color, alpha, token) => {
  if (color === 'white') {
    if (TEXT_ROLES.includes(role)) return rgba(INK, alpha >= 1 ? 1 : clamp(0.35 + 0.65 * alpha));
    if (LINE_ROLES.includes(role)) return rgba(INK, clamp(alpha * 1.1 + 0.02));
    if (SURFACE_ROLES.includes(role)) {
      if (alpha >= 0.5) return null; // solid / strong white stays white
      if (alpha <= 0.09) return rgba(CARD, 0.72);
      if (alpha <= 0.15) return rgba(INK, 0.06);
      if (alpha <= 0.3) return rgba(INK, 0.1);
      return rgba(INK, 0.16);
    }
  }

  if (color === 'black') {
    if (SURFACE_ROLES.includes(role)) {
      if (alpha >= 0.6) return rgba(PAPER, alpha); // overlays and scrims
      return rgba(INK, clamp(alpha * 0.12)); // dark inset panels become a faint tint
    }
    return null;
  }

  if (color === 'primary') {
    if (TEXT_ROLES.includes(role)) return rgba([150, 108, 8], alpha);
    return null;
  }

  if (color.startsWith('[#')) {
    const hex = color.slice(1, -1).toLowerCase();
    if (hex === '#d3a523') return null; // brand gold stays as is
    const surface = HEX_SURFACES[hex];
    if (surface && (SURFACE_ROLES.includes(role) || role === 'border')) return rgba(surface, alpha);
    if (!surface) warnings.push(`Unmapped colour ${token}`);
    return null;
  }

  const [name, shade] = color.split('-');
  if (STATUS[name] && role === 'text') return rgba(STATUS[name], alpha);
  // Pale gold gradient stops (for example `to-amber-200` in headings) are unreadable on light paper.
  if (['amber', 'yellow'].includes(name) && ['200', '300'].includes(shade) && ['from', 'via', 'to'].includes(role)) {
    return rgba([176, 124, 12], alpha);
  }
  return null;
};

const esc = (s) => s.replace(/[^a-zA-Z0-9_-]/g, (c) => `\\${c}`);

const BREAKPOINTS = { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 };
const PSEUDO = ['hover', 'focus', 'active', 'disabled', 'focus-within', 'focus-visible'];

const rules = [];
for (const token of [...tokens].sort()) {
  const [, variantStr, role, color, alphaRaw] = token.match(TOKEN);
  const variants = variantStr.split(':').filter(Boolean);
  if (variants.includes('selection') || variants.includes('dark')) continue;

  let alpha = 1;
  if (alphaRaw) alpha = alphaRaw.startsWith('[') ? Number(alphaRaw.slice(1, -1)) : Number(alphaRaw) / 100;

  const value = mapColor(role, color, alpha, token);
  if (!value) continue;

  let prefix = '';
  let suffix = '';
  let media = null;
  let unsupported = false;
  for (const v of variants) {
    if (PSEUDO.includes(v)) suffix += `:${v}`;
    else if (v === 'placeholder') suffix += '::placeholder';
    else if (v === 'group-hover') prefix = '.group:hover ';
    else if (v === 'group-focus-within') prefix = '.group:focus-within ';
    else if (BREAKPOINTS[v]) media = BREAKPOINTS[v];
    else unsupported = true;
  }
  if (unsupported) {
    warnings.push(`Unsupported variant in ${token}`);
    continue;
  }

  let property = 'background-color';
  let selectorTail = '';
  if (TEXT_ROLES.includes(role) && role !== 'placeholder') property = role === 'text' ? 'color' : role === 'decoration' ? 'text-decoration-color' : role === 'caret' ? 'caret-color' : role === 'accent' ? 'accent-color' : role;
  if (role === 'placeholder') {
    property = 'color';
    selectorTail = '::placeholder';
  }
  if (role === 'border') property = 'border-color';
  if (role === 'outline') property = 'outline-color';
  if (role === 'ring') property = '--tw-ring-color';
  if (role === 'from') property = '--tw-gradient-from';
  if (role === 'via') property = '--tw-gradient-via';
  if (role === 'to') property = '--tw-gradient-to';

  // Match both descendants of .fx-app and the .fx-app element itself (the page root carries both classes).
  const cls = `.${esc(token)}${suffix}${selectorTail}`;
  const selectors = [`html:not(.dark) .fx-app ${prefix}${cls}`];
  if (!prefix) selectors.push(`html:not(.dark) .fx-app${cls}`);
  const body = `${selectors.join(',\n')} { ${property}: ${value}; }`;
  rules.push(media ? `@media (min-width: ${media}px) { ${body} }` : body);
}

const extras = `
/* ---- hand-written light-theme extras ---- */
html:not(.dark) .fx-app {
  color-scheme: light;
}
html:not(.dark) .fx-app .custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgb(22 24 29 / 0.25);
}
html:not(.dark) .fx-app .shadow-2xl {
  --tw-shadow-color: rgb(22 24 29 / 0.12);
}
`;

const css = `/* AUTO-GENERATED by scripts/generate-light-theme.mjs - do not edit by hand.
   Run \`npm run theme:light\` to regenerate after adding colour classes to the member pages. */

${rules.join('\n')}
${extras}`;

writeFileSync(join(srcDir, 'light-theme.css'), css);
console.log(`Scanned ${files.length} files, generated ${rules.length} light-theme rules.`);
if (warnings.length) console.warn(`Warnings:\n  ${[...new Set(warnings)].join('\n  ')}`);
