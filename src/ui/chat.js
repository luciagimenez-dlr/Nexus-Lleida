// "Pregunta-li per què": modal chat with one citizen, max 3 exchanges,
// then the judge's verdict and the +/- applied to that group.
import { avatarHtml, PROFILE_LABEL } from './avatars.js';
import { CHAT_MAX_EXCHANGES, CHAT_MAX_DELTA } from '../engine/chat.js';
import { PLAYER_MAX_CHARS, exchanges, chatFull } from '../ai/chat.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
const deltaCls = (n) => (n > 0 ? 'delta--pos' : n < 0 ? 'delta--neg' : 'delta--zero');

// Small button; hidden until the AI answers the opening line in time.
export function chatButton(onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chat-btn';
  b.textContent = 'Pregunta-li per què';
  b.addEventListener('click', onClick);
  return b;
}

// ctx: { citizen, pid, zoneName, sat }. opening: first citizen line.
// reply(history) -> Promise<string|null>; judge(history) -> Promise<{verdict, delta}>.
export function showChat({ ctx, opening, reply, judge, onDone }) {
  const { citizen, pid } = ctx;
  const history = [{ who: 'citizen', txt: opening }];
  const name = String(citizen.name).split(' ')[0];

  const dlg = document.createElement('dialog');
  dlg.className = 'chat';
  dlg.setAttribute('aria-labelledby', 'chat-t');
  dlg.innerHTML = `
    <header class="chat__head">
      ${avatarHtml(pid, ctx.sat)}
      <div><h2 id="chat-t">${esc(citizen.name)}${citizen.age ? `, ${citizen.age}` : ''}</h2>
      <p>${esc(PROFILE_LABEL[pid] ?? pid)} · ${esc(ctx.zoneName)}</p>
      ${citizen.bio ? `<p class="chat__bio">${esc(citizen.bio)}</p>` : ''}</div>
    </header>
    <p class="chat__rules">Tens ${CHAT_MAX_EXCHANGES} torns per parlar amb ${esc(name)}${ctx.need ? ` sobre el que li preocupa (<b>${esc(ctx.need)}</b>)` : ''}. Si l'escoltes i li proposes coses concretes, ho veurà millor; si li treus importància, pitjor (fins a ±${CHAT_MAX_DELTA}). Parlar d'una altra cosa no canvia res.</p>
    <div class="chat__log" aria-live="polite"></div>
    <form class="chat__form">
      <input type="text" maxlength="${PLAYER_MAX_CHARS}" placeholder="El teu argument…" aria-label="El teu argument" required>
      <button class="btn-primary" type="submit">Envia</button>
    </form>
    <footer class="chat__foot">
      <span class="chat__count"></span>
      <button type="button" class="chat__end">Acabar la conversa</button>
    </footer>`;
  document.body.append(dlg);

  const log = dlg.querySelector('.chat__log');
  const form = dlg.querySelector('.chat__form');
  const input = form.querySelector('input');
  const send = form.querySelector('button');
  const end = dlg.querySelector('.chat__end');
  const count = dlg.querySelector('.chat__count');
  let finished = false;

  const add = (who, html) => {
    log.insertAdjacentHTML('beforeend', `<div class="chat__msg chat__msg--${who}">${html}</div>`);
    log.scrollTop = log.scrollHeight;
  };
  const say = (h) => add(h.who, `<p>${esc(h.txt)}</p>`);
  const sync = (busy = false) => {
    const n = exchanges(history);
    count.textContent = `${n} de ${CHAT_MAX_EXCHANGES} torns`;
    input.disabled = send.disabled = busy || finished || chatFull(history);
    end.disabled = busy || finished || n === 0;
  };

  async function finish() {
    if (finished) return;
    finished = true;
    sync(true);
    add('judge', '<p class="chat__wait">Valorant la conversa…</p>');
    const res = await judge(history);
    log.lastElementChild.remove();
    add('judge', res.verdict
      ? `<p><b>Com ha anat</b> · tu ${res.verdict.scorePlayer}/10, ${esc(name)} ${res.verdict.scoreCitizen}/10${res.verdict.relevance != null ? ` · has parlat del que li importa: ${res.verdict.relevance}/10` : ''}</p>
         <p>${esc(res.verdict.verdict)}</p>
         <p><span class="delta ${deltaCls(res.delta)}">${sign(res.delta)}</span> ${esc(name)} ${res.delta > 0 ? 'ho veu millor' : res.delta < 0 ? 'ho veu pitjor' : 'continua pensant el mateix'}${ctx.need ? ` (${esc(ctx.need)})` : ''}${res.delta ? `. Ho nota tot el grup ${esc(PROFILE_LABEL[pid] ?? pid)}, a ${esc(ctx.zoneName)} i a la ciutat.` : '.'}</p>`
      : '<p>No s\'ha pogut valorar la conversa. No canvia res.</p>');
    form.hidden = true;
    end.textContent = 'Tornar';
    end.disabled = false;
    end.onclick = () => dlg.close();
    end.focus();
    onDone?.(res);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const txt = input.value.trim().slice(0, PLAYER_MAX_CHARS);
    if (!txt || finished || chatFull(history)) return;
    input.value = '';
    history.push({ who: 'player', txt });
    say(history.at(-1));
    sync(true);
    const ans = await reply(history);
    if (ans) {
      history.push({ who: 'citizen', txt: ans });
      say(history.at(-1));
    }
    if (!ans || chatFull(history)) return finish();
    sync();
    input.focus();
  });
  end.onclick = finish;
  dlg.addEventListener('cancel', (e) => { if (!finished && exchanges(history)) e.preventDefault(); });
  dlg.addEventListener('close', () => dlg.remove());

  say(history[0]);
  sync();
  dlg.showModal();
  input.focus();
  return dlg;
}
