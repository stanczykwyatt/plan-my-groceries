// The recipe sheet: ingredients first, then one step at a time with timers.
import { h } from './dom.js';

/** Minutes mentioned in a step that are worth timing. Ranges use the low end, so you check early. */
export function timesIn(text) {
  const found = [];
  for (const m of text.matchAll(/(last )?(\d+)(?: (?:to|or) (\d+))?[ -](second|minute|hour)s?/g)) {
    const mins = m[2] * { second: 1 / 60, minute: 1, hour: 60 }[m[4]];
    if (!m[1] && mins >= 2 && !found.includes(mins)) found.push(mins);
  }
  return found;
}
export const clock = s => `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
const label = m => m >= 60 ? `${m / 60} hr` : `${m} min`;

let timers = [], ticking = null, audio = null, lock = null, sheet = null;

function beep() {
  if (!audio) return;
  for (let i = 0; i < 4; i++) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.45;
    o.frequency.value = 880; o.connect(g).connect(audio.destination);
    g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.start(t); o.stop(t + 0.36);
  }
}

function start(mins, what) {
  // Browsers only allow sound that begins with a tap, so get it ready here.
  try { audio ||= new AudioContext(); audio.resume(); } catch { /* no sound on this device */ }
  timers.push({ end: Date.now() + mins * 60000, what, rung: false });
  ticking ||= setInterval(tick, 500);
  tick();
}
function tick() {
  for (const t of timers) if (!t.rung && Date.now() >= t.end) { t.rung = true; beep(); navigator.vibrate?.([300, 150, 300]); }
  if (!timers.length) { clearInterval(ticking); ticking = null; }
  let bar = document.querySelector('.timers');
  if (!timers.length) { bar?.remove(); return; }
  const home = sheet || document.body;
  if (!bar || bar.parentNode !== home) { bar?.remove(); bar = h('div', { class: 'timers' }); home.append(bar); }
  while (bar.children.length > timers.length) bar.lastChild.remove();
  timers.forEach((t, i) => {
    if (!bar.children[i]) bar.append(h('button', {}, h('b', {}), h('span', {})));
    const el = bar.children[i], left = Math.max(0, Math.ceil((t.end - Date.now()) / 1000));
    el.className = t.rung ? 'done' : '';
    el.firstChild.textContent = t.rung ? 'Time is up' : clock(left);
    el.lastChild.textContent = `${t.what}. Tap to ${t.rung ? 'stop' : 'cancel'}`;
    el.onclick = () => { timers = timers.filter(x => x !== t); tick(); };
  });
}

async function stayAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* the screen may dim, nothing else breaks */ } }
globalThis.document?.addEventListener('visibilitychange', () => { if (sheet && !document.hidden) stayAwake(); });

/** recipe: { name, side, about, photo, note, items: [[amount, name]], steps }. liked and rate handle the two buttons. */
export function openRecipe(recipe, { liked, rate, health }) {
  const back = document.activeElement, key = back?.dataset?.k;
  let at = 0;
  const gathered = new Set();
  const box = h('dialog', { class: 'sheet', 'aria-label': recipe.name });
  const last = recipe.steps.length + 1;
  const move = n => { const way = n > at ? 'from-right' : 'from-left'; at = n; show(way); };

  function show(way = '') {
    const step = recipe.steps[at - 1];
    const body = at === 0 ? [
      recipe.photo && h('img', { class: 'cover', src: `photos/${recipe.photo}.jpg`, alt: '' }),
      h('h2', { tabindex: -1 }, recipe.name), h('p', { class: 'hint' }, [recipe.side, recipe.about].filter(Boolean).join('. ')),
      recipe.note && h('p', { class: 'note' }, recipe.note),
      h('h3', {}, 'Get these out'),
      h('ul', { class: 'gather' }, recipe.items.map(([n, name], i) => h('li', {}, h('label', {},
        h('input', { type: 'checkbox', checked: gathered.has(i), onchange: e => e.target.checked ? gathered.add(i) : gathered.delete(i) }), h('span', {}, h('b', {}, n), ' ' + name))))),
    ] : at === last ? [
      h('h2', { class: 'big', tabindex: -1 }, 'Enjoy! How was it?'),
      h('p', { class: 'hint' }, 'Your answer changes what we pick next time.'),
      h('div', { class: 'rate' }, [[1, 'Make more like this'], [-1, "Don't pick this again"]].map(([v, text]) =>
        h('button', { class: 'second', 'aria-pressed': String(liked() === v), onclick: () => { rate(v); box.close(); } }, text))),
      health && h('p', { class: 'hint' }, h('a', { href: health, class: 'second health' }, 'Log my portion to Apple Health'), ' ', h('a', { href: 'health.html' }, 'Set this up')),
    ] : [
      h('p', { class: 'count' }, `Step ${at} of ${recipe.steps.length}`),
      h('p', { class: 'big', tabindex: -1 }, step),
      h('div', { class: 'rate' }, timesIn(step).map(m => h('button', { class: 'second', onclick: () => start(m, recipe.name) }, `Start ${label(m)} timer`))),
    ];
    const old = box.querySelector('.timers');
    box.replaceChildren(
      h('div', { class: 'sheettop' }, h('div', { class: 'progress' }, Array.from({ length: last }, (_, i) => h('i', { class: i < at ? 'on' : '' }))), h('button', { class: 'plain', onclick: () => box.close() }, 'Close')),
      h('div', { class: 'sheetbody ' + way }, body),
      h('div', { class: 'sheetbar' }, at > 0 ? h('button', { class: 'plain', onclick: () => move(at - 1) }, 'Back') : h('span', {}),
        at < last ? h('button', { class: 'main', onclick: () => move(at + 1) }, at === 0 ? 'Start cooking' : at === last - 1 ? 'Done' : 'Next step') : h('button', { class: 'main', onclick: () => box.close() }, 'Skip')));
    if (old) box.append(old);
    if (way) box.querySelector('[tabindex]').focus();
    box.scrollTop = 0;
  }
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' && at < last) move(at + 1);
    if (e.key === 'ArrowLeft' && at > 0) move(at - 1);
  });
  box.addEventListener('close', () => {
    sheet = null; lock?.release().catch(() => {}); lock = null;
    box.remove(); tick();
    (key ? document.querySelector(`[data-k="${CSS.escape(key)}"]`) : back)?.focus();
  });
  show();
  document.body.append(box);
  sheet = box; box.showModal(); box.querySelector('h2').focus();
  stayAwake(); tick();
}
