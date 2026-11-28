// Left panel: brand, one action list across all tiers (grouped by theme, blocked
// ones greyed with their unlock requirement), optional tier filter chips, param
// slider, zone and "Decideix aquí".
import { ICON } from './icons.js';
import { themeCatalog, blockedText, paramInfo } from './actionCatalog.js';
import { themeById } from '../data.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);

// Optional tier filter (null = all tiers).
let filterTier = null;

export function renderDecisionPanel(el, props) {
  const { model, state, selectedDecision, selectedZone, paramValue, busy, onPick, onParam, onDecide } = props;
  const decision = selectedDecision ? model.decisionsById[selectedDecision] : null;
  const zone = selectedZone ? model.zonesById[selectedZone] : null;
  const ready = Boolean(decision && zone && !busy);
  const hint = !decision ? 'Tria una acció de la llista.'
    : !zone ? 'Ara fes clic a una zona del mapa.' : '';
  const scroll = el.querySelector('.decisions')?.scrollTop ?? 0;
  const groups = themeCatalog(model, state, { themes: themeById, tier: filterTier });
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const open = groups.reduce((n, g) => n + g.items.filter((i) => !i.blocked).length, 0);
  const p = paramInfo(decision?.param);

  el.innerHTML = `
    <header class="brand"><h1>Nexus <span>Lleida</span></h1><span class="brand__turn">Torn ${state.turn}</span></header>
    <div class="decisions-head"><h2>Accions</h2><p>${open} de ${total} disponibles</p></div>
    <div class="tier-chips" role="group" aria-label="Filtra per nivell"></div>
    <div class="decisions" role="listbox" aria-label="Accions"></div>
    <div class="confirm">
      ${p ? `<label class="param">
        <span class="param__head"><span>${esc(p.label)}</span><b class="param__val">${paramValue}${esc(p.unit)}</b></span>
        <input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${paramValue}" ${busy ? 'disabled' : ''}>
        <span class="param__ends"><span>${p.min}${esc(p.unit)}</span><span>${p.max}${esc(p.unit)}</span></span>
      </label>` : ''}
      <p class="zone-pick${zone ? '' : ' zone-pick--empty'}">${ICON.pin}${zone ? `<span><b>${esc(zone.id)} · ${esc(zone.name)}</b></span>` : `<span>${hint || 'Fes clic a una zona del mapa.'}</span>`}</p>
      <button class="btn-primary decide" ${ready ? '' : 'disabled'}>${ICON.stamp}Decideix aquí</button>
      <p class="confirm__note">${ready ? 'Un cop decidit, no es pot desfer.' : busy ? 'Escoltant el veïnat…' : '&nbsp;'}</p>
      <div class="last" aria-live="polite"></div>
    </div>`;

  const chips = el.querySelector('.tier-chips');
  for (const t of [null, ...model.tierOrder]) {
    const on = t === filterTier;
    const locked = t && !state.unlocked.includes(t);
    const chip = document.createElement('button');
    chip.className = `tier-chip${on ? ' tier-chip--on' : ''}${locked ? ' tier-chip--locked' : ''}`;
    chip.setAttribute('aria-pressed', String(on));
    chip.innerHTML = t ? `${locked ? ICON.lock : ''}${t}` : 'Tots';
    chip.addEventListener('click', () => { filterTier = on ? null : t; renderDecisionPanel(el, props); });
    chips.append(chip);
  }

  const list = el.querySelector('.decisions');
  for (const g of groups) {
    const head = document.createElement('h3');
    head.className = 'decisions-group';
    head.textContent = g.name;
    list.append(head);
    for (const { decision: d, blocked } of g.items) {
      const on = d.id === selectedDecision;
      const card = document.createElement('button');
      card.className = `decision${on ? ' decision--on' : ''}${blocked ? ' decision--blocked' : ''}`;
      card.setAttribute('role', 'option');
      card.setAttribute('aria-selected', String(on));
      if (blocked) card.setAttribute('aria-disabled', 'true');
      const tags = [
        `<span class="tier-tag">${d.tier}</span>`,
        d.kind === 'debat' ? '<span class="kind-tag">Debat</span>' : '',
        d.param ? `<span class="kind-tag">${esc(paramInfo(d.param).label)}</span>` : '',
      ].join('');
      card.innerHTML = `<span class="decision__meta">${tags}</span>
        <span class="decision__title">${esc(d.title)}</span>
        ${blocked ? `<span class="decision__lock">${ICON.lock}${esc(blockedText(model, state, d, blocked))}</span>` : ''}`;
      if (!blocked) card.addEventListener('click', () => onPick(d.id));
      list.append(card);
    }
  }
  list.scrollTop = scroll;

  const range = el.querySelector('.param input');
  if (range) {
    const out = el.querySelector('.param__val');
    range.addEventListener('input', () => {
      out.textContent = `${range.value}${p.unit}`;
      onParam(Number(range.value));
    });
  }
  el.querySelector('.decide').addEventListener('click', onDecide);

  const r = state.lastResult;
  if (r) {
    el.querySelector('.last').innerHTML = `Última: <b>${esc(model.decisionsById[r.decisionId].title)}</b> a ${esc(r.zoneId)} · ciutat ${sign(Math.round(r.cityDelta))} · influència ${sign(r.influenceGain)}`;
  }
}
