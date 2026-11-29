// Profile faces from public/avatars/ (built-in face if a file is missing).
// Each SVG has <g id="mood-sad|mood-neutral|mood-happy">; on load they become
// data-mood="crisis|normal|euphoria" and CSS shows the one matching satisfaction.
import { satLevel } from './satColor.js';

export const PROFILE_LABEL = {
  P1: 'Gent gran', P2: 'Jovent', P3: 'Dones de nit', P4: 'Comerç', P5: 'Hostaleria', P6: 'Famílies del barri',
  P7: 'Horta', P8: 'Mobilitat reduïda', P9: 'Repartiment', P10: 'Veïnat vulnerable', P11: 'Amb gos', P12: 'Bici',
};

// "Montserrat(78)" -> { name: 'Montserrat', age: 78 }
export function personaOf(profile) {
  const m = /^(.*?)\s*\((\d+)\)\s*$/.exec(profile?.persona ?? '');
  return m ? { name: m[1], age: Number(m[2]) } : { name: profile?.persona ?? profile?.id ?? '', age: null };
}

const LOOK = {
  P1: { bg: '#d6e7ec', skin: '#f0c8a8', hair: '#cfc8bd', style: 'bun', shirt: '#a9502b', glasses: true },
  P2: { bg: '#fbebc2', skin: '#e8b48f', hair: '#3a2a20', style: 'messy', shirt: '#1d6a85' },
  P3: { bg: '#dde8d2', skin: '#c98d68', hair: '#2b2420', style: 'long', shirt: '#2b2420' },
  P4: { bg: '#f2dccf', skin: '#eec3a0', hair: '#8f7d69', style: 'short', shirt: '#4a7535', moustache: true },
  P5: { bg: '#fbebc2', skin: '#d9a07a', hair: '#6b3a22', style: 'bun', shirt: '#83391b' },
  P6: { bg: '#dde8d2', skin: '#f1c9a5', hair: '#a9502b', style: 'long', shirt: '#f2b632' },
  P7: { bg: '#dde8d2', skin: '#c88d62', hair: '#8f7d69', style: 'cap', hat: '#4a7535', shirt: '#6b5c50' },
  P8: { bg: '#d6e7ec', skin: '#e3b08c', hair: '#4a3426', style: 'bob', shirt: '#134e63', glasses: true },
  P9: { bg: '#f2dccf', skin: '#8d5a3b', hair: '#1f1814', style: 'cap', hat: '#f2b632', shirt: '#a9502b' },
  P10: { bg: '#fbebc2', skin: '#6b4029', hair: '#1f1814', style: 'wrap', hat: '#a9502b', shirt: '#4a7535' },
  P11: { bg: '#d6e7ec', skin: '#e9bb95', hair: '#7a5230', style: 'short', shirt: '#365a26', beard: true },
  P12: { bg: '#dde8d2', skin: '#f0c6a2', hair: '#c27a3a', style: 'helmet', hat: '#1d6a85', shirt: '#f2b632' },
};

const INK = '#2b2420';

function hairBack(l) {
  if (l.style === 'long') return `<path d="M16 50 Q14 18 32 17 Q50 18 48 50 L43 50 Q45 30 32 27 Q19 30 21 50 Z" fill="${l.hair}"/>`;
  if (l.style === 'bob') return `<path d="M16 42 Q15 17 32 17 Q49 17 48 42 L44 42 Q45 28 32 26 Q19 28 20 42 Z" fill="${l.hair}"/>`;
  return '';
}

function hairFront(l) {
  switch (l.style) {
    case 'bun': return `<circle cx="32" cy="15" r="6" fill="${l.hair}"/><path d="M18 33 Q17 18 32 18 Q47 18 46 33 Q42 25 32 25 Q22 25 18 33 Z" fill="${l.hair}"/>`;
    case 'messy': return `<path d="M17 33 Q15 16 26 16 Q30 12 36 15 Q48 15 47 33 Q44 24 38 25 Q35 21 30 24 Q22 23 17 33 Z" fill="${l.hair}"/>`;
    case 'cap': return `<path d="M17 30 Q17 15 32 15 Q47 15 47 30 Z" fill="${l.hat}"/><path d="M30 29 H53 Q53 33 48 33 H30 Z" fill="${l.hat}"/><path d="M17 30 H47" stroke="${INK}" stroke-opacity=".25" stroke-width="1.5"/>`;
    case 'helmet': return `<path d="M15 31 Q15 13 32 13 Q49 13 49 31 Z" fill="${l.hat}"/><path d="M24 15 V27 M32 13 V27 M40 15 V27" stroke="#fffbf5" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>`;
    case 'wrap': return `<path d="M15 33 Q12 10 32 10 Q52 10 49 33 Q45 23 32 23 Q19 23 15 33 Z" fill="${l.hat}"/><circle cx="44" cy="13" r="5" fill="${l.hat}"/>`;
    default: return `<path d="M18 32 Q17 17 32 17 Q47 17 46 32 Q43 24 32 24 Q21 24 18 32 Z" fill="${l.hair}"/>`;
  }
}

const MOODS = `
  <g data-mood="crisis">
    <path d="M22 30.5 L28 28.5 M36 28.5 L42 30.5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <path d="M27 44 Q32 39.5 37 44" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
  </g>
  <g data-mood="normal">
    <path d="M23 29.5 H28 M36 29.5 H41" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <path d="M27.5 41.5 Q32 44.5 36.5 41.5" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
  </g>
  <g data-mood="euphoria">
    <path d="M22.5 29 Q25.5 26 28.5 28.5 M35.5 28.5 Q38.5 26 41.5 29" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <path d="M26 40 Q32 49 38 40 Z" fill="#83391b" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="22.5" cy="39" r="2.6" fill="#a9502b" opacity=".35"/><circle cx="41.5" cy="39" r="2.6" fill="#a9502b" opacity=".35"/>
  </g>`;

function builtIn(pid) {
  const l = LOOK[pid] ?? LOOK.P1;
  const glasses = l.glasses
    ? `<g fill="none" stroke="${INK}" stroke-width="1.5"><circle cx="26" cy="34" r="4"/><circle cx="38" cy="34" r="4"/><path d="M30 34 H34"/></g>`
    : '';
  const moustache = l.moustache ? `<path d="M27 39.5 Q32 37 37 39.5 Q32 40.5 27 39.5 Z" fill="${l.hair}"/>` : '';
  const beard = l.beard ? `<path d="M19 37 Q20 50 32 50 Q44 50 45 37 Q42 45 32 45 Q22 45 19 37 Z" fill="${l.hair}"/>` : '';
  return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <circle cx="32" cy="32" r="32" fill="${l.bg}"/>
    ${hairBack(l)}
    <path d="M9 66 Q10 51 32 51 Q54 51 55 66 Z" fill="${l.shirt}"/>
    <rect x="28" y="44" width="8" height="8" rx="3" fill="${l.skin}"/>
    <circle cx="32" cy="34" r="14" fill="${l.skin}"/>
    ${beard}
    ${hairFront(l)}
    <circle cx="26" cy="34" r="1.8" fill="${INK}"/><circle cx="38" cy="34" r="1.8" fill="${INK}"/>
    ${glasses}${moustache}
    ${MOODS}
  </svg>`;
}

export const AVATAR_FILE = {
  P1: 'old', P2: 'young student', P3: 'young party', P4: 'local seller', P5: 'waiter', P6: 'families',
  P7: 'farmer', P8: 'discapacity', P9: 'delivery', P10: 'vulnerable', P11: 'dog', P12: 'cyclist',
};
const MOOD_ID = { sad: 'crisis', neutral: 'normal', happy: 'euphoria' };

// Inline-ready SVG: moods as data-mood (no inline display), no fixed size.
export function prepareAvatarSvg(text) {
  const i = text.indexOf('<svg');
  if (i < 0) return null;
  return text.slice(i)
    .replace(/<g([^>]*?)\sid="mood-(sad|neutral|happy)"([^>]*)>/g, (_, a, m, b) =>
      `<g${a} data-mood="${MOOD_ID[m]}"${b.replace(/\sstyle="display:\s*none;?"/, '')}>`)
    .replace(/(<svg[^>]*?)\s(width|height)="[^"]*"/g, '$1')
    .replace(/(<svg[^>]*?)\s(width|height)="[^"]*"/g, '$1')
    .replace('<svg', '<svg aria-hidden="true" focusable="false"');
}

const external = {};

// Fetch the teammates' SVGs once; missing files keep the built-in face.
export async function preloadAvatars(pids) {
  await Promise.all(pids.map(async (pid) => {
    try {
      const file = AVATAR_FILE[pid] ?? pid;
      const res = await fetch(`/avatars/${encodeURIComponent(file)}.svg`);
      const type = res.headers.get('content-type') ?? '';
      if (!res.ok || type.includes('html')) return;
      const svg = prepareAvatarSvg(await res.text());
      if (svg) external[pid] = svg;
    } catch { /* keep built-in */ }
  }));
}

export function avatarHtml(pid, sat = 500) {
  return `<span class="avatar avatar--${satLevel(sat)}">${external[pid] ?? builtIn(pid)}</span>`;
}
