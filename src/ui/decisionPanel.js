// Left panel: offered decisions, selected zone and the "Decidir aquí" button.
export function renderDecisionPanel(el, { model, state, offer, selectedDecision, selectedZone, onPick, onDecide }) {
  const zone = selectedZone ? model.zonesById[selectedZone] : null;
  el.innerHTML = `
    <h2>Decisions · ${state.tier}</h2>
    <p class="hud">Torn ${state.turn} · Influència ${state.influence} · ${state.unlocked.join(' ')}</p>
    <div class="decisions"></div>
    <p class="zone-pick">${zone ? `Zona: <b>${zone.id} · ${zone.name}</b>` : 'Fes clic a una zona del mapa'}</p>
    <button class="decide" ${selectedDecision && zone ? '' : 'disabled'}>Decidir aquí</button>
    <div class="result"></div>`;

  const list = el.querySelector('.decisions');
  for (const d of offer) {
    const card = document.createElement('button');
    card.className = `decision${d.id === selectedDecision ? ' decision--on' : ''}`;
    card.innerHTML = `<span class="decision__meta">${d.tier} · ${model.sectors[d.sector]?.n ?? d.sector}</span>${d.title}`;
    card.addEventListener('click', () => onPick(d.id));
    list.append(card);
  }
  el.querySelector('.decide').addEventListener('click', onDecide);

  const r = state.lastResult;
  if (r) {
    const sign = (n) => (n >= 0 ? `+${n}` : `${n}`);
    el.querySelector('.result').innerHTML = `
      <h3>Última decisió</h3>
      <p>${model.decisionsById[r.decisionId].title} → ${r.zoneId}</p>
      <p>Ciutat ${sign(Math.round(r.cityDelta))} · Influència ${sign(r.influenceGain)}</p>
      ${r.newlyUnlocked.length ? `<p class="unlock">Desbloquejat: ${r.newlyUnlocked.join(', ')}</p>` : ''}`;
  }
}
