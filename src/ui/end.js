// End-of-game sheet: why the game ended, the final numbers from the engine and
// which groups the player favoured or left behind over the whole game.
import { convivencia } from '../engine/indicators.js';
import { priorities } from '../engine/summary.js';
import { PROFILE_LABEL } from './avatars.js';
import { esc } from './format.js';

const TITLE = {
  win: 'Has arribat a l\'Alcaldia',
  lose: 'La ciutat ha dit prou',
  end: 'Fi del mandat',
};
const LEAD = {
  win: 'El veïnat t\'ha fet confiança fins a la Paeria.',
  lose: 'La satisfacció de la ciutat ha caigut massa.',
  end: 'S\'han acabat les rondes de la partida.',
};

const names = (pids) => pids.map((p) => esc(PROFILE_LABEL[p] ?? p)).join(', ');

export function showEnd(stage, model, state) {
  const { result } = state.end;
  const { prioritized, forgotten } = priorities(model, state.log, Infinity, 3);
  const prevFocus = document.activeElement;
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `
    <div class="celebrate end" role="dialog" aria-modal="true" aria-labelledby="end-t">
      <div class="celebrate__card">
        <span class="celebrate__tier">${esc(state.tier)}</span>
        <h2 id="end-t">${TITLE[result] ?? TITLE.end}</h2>
        <p>${LEAD[result] ?? LEAD.end}</p>
        <dl class="end__stats">
          <div><dt>Convivència</dt><dd>${convivencia(state.profiles)}</dd></div>
          <div><dt>Influència</dt><dd>${state.influence}</dd></div>
          <div><dt>Decisions</dt><dd>${state.log.length}</dd></div>
        </dl>
        ${prioritized.length ? `<p class="end__groups">Hi han guanyat: <b>${names(prioritized)}</b></p>` : ''}
        ${forgotten.length ? `<p class="end__groups">Hi han perdut: <b>${names(forgotten)}</b></p>` : ''}
        <div class="end__actions">
          <button class="btn-primary celebrate__btn" data-again>Tornar a començar</button>
          <button class="end__map" type="button" data-map>Veure el mapa</button>
        </div>
      </div>
    </div>`;
  stage.append(ov);
  const close = () => {
    ov.classList.add('overlay--leaving');
    setTimeout(() => { ov.remove(); prevFocus?.focus?.(); }, 300);
  };
  ov.querySelector('[data-again]').addEventListener('click', () => location.reload());
  ov.querySelector('[data-map]').addEventListener('click', close, { once: true });
  ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  ov.querySelector('[data-again]').focus();
}
