// Right panel: the 12 profiles with face, satisfaction bar and mood word.
import { SAT_MAX } from '../engine/model.js';
import { satColor, satLevel, MOOD_LABEL } from './satColor.js';
import { avatarHtml, personaOf, PROFILE_LABEL } from './avatars.js';

let last = {};

export function renderBars(el, model, state) {
  el.innerHTML = `
    <div class="profiles-head"><h2>El veïnat</h2><p>satisfacció 0–1000</p></div>
    <ul class="profiles" role="list"></ul>`;
  const list = el.querySelector('.profiles');
  for (const p of model.profiles) {
    const v = Math.round(state.profiles[p.id]);
    const level = satLevel(v);
    const { name, age } = personaOf(p);
    const changed = last[p.id] != null && last[p.id] !== v;
    const row = document.createElement('li');
    row.className = `profile profile--${level}${changed ? ' profile--bump' : ''}`;
    row.title = `${p.persona} · ${p.zone}`;
    row.innerHTML = `
      ${avatarHtml(p.id, v)}
      <span class="profile__name"><b>${name}</b>${age ? `, ${age}` : ''} <span>· ${PROFILE_LABEL[p.id] ?? p.short}</span></span>
      <span class="profile__val">${v}${MOOD_LABEL[level] ? `<span class="profile__mood">${MOOD_LABEL[level]}</span>` : ''}</span>
      <span class="profile__track" role="meter" aria-valuemin="0" aria-valuemax="${SAT_MAX}" aria-valuenow="${v}"
        aria-label="Satisfacció de ${name}"><span class="profile__fill" style="display:block;width:${(last[p.id] ?? v) / SAT_MAX * 100}%;background:${satColor(v)}"></span></span>`;
    list.append(row);
    const fill = row.querySelector('.profile__fill');
    if (changed) requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${(v / SAT_MAX) * 100}%`; }));
  }
  last = Object.fromEntries(model.profiles.map((p) => [p.id, Math.round(state.profiles[p.id])]));
}
