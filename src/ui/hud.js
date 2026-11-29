// Map HUD: influence as a game XP bar toward the next tier, and the unlock celebration.
import { ICON } from './icons.js';

export const TIER_NAME = { C1: 'Ciutadania', C2: 'Activisme', G3: 'Regidoria', G4: 'Alcaldia' };

let lastPct = null;
let lastTier = null;

export function renderXp(el, model, state) {
  const order = model.tierOrder;
  const i = order.indexOf(state.tier);
  const next = order[i + 1];
  const from = model.tiers[state.tier].unlock;
  const to = next ? model.tiers[next].unlock : null;
  const pct = to ? Math.min(100, ((state.influence - from) / (to - from)) * 100) : 100;
  const start = lastTier === state.tier && lastPct != null ? lastPct : lastTier && lastTier !== state.tier ? 0 : pct;
  const gain = state.lastResult && lastPct != null && (lastPct !== pct || lastTier !== state.tier) ? state.lastResult.influenceGain : 0;

  el.innerHTML = `
    <div class="xp__level" title="${TIER_NAME[state.tier] ?? ''}">${state.tier} · ${TIER_NAME[state.tier] ?? ''}</div>
    <div class="xp__body">
      <div class="xp__label"><span>Influència <b>${state.influence}</b>${to ? ` / ${to}` : ''}</span><span>${to ? '' : 'nivell màxim'}</span></div>
      <div class="xp__track" role="progressbar" aria-label="Influència cap al nivell ${next ?? 'màxim'}"
        aria-valuemin="${from}" aria-valuemax="${to ?? state.influence}" aria-valuenow="${state.influence}">
        <div class="xp__fill" style="width:${start}%"></div>
      </div>
    </div>
    <div class="xp__next">${next ? `${ICON.lock}<span title="${TIER_NAME[next]}">${next}</span>` : ''}</div>
    ${gain ? `<span class="xp__gain">+${gain} influència</span>` : ''}`;
  el.style.position = 'relative';
  if (start !== pct) {
    const fill = el.querySelector('.xp__fill');
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${pct}%`; }));
  }
  lastPct = pct;
  lastTier = state.tier;
}

const CONFETTI = ['#1d6a85', '#a9502b', '#4a7535', '#f2b632'];

export function celebrateUnlock(stage, model, tier) {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    const ov = document.createElement('div');
    ov.className = 'overlay';
    const bits = Array.from({ length: 28 }, (_, k) => {
      const a = (k / 28) * Math.PI * 2;
      const d = 140 + (k % 5) * 30;
      return `<i style="background:${CONFETTI[k % 4]};--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d)}px;--r:${(k * 47) % 360}deg;animation-delay:${(k % 4) * 30}ms"></i>`;
    }).join('');
    ov.innerHTML = `
      <div class="celebrate" role="alertdialog" aria-modal="true" aria-labelledby="cel-t">
        <div class="confetti" aria-hidden="true">${bits}</div>
        <div class="celebrate__card">
          <span class="celebrate__tier">${tier}</span>
          <h2 id="cel-t">Nou nivell: ${TIER_NAME[tier] ?? tier}</h2>
          <p>${model.tiers[tier].role?.startsWith('Implementador') && !model.tiers[model.tierOrder[model.tierOrder.indexOf(tier) - 1]]?.role?.startsWith('Implementador') ? 'Ja no hi vas com a veí: ara les situacions les resols des de l\'Ajuntament.' : 'Ara tens a mà decisions de més pes.'}</p>
          <button class="btn-primary celebrate__btn">Som-hi</button>
        </div>
      </div>`;
    stage.append(ov);
    const btn = ov.querySelector('button');
    btn.focus();
    const close = () => {
      ov.classList.add('overlay--leaving');
      setTimeout(() => { ov.remove(); prevFocus?.focus?.(); resolve(); }, 300);
    };
    btn.addEventListener('click', close, { once: true });
    ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  });
}
