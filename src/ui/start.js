// Start screen: "Començar" is the user gesture that unlocks browser audio.
import { avatarHtml } from './avatars.js';

let audioCtx = null;
export const getAudioContext = () => audioCtx;

function unlockAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = audioCtx ?? new AC();
    audioCtx.resume?.();
    const src = audioCtx.createBufferSource();
    src.buffer = audioCtx.createBuffer(1, 1, 22050);
    src.connect(audioCtx.destination);
    src.start(0);
  } catch { /* text-only mode */ }
}

// A soft, abstract river-and-blocks board behind the title (decorative).
const BOARD = `<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="1600" height="1000" fill="#f6efe3"/>
  <g fill="#eadfcc">${Array.from({ length: 48 }, (_, k) => {
    const x = (k % 8) * 210 + ((k >> 3) % 2) * 60 - 40, y = (k >> 3) * 175 - 30;
    return `<rect x="${x}" y="${y}" width="${150 + (k * 37) % 50}" height="${110 + (k * 53) % 40}" rx="18"/>`;
  }).join('')}</g>
  <g fill="#dde8d2"><rect x="60" y="640" width="260" height="190" rx="22"/><rect x="1240" y="120" width="230" height="160" rx="22"/></g>
  <path d="M-40 760 C 260 640, 420 860, 720 720 S 1180 500, 1640 600" fill="none" stroke="#d6e7ec" stroke-width="70" stroke-linecap="round"/>
  <circle cx="980" cy="300" r="34" fill="#f2dccf"/>
</svg>`;

export function showStart(model, onStart) {
  const el = document.createElement('div');
  el.className = 'start';
  const faces = model.profiles.slice(0, 7).map((p, k) =>
    avatarHtml(p.id, k % 3 === 1 ? 900 : 500).replace('class="avatar', `style="animation-delay:${k * 60}ms" class="avatar`)).join('');
  el.innerHTML = `
    <div class="start__board">${BOARD}</div>
    <main class="start__inner">
      <div class="start__faces">${faces}</div>
      <h1>Nexus <span>Lleida</span></h1>
      <p class="start__lead">Als carrers i places de Lleida hi convivim gent molt diferent. Comences com un veí més: el que facis afecta els altres. Si et guanyes la confiança del barri, acabaràs decidint des de la Paeria.</p>
      <button class="btn-primary">Començar</button>
      <p class="start__credits">HackEPS 2026 · Repte de La Paeria</p>
    </main>`;
  document.body.append(el);
  const btn = el.querySelector('button');
  btn.focus();
  btn.addEventListener('click', () => {
    unlockAudio();
    el.classList.add('start--leaving');
    setTimeout(() => { el.remove(); onStart?.(); }, 400);
  }, { once: true });
}
