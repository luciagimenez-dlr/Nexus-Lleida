// Decision view: ± bars with expected mark, zone heatmap, code-made explanation,
// voices and the on-demand "Què es diu a la ciutat" summary.
import { expectedDelta, zoneHeat } from '../engine/opinion.js';
import { explainDecision } from '../engine/explain.js';
import { ICON } from './icons.js';
import { personaOf, PROFILE_LABEL } from './avatars.js';
import { zonesGeojson } from '../data.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
const POS = '#1d6a85';
const NEG = '#a9502b';

function barsSvg(model, entry) {
  const d = model.decisionsById[entry.decisionId];
  const S = model.tiers[d.tier].S;
  const W = 560, label = 190, val = 44, row = 24;
  const half = (W - label - val) / 2, mid = label + half;
  const x = (v) => mid + (v / S) * half;
  const rows = entry.samples.map((s, i) => {
    const p = model.profiles[i];
    const y = 8 + i * row;
    const adj = entry.adjust[s.pid];
    const fin = s.delta + adj;
    const exp = expectedDelta(model, d, s.pid);
    const bar = (a, b, cls, color) => `<rect class="${cls}" x="${Math.min(x(a), x(b))}" y="${y}" width="${Math.max(1, Math.abs(x(b) - x(a)))}" height="14" rx="3" fill="${color}"/>`;
    return `
      <text x="${label - 10}" y="${y + 11}" text-anchor="end" class="dv-l">${esc(personaOf(p).name)} · ${esc(PROFILE_LABEL[p.id] ?? p.short)}</text>
      ${bar(0, s.delta, 'dv-b', s.delta >= 0 ? POS : NEG)}
      ${adj ? bar(s.delta, fin, 'dv-a', adj >= 0 ? POS : NEG) : ''}
      <line x1="${x(exp)}" x2="${x(exp)}" y1="${y - 2}" y2="${y + 16}" class="dv-exp"><title>Esperat ${sign(exp)}</title></line>
      <text x="${W - 2}" y="${y + 11}" text-anchor="end" class="dv-v">${sign(fin)}</text>`;
  }).join('');
  const h = 12 * row + 12;
  return `<svg viewBox="0 0 ${W} ${h}" class="dv-chart" role="img" aria-label="Impacte per perfil">
    <line x1="${mid}" x2="${mid}" y1="2" y2="${h - 2}" class="dv-axis"/>
    ${rows}</svg>
    <p class="dv-legend"><span class="sw" style="background:${POS}"></span>a favor <span class="sw" style="background:${NEG}"></span>en contra <span class="sw sw--adj"></span>ajust d'opinió <span class="sw sw--exp"></span>valor esperat · escala ±${S}</p>`;
}

// Mini map of the drawn zones, each tinted by its delta for this decision.
function heatSvg(model, entry) {
  const heat = zoneHeat(model, entry);
  const max = Math.max(1, ...Object.values(heat).map(Math.abs));
  const feats = zonesGeojson.features.filter((f) => heat[f.properties.id] != null);
  const ring = (f) => (f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates[0][0] : f.geometry.coordinates[0]);
  const pts = feats.flatMap(ring);
  const lons = pts.map((p) => p[0]), lats = pts.map((p) => p[1]);
  const [minLon, maxLon, minLat, maxLat] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
  const k = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
  const W = 300, pad = 8;
  const sc = (W - 2 * pad) / ((maxLon - minLon) * k);
  const H = Math.round((maxLat - minLat) * sc + 2 * pad);
  const px = ([lon, lat]) => [pad + (lon - minLon) * k * sc, pad + (maxLat - lat) * sc];
  const shapes = feats.map((f) => {
    const id = f.properties.id;
    const v = heat[id];
    const xy = ring(f).map(px);
    const cx = xy.reduce((a, p) => a + p[0], 0) / xy.length, cy = xy.reduce((a, p) => a + p[1], 0) / xy.length;
    const target = id === entry.zoneId;
    return `<g><path d="M${xy.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}Z" fill="${v >= 0 ? POS : NEG}"
      fill-opacity="${(0.12 + 0.78 * Math.abs(v) / max).toFixed(2)}" stroke="${target ? '#2b2420' : '#fffbf5'}" stroke-width="${target ? 2.5 : 1.5}">
      <title>${id} · ${esc(f.properties.name)}: ${sign(Math.round(v * 10) / 10)}</title></path>
      <text x="${cx.toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="middle" class="dv-z">${sign(Math.round(v))}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="dv-heat" role="img" aria-label="Impacte per zona">${shapes}</svg>`;
}

export function renderDecisionView(el, { model, entry, city, onClose, onCity }) {
  if (!entry) {
    el.hidden = true; el.innerHTML = ''; delete el.dataset.turn; return;
  }
  const opening = el.dataset.turn !== String(entry.turn);
  const d = model.decisionsById[entry.decisionId];
  const zone = model.zonesById[entry.zoneId];
  const steps = explainDecision(model, entry);
  el.hidden = false;
  el.innerHTML = `
    <header class="dv-head">
      <div><span class="decision__meta"><span class="tier-tag">${d.tier}</span>Torn ${entry.turn} · ${esc(model.sectors[d.sector]?.n ?? d.sector)} · ${zone.id} ${esc(zone.name)}</span>
      <h2 id="dv-title">${esc(d.title)}</h2></div>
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
        <div class="reaction__who">${v.name ? `<b>${esc(v.name)}</b> · ` : ''}${esc(PROFILE_LABEL[v.pid] ?? v.pid)}${v.tag ? ` · ${esc(String(v.tag).replace(/_/g, ' '))}` : ''}${v.round ? ` · ronda ${v.round}${v.adj ? ` · ajust ${sign(v.adj)}` : ''}` : ''}</div>
        <div class="reaction__txt">«${esc(v.txt)}»</div></div>`).join('') || '<p class="muted">Encara cap veu.</p>'}
    </section>
    <section class="dv-city">
      ${city ? `<h3>Què es diu a la ciutat${city.loading ? '…' : ''}</h3>${(city.lines ?? []).map((l) => `<p>${esc(l)}</p>`).join('')}`
        : '<button class="btn-primary dv-city-btn">Què es diu a la ciutat</button>'}
    </section>`;
  el.querySelector('.dv-close').addEventListener('click', onClose);
  el.querySelector('.dv-city-btn')?.addEventListener('click', onCity);
  el.onkeydown = (e) => { if (e.key === 'Escape') onClose(); };
  if (opening) {
    el.dataset.turn = String(entry.turn);
    el.scrollTop = 0;
    el.querySelector('.dv-close').focus();
  }
}

export function renderBell(el, count, onClick) {
  el.innerHTML = `${ICON.bell}${count ? `<span class="bell__count" aria-hidden="true">${count}</span>` : ''}`;
  el.title = count ? `${count} veus noves` : 'Sense veus noves';
  el.setAttribute('aria-label', el.title);
  el.onclick = onClick;
}
