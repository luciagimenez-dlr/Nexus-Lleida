// Decision view: headline + AI summary, one card per affected group explaining why
// (verdict, need, reason, engine factors), who is not affected, priorities, voices,
// and a collapsible "Com s'ha calculat" with the bars and the engine steps.
import { finalDelta } from '../engine/opinion.js';
import { explainGroups } from '../engine/why.js';
import { indicatorDeltas } from '../engine/indicators.js';
import { explainDecision } from '../engine/explain.js';
import { avatarHtml } from './avatars.js';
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

// One card per affected group: verdict, the need it touches, why, and the engine factors.
function groupCard(r, state, chatPid) {
  const cls = r.delta > 0 ? 'pos' : r.delta < 0 ? 'neg' : 'zero';
  return `<article class="gcard gcard--${cls}" data-pid="${r.pid}">
    ${avatarHtml(r.pid, state.profiles[r.pid])}
    <div class="gcard__body">
      <div class="gcard__top"><b class="gcard__who">${esc(label(r.pid))}</b>
        <span class="verdict verdict--${cls}">${esc(r.verdictText)} <b>${sign(r.delta)}</b></span>${r.adj ? ` ${chip(r.adj)}` : ''}</div>
      ${r.need ? `<p class="gcard__need">Li importa: <b>${esc(r.need)}</b></p>` : ''}
      <p class="gcard__why">${esc(r.why)}${r.ai ? ' <span class="ai-tag" title="Explicació escrita per IA">IA</span>' : ''}</p>
      <p class="gcard__factors">${r.factors.map((f) => esc(f.text)).join(' · ')}${r.surprise ? ` · <span class="gcard__surprise">${esc(r.surprise.text)}</span>` : ''}</p>
      ${r.pid === chatPid ? '<div class="gcard__chat"></div>' : ''}
    </div></article>`;
}

function stepsHtml(model, entry) {
  return explainDecision(model, entry).map((st) => `<p class="dv-step"><b>${esc(st.title)}</b></p>
    <ul>${st.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`).join('');
}

const chip = (adj) => `<span class="chip chip--${adj > 0 ? 'pos' : 'neg'}">${sign(adj)}</span>`;
const groupList = (ids) => ids.map((p) => esc(PROFILE_LABEL[p] ?? p)).join(', ');

const label = (pid) => PROFILE_LABEL[pid] ?? pid;
// cityTalk marks its local fallback so the IA tag is only shown on AI text.
const offlineLines = (city) => city?.source === 'fallback';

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
  const rows = explainGroups(model, entry);
  const aff = rows.filter((r) => r.affected);
  const off = rows.filter((r) => !r.affected);
  const chatPid = onChat ? [...entry.samples].sort((x, y) => x.delta - y.delta)[0].pid : null;
  el.innerHTML = `
    <header class="dv-head">
      <div><span class="decision__meta"><span class="tier-tag">${d.tier}</span>Torn ${entry.turn} · ${esc(sectorName(model, d.sector))} · ${zone.id} ${esc(zone.name)}</span>
      <h2 id="dv-title">${esc(d.title)}</h2>
      <p class="dv-headline">${esc(headline(entry, label))}${updated ? ' <span class="dv-updated">nota actualitzada</span>' : ''}</p></div>
      <button class="dv-close" aria-label="Tancar">${ICON.close}</button>
    </header>
    <p class="dv-ind">${indicatorDeltas(entry).map((i) => `<span class="ind ind--${i.delta > 0 ? 'pos' : i.delta < 0 ? 'neg' : 'zero'}">${esc(i.name)} <b>${sign(i.delta)}</b></span>`).join('')}</p>
    <section class="dv-city"><h3>Què ha passat${city?.loading ? '…' : ''}${city?.lines?.length && !offlineLines(city) ? ' <span class="ai-tag">IA</span>' : ''}</h3>
      ${(city?.lines ?? []).map((l) => `<p>${esc(l)}</p>`).join('')}</section>
    <section><h3>Com ho viu cada grup</h3>
      <div class="gcards">${aff.map((r) => groupCard(r, state, chatPid)).join('') || '<p class="muted">Cap grup no ho nota.</p>'}</div>
      ${off.length ? `<p class="dv-off-line">No els afecta: ${groupList(off.map((r) => r.pid))}.</p>` : ''}
      <p class="dv-prio">${pr.prioritized.length ? `Fins ara prioritzes <b>${groupList(pr.prioritized)}</b>.` : 'Encara no prioritzes cap grup.'}
      ${pr.forgotten.length ? ` Oblides <b>${groupList(pr.forgotten)}</b>.` : ' No oblides ningú.'}</p></section>
    <section><h3>Registre de veus (${entry.voices.length})</h3>
      ${entry.voices.map((v) => `<div class="reaction${v.round ? ' reaction--round' : ''}">
        <div class="reaction__who">${esc(label(v.pid))}${v.tag ? ` · ${esc(String(v.tag).replace(/_/g, ' '))}` : ''}${v.round ? ` · ronda ${v.round}` : ''}${v.adj ? ` ${chip(v.adj)}` : ''}</div>
        <div class="reaction__txt">«${esc(v.txt)}»</div></div>`).join('') || '<p class="muted">Encara cap veu.</p>'}
    </section>
    <details class="dv-calc"><summary>Com s'ha calculat</summary>
      <p class="dv-legend">Els números els calcula el motor del joc (no la IA). Ciutat ${sign(Math.round(entry.cityDelta))} · Influència ${sign(entry.influenceGain)}</p>
      ${barsSvg(model, entry)}
      ${stepsHtml(model, entry)}
    </details>`;
  el.querySelector('.dv-close').addEventListener('click', onClose);
  if (onChat) el.querySelector('.gcard__chat')?.append(chatButton(onChat));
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
