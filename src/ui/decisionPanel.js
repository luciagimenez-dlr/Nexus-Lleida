// Left panel: brand, full action catalog of a tier (grouped by sector, blocked ones
// greyed with their unlock requirement), param slider, zone and "Decideix aquí".
import { ICON } from './icons.js';
import { tierCatalog, blockedText, paramInfo } from './actionCatalog.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);

// Tier being browsed; follows the player's tier when it changes.
let viewTier = null;
let seenTier = null;

export function renderDecisionPanel(el, props) {
  const { model, state, selectedDecision, selectedZone, paramValue, busy, onPick, onParam, onDecide } = props;
  if (state.tier !== seenTier) { viewTier = state.tier; seenTier = state.tier; }
  const decision = selectedDecision ? model.decisionsById[selectedDecision] : null;
  const zone = selectedZone ? model.zonesById[selectedZone] : null;
  const ready = Boolean(decision && zone && !busy);
  const hint = !decision ? 'Tria una acció de la llista.'
    : !zone ? 'Ara fes clic a una zona del mapa.' : '';
  const scroll = el.querySelector('.decisions')?.scrollTop ?? 0;
  const groups = tierCatalog(model, state, viewTier);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const open = groups.reduce((n, g) => n + g.items.filter((i) => !i.blocked).length, 0);
  const p = paramInfo(decision?.param);

  el.innerHTML = `
    <header class="brand"><h1>Nexus <span>Lleida</span></h1><span class="brand__turn">Torn ${state.turn}</span></header>
    <div class="decisions-head"><h2>Accions</h2><p>${open} de ${total} disponibles</p></div>
    <div class="tier-tabs" role="tablist" aria-label="Nivell"></div>
    <div class="decisions" role="listbox" aria-label="Accions del nivell ${esc(viewTier)}"></div>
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

  const tabs = el.querySelector('.tier-tabs');
  for (const t of model.tierOrder) {
    const locked = !state.unlocked.includes(t);
    const tab = document.createElement('button');
    tab.className = `tier-tab${t === viewTier ? ' tier-tab--on' : ''}${locked ? ' tier-tab--locked' : ''}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(t === viewTier));
    tab.title = locked ? `Es desbloqueja amb ${model.tiers[t].unlock} d'influència` : `Nivell ${t}`;
    tab.innerHTML = `${locked ? ICON.lock : ''}${t}`;
    tab.addEventListener('click', () => { viewTier = t; renderDecisionPanel(el, props); });
    tabs.append(tab);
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
