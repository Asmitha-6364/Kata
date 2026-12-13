import { EventItem } from '../types/api';

interface CategoryTheme {
  from: string;
  via: string;
  to: string;
  accent: string;
  motif: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  music: {
    from: '#1e1b4b',
    via: '#4338ca',
    to: '#7c3aed',
    accent: '#c4b5fd',
    motif:
      '<path d="M0 240 Q 120 180 240 230 T 480 210 T 800 190" fill="none" stroke="#c4b5fd" stroke-opacity="0.32" stroke-width="3"/><path d="M0 268 Q 140 210 280 255 T 560 235 T 800 220" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2"/>',
  },
  technology: {
    from: '#0f172a',
    via: '#0369a1',
    to: '#2563eb',
    accent: '#7dd3fc',
    motif:
      '<g stroke="#7dd3fc" stroke-opacity="0.18" stroke-width="1"><line x1="80" y1="0" x2="80" y2="420"/><line x1="240" y1="0" x2="240" y2="420"/><line x1="400" y1="0" x2="400" y2="420"/><line x1="560" y1="0" x2="560" y2="420"/><line x1="0" y1="120" x2="800" y2="120"/><line x1="0" y1="240" x2="800" y2="240"/></g><circle cx="400" cy="120" r="6" fill="#7dd3fc" fill-opacity="0.55"/><circle cx="560" cy="240" r="6" fill="#ffffff" fill-opacity="0.45"/>',
  },
  workshop: {
    from: '#064e3b',
    via: '#047857',
    to: '#0d9488',
    accent: '#6ee7b7',
    motif:
      '<rect x="520" y="65" width="180" height="180" rx="28" transform="rotate(14 610 155)" fill="none" stroke="#6ee7b7" stroke-opacity="0.28" stroke-width="3"/><rect x="555" y="100" width="110" height="110" rx="18" transform="rotate(-10 610 155)" fill="#6ee7b7" fill-opacity="0.1"/>',
  },
  'arts & theater': {
    from: '#4c0519',
    via: '#be123c',
    to: '#db2777',
    accent: '#fda4af',
    motif:
      '<polygon points="620,20 480,380 760,380" fill="#fda4af" fill-opacity="0.12"/><polygon points="220,0 120,380 340,380" fill="#ffffff" fill-opacity="0.06"/>',
  },
  comedy: {
    from: '#451a03',
    via: '#b45309',
    to: '#ea580c',
    accent: '#fcd34d',
    motif:
      '<circle cx="630" cy="145" r="95" fill="#fcd34d" fill-opacity="0.14"/><circle cx="630" cy="145" r="52" fill="none" stroke="#fcd34d" stroke-opacity="0.35" stroke-width="2.5"/>',
  },
  sports: {
    from: '#14532d',
    via: '#15803d',
    to: '#059669',
    accent: '#86efac',
    motif:
      '<path d="M540 340 L690 70 L735 70 L585 340 Z" fill="#86efac" fill-opacity="0.14"/><path d="M620 340 L770 70 L795 70 L645 340 Z" fill="#ffffff" fill-opacity="0.1"/>',
  },
};

const DEFAULT_THEME: CategoryTheme = {
  from: '#1e293b',
  via: '#3730a3',
  to: '#6d28d9',
  accent: '#a5b4fc',
  motif:
    '<circle cx="640" cy="120" r="110" fill="#a5b4fc" fill-opacity="0.12"/><circle cx="640" cy="120" r="65" fill="none" stroke="#a5b4fc" stroke-opacity="0.28" stroke-width="2"/>',
};

function escapeSvgText(text: string): string {
  return text.replace(/[<>&'"]/g, (char) => {
    switch (char) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case "'":
        return '&apos;';
      case '"':
        return '&quot;';
      default:
        return char;
    }
  });
}

/**
 * Generates an offline-safe, category-themed SVG banner image for event cards and detail headers.
 */
export function getEventImageSrc(event: Pick<EventItem, 'category' | 'eventCode'>): string {
  const theme = CATEGORY_THEMES[event.category.toLowerCase()] ?? DEFAULT_THEME;
  const label = escapeSvgText(event.category.toUpperCase());
  const code = escapeSvgText(event.eventCode);

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420" width="800" height="420">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${theme.from}" />
          <stop offset="55%" stop-color="${theme.via}" />
          <stop offset="100%" stop-color="${theme.to}" />
        </linearGradient>
        <radialGradient id="glow" cx="80%" cy="20%" r="60%">
          <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.35" />
          <stop offset="100%" stop-color="${theme.from}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="420" fill="url(#bg)" />
      <rect width="800" height="420" fill="url(#glow)" />
      ${theme.motif}
      <circle cx="110" cy="360" r="110" fill="#ffffff" fill-opacity="0.06" />
      <path d="M0 315 Q 220 245 440 305 T 800 265 L 800 420 L 0 420 Z" fill="#000000" fill-opacity="0.22" />
      <text x="44" y="340" fill="#ffffff" fill-opacity="0.95" font-family="system-ui, sans-serif" font-size="22" font-weight="700" letter-spacing="3">${label}</text>
      <text x="44" y="376" fill="${theme.accent}" fill-opacity="0.92" font-family="monospace" font-size="15" font-weight="600">${code}</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
