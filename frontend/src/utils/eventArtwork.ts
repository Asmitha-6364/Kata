import { EventItem } from '../types/api';

interface CategoryPalette {
  from: string;
  via: string;
  to: string;
  accent: string;
}

const CATEGORY_PALETTES: Record<string, CategoryPalette> = {
  music: { from: '#1e1b4b', via: '#4338ca', to: '#7c3aed', accent: '#c4b5fd' },
  technology: { from: '#0f172a', via: '#0369a1', to: '#2563eb', accent: '#7dd3fc' },
  workshop: { from: '#064e3b', via: '#047857', to: '#0d9488', accent: '#6ee7b7' },
  'arts & theater': { from: '#4c0519', via: '#be123c', to: '#db2777', accent: '#fda4af' },
  comedy: { from: '#451a03', via: '#b45309', to: '#ea580c', accent: '#fcd34d' },
  sports: { from: '#14532d', via: '#15803d', to: '#059669', accent: '#86efac' },
};

const DEFAULT_PALETTE: CategoryPalette = {
  from: '#1e293b',
  via: '#3730a3',
  to: '#6d28d9',
  accent: '#a5b4fc',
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
  const palette = CATEGORY_PALETTES[event.category.toLowerCase()] ?? DEFAULT_PALETTE;
  const label = escapeSvgText(event.category.toUpperCase());
  const code = escapeSvgText(event.eventCode);

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420" width="800" height="420">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${palette.from}" />
          <stop offset="55%" stop-color="${palette.via}" />
          <stop offset="100%" stop-color="${palette.to}" />
        </linearGradient>
        <radialGradient id="glow" cx="80%" cy="20%" r="60%">
          <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0.35" />
          <stop offset="100%" stop-color="${palette.from}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="420" fill="url(#bg)" />
      <rect width="800" height="420" fill="url(#glow)" />
      <circle cx="670" cy="80" r="140" fill="${palette.accent}" fill-opacity="0.12" />
      <circle cx="110" cy="360" r="110" fill="#ffffff" fill-opacity="0.06" />
      <path d="M0 320 Q 220 250 440 310 T 800 270 L 800 420 L 0 420 Z" fill="#000000" fill-opacity="0.18" />
      <text x="44" y="340" fill="#ffffff" fill-opacity="0.92" font-family="system-ui, sans-serif" font-size="22" font-weight="700" letter-spacing="3">${label}</text>
      <text x="44" y="376" fill="${palette.accent}" fill-opacity="0.9" font-family="monospace" font-size="16" font-weight="600">${code}</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
