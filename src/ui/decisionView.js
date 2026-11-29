// Decision view: one-sentence headline, a single diverging chart by group,
// prioritized/forgotten groups (code), 2-sentence AI explanation, voices with +/- chips.
import { finalDelta, zoneProfileGrid } from '../engine/opinion.js';
import { PROFILE_IDS } from '../engine/model.js';
import { groupRows, headline, priorities } from '../engine/summary.js';
import { ICON } from './icons.js';
import { chatButton } from './chat.js';
import { PROFILE_LABEL } from './avatars.js';
import { sectorName } from './actionCatalog.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
const POS = '#1d6a85';
const NEG = '#a9502b';

// Single diverging bar chart: one row per group, sorted by final delta.
function barsSvg(model, entry) {
  const d = model.decisionsById[entry.decisionId];
  const S = Math.max(model.tiers[d.tier].S, ...entry.samples.map((s) => Math.abs(finalDelta(entry, s.pid))));
  const W = 560, label = 170, val = 44, row = 26;
  const half = (W - label - val) / 2, mid = label + half;
  const x = (v) => mid + (v / S) * half;
  const rows = groupRows(entry).map((r, i) => {
    const y = 8 + i * row;
    const bar = (a, b, cls, color) => `<rect class="${cls}" x="${Math.min(x(a), x(b))}" y="${y}" width="${Math.max(1, Math.abs(x(b) - x(a)))}" height="16" rx="3" fill="${color}"/>`;
    const name = esc(PROFILE_LABEL[r.pid] ?? r.pid);
    if (!r.affected) {
      return `<text x="${label - 10}" y="${y + 12}" text-anchor="end" class="dv-l dv-l--off">${name}</text>
        <text x="${mid + 8}" y="${y + 12}" class="dv-off">no afectat</text>`;
    }
    return `
      <text x="${label - 10}" y="${y + 12}" text-anchor="end" class="dv-l">${name}</text>
      ${bar(0, r.delta, 'dv-b', r.delta >= 0 ? POS : NEG)}
      ${r.adj ? bar(r.delta, r.final, 'dv-a', r.adj >= 0 ? POS : NEG) : ''}
      <text x="${W - 2}" y="${y + 12}" text-anchor="end" class="dv-v">${sign(r.final)}</text>`;
  }).join('');
  const h = 12 * row + 12;
  return `<svg viewBox="0 0 ${W} ${h}" class="dv-chart" role="img" aria-label="Qui hi guanya i qui hi perd, per grup">
    <line x1="${mid}" x2="${mid}" y1="2" y2="${h - 2}" class="dv-axis"/>
    ${rows}</svg>
    <p class="dv-legend"><span class="sw" style="background:${POS}"></span>hi guanya <span class="sw" style="background:${NEG}"></span>hi perd <span class="sw sw--adj"></span>canvi per feedback</p>`;
}

// Heatmap: zones (rows) x groups (columns), cell = final delta of that group in that zone.
function heatmapSvg(model, entry) {
  const grid = zoneProfileGrid(model, entry);
  const max = Math.max(1, ...model.zones.flatMap((z) => PROFILE_IDS.map((p) => Math.abs(grid[z.id][p]))));
  const label = 150, cw = 34, ch = 24, top = 92;
  const W = label + PROFILE_IDS.length * cw, H = top + model.zones.length * ch + 4;
  const head = PROFILE_IDS.map((p, j) => {
    const x = label + j * cw + cw / 2;
    return `<text transform="translate(${x + 4} ${top - 6}) rotate(-55)" class="hm-h">${esc(PROFILE_LABEL[p] ?? p)}</text>`;
  }).join('');
  const rows = model.zones.map((z, i) => {
    const y = top + i * ch;
    const name = `${z.id} · ${z.name}`;
    const cells = PROFILE_IDS.map((p, j) => {
      const v = Math.round(grid[z.id][p]);
      const a = v ? 0.15 + 0.85 * Math.min(1, Math.abs(v) / max) : 0;
      return `<g><title>${esc(PROFILE_LABEL[p] ?? p)} a ${esc(z.name)}: ${sign(v)}</title>
        <rect x="${label + j * cw + 1}" y="${y + 1}" width="${cw - 2}" height="${ch - 2}" rx="3" class="hm-c" fill="${v >= 0 ? POS : NEG}" fill-opacity="${a.toFixed(2)}"/>
        ${v ? `<text x="${label + j * cw + cw / 2}" y="${y + ch / 2 + 4}" text-anchor="middle" class="hm-v${a > 0.55 ? ' hm-v--on' : ''}">${sign(v)}</text>` : ''}</g>`;
    }).join('');
    return `<text x="${label - 8}" y="${y + ch / 2 + 4}" text-anchor="end" class="dv-l${z.id === entry.zoneId ? ' hm-here' : ''}">${esc(name.length > 22 ? `${name.slice(0, 21)}…` : name)}</text>${cells}`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="dv-chart" role="img" aria-label="Mapa de calor de l'impacte per zona i grup">${head}${rows}</svg>
    <p class="dv-legend"><span class="sw" style="background:${POS}"></span>hi guanya <span class="sw" style="background:${NEG}"></span>hi perd · com més intens, més canvi · en negreta la zona on has actuat</p>`;
}

const chip = (adj) => `<span class="chip chip--${adj > 0 ? 'pos' : 'neg'}">${sign(adj)}</span>`;
const groupList = (ids) => ids.map((p) => esc(PROFILE_LABEL[p] ?? p)).join(', ');

const label = (pid) => PROFILE_LABEL[pid] ?? pid;

// onChat: set when a citizen chat is ready for this decision (button hidden otherwise).
export function renderDecisionView(el, { model, state, entry, city, onClose, onChat }) {
  if (!entry) {
    el.hidden = true; el.innerHTML = ''; delete el.dataset.turn; return;
  }
  const opening = el.dataset.turn !== String(entry.turn);
  const d = model.decisionsById[entry.decisionId];
  const zone = model.zonesById[entry.zoneId];
  const pr = priorities(model, state.log, entry.turn);
  const updated = Object.values(entry.adjust).some(Boolean);
  const hadFocus = !opening && el.contains(document.activeElement);
  const scroll = el.scrollTop;
  el.hidden = false;
  el.innerHTML = `
    <header class="dv-head">
      <div><span class="decision__meta"><span class="tier-tag">${d.tier}</span>Torn ${entry.turn} · ${esc(sectorName(model, d.sector))} · ${zone.id} ${esc(zone.name)}</span>
      <h2 id="dv-title">${esc(d.title)}</h2>
      <p class="dv-headline">${esc(headline(entry, label))}${updated ? ' <span class="dv-updated">nota actualitzada</span>' : ''}</p></div>
      <button class="dv-close" aria-label="Tancar">${ICON.close}</button>
    </header>
    <section><h3>Qui hi guanya i qui hi perd</h3>${barsSvg(model, entry)}
      <p class="dv-prio">${pr.prioritized.length ? `Fins ara prioritzes <b>${groupList(pr.prioritized)}</b>.` : 'Encara no prioritzes cap grup.'}
      ${pr.forgotten.length ? ` Oblides <b>${groupList(pr.forgotten)}</b>.` : ' No oblides ningú.'}</p>
      <p class="dv-legend">Ciutat ${sign(Math.round(entry.cityDelta))} · Influència ${sign(entry.influenceGain)}</p></section>
    <section class="dv-city"><h3>Què ha passat${city?.loading ? '…' : ''}</h3>
      ${(city?.lines ?? []).map((l) => `<p>${esc(l)}</p>`).join('')}</section>
    <section><h3>Registre de veus (${entry.voices.length})</h3>
      ${entry.voices.map((v) => `<div class="reaction${v.round ? ' reaction--round' : ''}">
        <div class="reaction__who">${esc(label(v.pid))}${v.tag ? ` · ${esc(String(v.tag).replace(/_/g, ' '))}` : ''}${v.round ? ` · ronda ${v.round}` : ''}${v.adj ? ` ${chip(v.adj)}` : ''}</div>
        <div class="reaction__txt">«${esc(v.txt)}»</div></div>`).join('') || '<p class="muted">Encara cap veu.</p>'}
    </section>
    <section><h3>Mapa de calor per zona i grup</h3>${heatmapSvg(model, entry)}</section>`;
  el.querySelector('.dv-close').addEventListener('click', onClose);
  if (onChat) el.querySelector('.dv-head > div').append(chatButton(onChat));
  el.onkeydown = (e) => { if (e.key === 'Escape') onClose(); };
  if (opening) {
    el.dataset.turn = String(entry.turn);
    el.scrollTop = 0;
    el.querySelector('.dv-close').focus();
  } else {
    el.scrollTop = scroll;
    if (hadFocus) el.querySelector('.dv-close').focus({ preventScroll: true });
  }
}

// Bell: unread feedback count, and a dot while opinions are still pending.
export function renderBell(el, { unread, pending }, onClick) {
  el.innerHTML = `${ICON.bell}${unread ? `<span class="bell__count" aria-hidden="true">${unread}</span>` : pending ? '<span class="bell__dot" aria-hidden="true"></span>' : ''}`;
  el.title = unread ? `${unread} veus noves: la nota pot haver canviat`
    : pending ? `${pending} decisions esperant feedback` : 'Sense feedback pendent';
  el.setAttribute('aria-label', el.title);
  el.onclick = onClick;
}

// Brief toast under the bell when a round changes a grade.
export function toastUpdated(stage, turns) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = `Nota actualitzada · torn ${turns.join(', ')}`;
  stage.append(t);
  setTimeout(() => t.remove(), 2600);
}
