// Right panel: 12 profile satisfaction bars.
import { SAT_MAX } from '../engine/model.js';
import { satColor, satLevel } from './satColor.js';

export function renderBars(el, model, state) {
  el.innerHTML = '<h2>Satisfacció</h2>';
  for (const p of model.profiles) {
    const v = Math.round(state.profiles[p.id]);
    const row = document.createElement('div');
    row.className = `bar bar--${satLevel(v)}`;
    row.title = `${p.persona} · ${p.zone}`;
    row.innerHTML = `
      <div class="bar__label"><span>${p.id} · ${p.short}</span><span>${v}</span></div>
      <div class="bar__track"><div class="bar__fill" style="width:${(v / SAT_MAX) * 100}%;background:${satColor(v)}"></div></div>`;
    el.append(row);
  }
}
