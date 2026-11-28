// Decision view: ± bars with expected mark, zone heatmap, code-made explanation,
// voices and the on-demand "Què es diu a la ciutat" summary.
import { expectedDelta, zoneHeat } from '../engine/opinion.js';
import { explainDecision } from '../engine/explain.js';
import { ICON } from './icons.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
const POS = '#1d6a85';
const NEG = '#a9502b';

function barsSvg(model, entry) {
  const d = model.decisionsById[entry.decisionId];
  const S = model.tiers[d.tier].S;
  const W = 440, label = 120, mid = label + (W - label - 40) / 2, half = (W - label - 40) / 2, row = 20;
  const x = (v) => mid + (v / S) * half;
  const rows = entry.samples.map((s, i) => {
    const p = model.profiles[i];
    const y = 10 + i * row;
    const adj = entry.adjust[s.pid];
    const fin = s.delta + adj;
    const exp = expectedDelta(model, d, s.pid);
    const bar = (a, b, cls, color) => `<rect class="${cls}" x="${Math.min(x(a), x(b))}" y="${y}" width="${Math.max(1, Math.abs(x(b) - x(a)))}" height="12" fill="${color}"/>`;
    return `
      <text x="${label - 6}" y="${y + 10}" text-anchor="end" class="dv-l">${p.id} ${esc(p.short)}</text>
      ${bar(0, s.delta, 'dv-b', s.delta >= 0 ? POS : NEG)}
      ${adj ? bar(s.delta, fin, 'dv-a', adj >= 0 ? POS : NEG) : ''}
      <line x1="${x(exp)}" x2="${x(exp)}" y1="${y - 2}" y2="${y + 14}" class="dv-exp"><title>Esperat ${sign(exp)}</title></line>
      <text x="${W - 2}" y="${y + 10}" text-anchor="end" class="dv-v">${sign(fin)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${12 * row + 16}" class="dv-chart" role="img" aria-label="Delta per perfil">
    <line x1="${mid}" x2="${mid}" y1="4" y2="${12 * row + 12}" class="dv-axis"/>
    ${rows}</svg>
    <p class="dv-legend"><span class="sw" style="background:${POS}"></span>delta · <span class="sw sw--adj"></span>ajust d'opinió · <span class="sw sw--exp"></span>valor esperat · escala ±${S}</p>`;
}

function heatSvg(model, entry) {
  const heat = zoneHeat(model, entry);
  const max = Math.max(1, ...Object.values(heat).map(Math.abs));
  const maxPop = Math.max(...model.zones.map((z) => z.pop));
  const dots = model.zones.map((z) => {
    const v = heat[z.id];
    const a = 0.15 + 0.85 * Math.abs(v) / max;
    const r = 7 + 7 * Math.sqrt(z.pop / maxPop);
    const cx = 10 + z.xy[0] * 1.8, cy = 10 + (100 - z.xy[1]) * 1.1;
    const ring = z.id === entry.zoneId ? ' class="dv-target"' : '';
    return `<g${ring}><circle cx="${cx}" cy="${cy}" r="${r}" fill="${v >= 0 ? POS : NEG}" fill-opacity="${a.toFixed(2)}" stroke="#2b2420" stroke-width="${z.id === entry.zoneId ? 2 : 0.5}">
      <title>${z.id} · ${esc(z.name)}: ${sign(Math.round(v * 10) / 10)}</title></circle>
      <text x="${cx}" y="${cy + r + 10}" text-anchor="middle" class="dv-l">${z.id} ${sign(Math.round(v))}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 200 135" class="dv-heat" role="img" aria-label="Delta per zona">${dots}</svg>`;
}

export function renderDecisionView(el, { model, entry, city, onClose, onCity }) {
  if (!entry) { el.hidden = true; el.innerHTML = ''; return; }
  const d = model.decisionsById[entry.decisionId];
  const zone = model.zonesById[entry.zoneId];
  const steps = explainDecision(model, entry);
  el.hidden = false;
  el.innerHTML = `
    <header class="dv-head">
      <div><span class="decision__meta"><span class="tier-tag">${d.tier}</span>Torn ${entry.turn} · ${esc(model.sectors[d.sector]?.n ?? d.sector)} · ${zone.id} ${esc(zone.name)}</span>
      <h2>${esc(d.title)}</h2></div>
      <button class="dv-close" aria-label="Tancar">${ICON.close}</button>
    </header>
    <div class="dv-grid">
      <section><h3>Impacte per perfil</h3>${barsSvg(model, entry)}</section>
      <section><h3>Mapa de calor per zona</h3>${heatSvg(model, entry)}
        <p class="dv-legend">Ciutat ${sign(Math.round(entry.cityDelta))} · Influència ${sign(entry.influenceGain)}</p></section>
    </div>
    <section><h3>Com s'ha calculat</h3>
      ${steps.map((s) => `<details${s.title.startsWith('5') ? ' open' : ''}><summary>${esc(s.title)}</summary><ul>${s.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></details>`).join('')}
    </section>
    <section><h3>Veus rebudes (${entry.voices.length})</h3>
      ${entry.voices.map((v) => `<div class="reaction${v.round ? ' reaction--round' : ''}">
        <div class="reaction__who">${v.name ? `${esc(v.name)} · ` : ''}${v.pid} · ${esc(v.tag ?? '')}${v.round ? ` · ronda ${v.round}${v.adj ? ` · ajust ${sign(v.adj)}` : ''}` : ''}</div>
        <div class="reaction__txt">«${esc(v.txt)}»</div></div>`).join('') || '<p class="muted">Encara cap veu.</p>'}
    </section>
    <section class="dv-city">
      ${city ? `<h3>Què es diu a la ciutat${city.loading ? '…' : ''}</h3>${(city.lines ?? []).map((l) => `<p>${esc(l)}</p>`).join('')}`
        : '<button class="btn-primary dv-city-btn">Què es diu a la ciutat</button>'}
    </section>`;
  el.querySelector('.dv-close').addEventListener('click', onClose);
  el.querySelector('.dv-city-btn')?.addEventListener('click', onCity);
}

export function renderBell(el, count, onClick) {
  el.innerHTML = `${ICON.bell}${count ? `<span class="bell__count" aria-hidden="true">${count}</span>` : ''}`;
  el.title = count ? `${count} veus noves` : 'Sense veus noves';
  el.setAttribute('aria-label', el.title);
  el.onclick = onClick;
}
