// Citizen reactions as speech bubbles anchored on the played zone.
import { avatarHtml, PROFILE_LABEL } from './avatars.js';
import { ICON } from './icons.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
const deltaCls = (n) => (n > 0 ? 'delta--pos' : n < 0 ? 'delta--neg' : 'delta--zero');

export function bubblesHtml(state, reactions) {
  const items = reactions.map((r, k) => `
    <button class="bubble" data-open style="animation-delay:${k * 180}ms" aria-label="${esc(PROFILE_LABEL[r.pid] ?? r.pid)}: ${esc(r.txt)}">
      ${avatarHtml(r.pid, state.profiles[r.pid])}
      <span>
        <span class="bubble__who"><span><b>${esc(PROFILE_LABEL[r.pid] ?? r.pid)}</b> <span class="bubble__name">${esc(r.citizen.name)}${r.citizen.age ? `, ${r.citizen.age}` : ''}</span>${r.source === 'ai' ? ' <span class="ai-tag" title="Text escrit per IA">IA</span>' : ''}</span>
          <span class="delta ${deltaCls(r.delta)}">${sign(r.delta)}</span></span>
        <span class="bubble__txt">«${esc(r.txt)}»</span>
      </span>
    </button>`).join('');
  const close = `<button class="bubbles__close" data-close style="animation-delay:${reactions.length * 180}ms">${ICON.close}Amagar</button>`;
  return close + items;
}
