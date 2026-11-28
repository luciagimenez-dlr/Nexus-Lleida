// Left panel: brand, offered decisions, chosen zone and the irreversible "Decideix aquí".
import { ICON } from './icons.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);

export function renderDecisionPanel(el, { model, state, offer, selectedDecision, selectedZone, busy, onPick, onDecide }) {
  const zone = selectedZone ? model.zonesById[selectedZone] : null;
  const ready = Boolean(selectedDecision && zone && !busy);
  const hint = !selectedDecision ? 'Tria una decisió de la llista.'
    : !zone ? 'Ara fes clic a una zona del mapa.' : '';
  const scroll = el.querySelector('.decisions')?.scrollTop ?? 0;

  el.innerHTML = `
    <header class="brand"><h1>Nexus <span>Lleida</span></h1><span class="brand__turn">Torn ${state.turn}</span></header>
    <div class="decisions-head"><h2>Decisions</h2><p>${offer.length} disponibles</p></div>
    <div class="decisions" role="listbox" aria-label="Decisions disponibles"></div>
    <div class="confirm">
      <p class="zone-pick${zone ? '' : ' zone-pick--empty'}">${ICON.pin}${zone ? `<span><b>${esc(zone.id)} · ${esc(zone.name)}</b></span>` : `<span>${hint || 'Fes clic a una zona del mapa.'}</span>`}</p>
      <button class="btn-primary decide" ${ready ? '' : 'disabled'}>${ICON.stamp}Decideix aquí</button>
      <p class="confirm__note">${ready ? 'Un cop decidit, no es pot desfer.' : hint || '&nbsp;'}</p>
      <div class="last" aria-live="polite"></div>
    </div>`;

  const list = el.querySelector('.decisions');
  for (const d of offer) {
    const on = d.id === selectedDecision;
    const card = document.createElement('button');
    card.className = `decision${on ? ' decision--on' : ''}`;
    card.setAttribute('role', 'option');
    card.setAttribute('aria-selected', String(on));
    card.innerHTML = `<span class="decision__meta"><span class="tier-tag">${d.tier}</span>${esc(model.sectors[d.sector]?.n ?? d.sector)}</span>
      <span class="decision__title">${esc(d.title)}</span>`;
    card.addEventListener('click', () => onPick(d.id));
    list.append(card);
  }
  list.scrollTop = scroll;
  el.querySelector('.decide').addEventListener('click', onDecide);

  const r = state.lastResult;
  if (r) {
    el.querySelector('.last').innerHTML = `Última: <b>${esc(model.decisionsById[r.decisionId].title)}</b> a ${esc(r.zoneId)} · ciutat ${sign(Math.round(r.cityDelta))} · influència ${sign(r.influenceGain)}`;
  }
}
