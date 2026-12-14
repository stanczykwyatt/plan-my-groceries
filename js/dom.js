// A few lines instead of a framework.
const fire = e => e.currentTarget._on[e.type]?.(e);

/** Make an element. Text always goes in as text, never as HTML. */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  el._on = {};
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) { el._on[k.slice(2)] = v; el.addEventListener(k.slice(2), fire); }
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(x => x != null && x !== false));
  return el;
}

const keyOf = n => n.nodeType === 1 ? n.dataset.k || n.querySelector(':scope > [data-k]')?.dataset.k || '' : '';
const alike = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && keyOf(a) === keyOf(b);

/** Change `old` to look like `next`, keeping every element that is still the same thing. */
export function morph(old, next) {
  if (old.nodeType === 3) { if (old.data !== next.data) old.data = next.data; return; }
  for (const { name } of [...old.attributes]) if (!next.hasAttribute(name)) old.removeAttribute(name);
  for (const { name, value } of [...next.attributes]) if (old.getAttribute(name) !== value) old.setAttribute(name, value);
  for (const type in next._on) if (!(type in old._on)) old.addEventListener(type, fire);
  old._on = next._on;
  if (old.nodeName === 'INPUT') {
    old.checked = next.checked;
    // Leave text alone while someone is typing in it.
    if (old !== document.activeElement && !['checkbox', 'radio'].includes(old.type)) old.value = next.value;
  }
  let at = old.firstChild;
  for (const want of [...next.childNodes]) {
    let hit = at;
    while (hit && !alike(hit, want)) hit = hit.nextSibling;
    // Only skip ahead for things with a name; otherwise a missing element would eat its neighbours.
    if (hit && (hit === at || keyOf(want))) {
      while (at !== hit) { const gone = at; at = at.nextSibling; gone.remove(); }
      at = hit.nextSibling;
      morph(hit, want);
    } else old.insertBefore(want, at);
  }
  while (at) { const gone = at; at = at.nextSibling; gone.remove(); }
}

const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
let last = null, run = 0;
/** Roll a "$47" price from the last one shown to the new one. */
export function countTo(el) {
  if (!el) { last = null; return; }
  const to = Number(el.textContent.slice(1)), from = last ?? 0, mine = ++run;
  last = to;
  if (from === to || calm?.matches || document.hidden) return;
  const start = performance.now();
  const tick = now => {
    if (mine !== run || !el.isConnected) return;
    const t = Math.min(1, (now - start) / 550), eased = 1 - (1 - t) ** 3;
    el.textContent = '$' + Math.round(from + (to - from) * eased);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
