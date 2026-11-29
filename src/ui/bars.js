// Right panel: city indicators, then the 12 profiles with face, satisfaction bar and
// mood word. Clicking a profile toggles the map lens on that group (onLens(pid|null)).
import { SAT_MAX } from '../engine/model.js';
import { satColor, satLevel, MOOD_LABEL } from './satColor.js';
import { avatarHtml, personaOf, PROFILE_LABEL } from './avatars.js';
import { indicatorValues } from '../engine/indicators.js';

let last = {};

export function renderBars(el, model, state, { lens = null, onLens } = {}) {
  el.innerHTML = `
    <ul class="indicators" aria-label="Indicadors de ciutat">${indicatorValues(state.profiles).map((i) => `
      <li class="indicator${i.id === 'convivencia' ? ' indicator--main' : ''}"${i.hint ? ` title="${i.hint}"` : ''}><span>${i.name}</span><b>${i.value}</b>
        <span class="profile__track" role="meter" aria-valuemin="0" aria-valuemax="${SAT_MAX}" aria-valuenow="${i.value}" aria-label="${i.name}">
          <span class="profile__fill" style="display:block;width:${(i.value / SAT_MAX) * 100}%;background:${satColor(i.value)}"></span></span></li>`).join('')}
    </ul>
    <div class="profiles-head profiles-head--stack"><h2>El veïnat</h2><p>Clica un grup per veure'l al mapa.</p></div>
    <ul class="profiles" role="list"></ul>`;
  const list = el.querySelector('.profiles');
  for (const p of model.profiles) {
    const v = Math.round(state.profiles[p.id]);
    const level = satLevel(v);
    const { name, age } = personaOf(p);
    const changed = last[p.id] != null && last[p.id] !== v;
    const row = document.createElement('li');
    row.className = `profile profile--${level}${changed ? ' profile--bump' : ''}${lens === p.id ? ' profile--lens' : ''}`;
    row.title = `${name}${age ? `, ${age}` : ''} · ${p.persona} · ${p.zone}`;
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.setAttribute('aria-pressed', String(lens === p.id));
    const toggle = () => onLens?.(lens === p.id ? null : p.id);
    row.addEventListener('click', toggle);
    row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    row.innerHTML = `
      ${avatarHtml(p.id, v)}
      <span class="profile__name"><b>${PROFILE_LABEL[p.id] ?? p.short}</b> <span>· ${name}</span></span>
      <span class="profile__val">${v}${MOOD_LABEL[level] ? `<span class="profile__mood">${MOOD_LABEL[level]}</span>` : ''}</span>
      <span class="profile__track" role="meter" aria-valuemin="0" aria-valuemax="${SAT_MAX}" aria-valuenow="${v}"
        aria-label="Satisfacció: ${PROFILE_LABEL[p.id] ?? p.short}"><span class="profile__fill" style="display:block;width:${(last[p.id] ?? v) / SAT_MAX * 100}%;background:${satColor(v)}"></span></span>`;
    list.append(row);
    const fill = row.querySelector('.profile__fill');
    if (changed) requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${(v / SAT_MAX) * 100}%`; }));
  }
  last = Object.fromEntries(model.profiles.map((p) => [p.id, Math.round(state.profiles[p.id])]));
}
