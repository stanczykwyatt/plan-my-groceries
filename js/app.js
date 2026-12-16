import { INGREDIENTS, BASICS, AISLES } from './ingredients.js';
import { STORES, AVOIDS, makePlan, buildCart, swapMeal, missingMeals, relink, ownedItems, cravingCount, craves, inStock, leftovers, fitting, isClub, freezeFirst, learnLevel, believable, recipeById, recipeTags } from './planner.js';
import { quantity, fill, money, packLabel, nextDays, dayName, dayLabel, dateOf, duration } from './format.js';
import { storesIn, deliveryFor, deliveryChoices, findLink, HOMES, MEMBERSHIPS } from './places.js';
import { loadDeals, dealsNear, dealsEnd } from './deals.js';
import { h, morph, countTo } from './dom.js';
import { photoFor } from './photos.js';
import { perServing, dailyTargets } from './nutrition.js';
import { calendar, spreadsheet, healthLink, download } from './exports.js';
import { openRecipe } from './cook.js';
import { toLink, fromHash } from './share.js';
import { load, save, forget } from './store.js';

const LIKES = [['american', 'American', 'burger2'], ['italian', 'Italian', 'bolognese'], ['european', 'French, Spanish and Greek', 'paella2'], ['japanese', 'Japanese', 'katsu'],
  ['korean', 'Korean', 'bibimbap'], ['chinese', 'Chinese', 'kungpao'], ['mexican', 'Mexican and Latin', 'tacos'], ['thai', 'Thai', 'noodles'], ['indian', 'Indian', 'curry'], ['middleeast', 'Middle Eastern', 'mideast']];
const FANCY = [['Keep it simple', 'One vegetable, everyday sauces and few ingredients.'], ['A little extra', 'Two vegetables, better sauces and something fresh on top.'], ['Go all out', 'Bigger flavors, more toppings and weekend style dishes.']];
const TIMES = [10, 15, 20, 25, 30, 40, 50, 0];
const GEAR = [['stove', 'Stove'], ['oven', 'Oven'], ['microwave', 'Microwave'], ['airfryer', 'Air fryer'], ['slowcooker', 'Slow cooker'], ['pan', 'Frying pan'], ['pot', 'Pot'], ['sheet', 'Baking sheet']];
const MEALS = [['b', 'Breakfast'], ['l', 'Lunch'], ['d', 'Dinner']];
const LUNCHES = [['leftovers', "Last night's dinner", 'Reheat it the next day.'], ['mix', 'A mix', 'Leftovers some days, something quick on others.'], ['fresh', 'Something quick', 'Sandwiches, salads, bowls and wraps.']];
const CUISINE_NAMES = { american: 'American', italian: 'Italian', european: 'European', japanese: 'Japanese', korean: 'Korean', chinese: 'Chinese', mexican: 'Mexican', thai: 'Thai', indian: 'Indian', middleeast: 'Middle Eastern' };
const GOALS = [['none', 'No goal'], ['protein', 'More protein'], ['lighter', 'Lighter meals'], ['fuller', 'Keep me full'], ['numbers', 'My own numbers']];
const DEFAULTS = {
  store: null, storeName: '', people: 2, weekdays: [], days: [], meals: ['d'], likes: [], avoid: [], fancy: 2, time: 40,
  gear: ['stove', 'oven', 'microwave', 'pan', 'pot', 'sheet'], basics: ['oil', 'salt'], budget: null,
  zip: '', method: 'store', member: [], deals: {}, dealsEnd: '', crave: '', craveMine: true, lunch: 'mix', goal: 'none', kcal: null, protein: null, body: {},
};

let state = load();
// A plan saved by an older version may use recipes that no longer exist.
if (state.plan && !state.plan.slots.every(x => recipeById(x.recipe))) state.plan = null;
state.history = state.history.filter(([id]) => recipeById(id));
let a = freshAnswers();
let tab = 'meals', skips = {}, editing = null, flash = null, round = 0;
const app = document.getElementById('app'), live = document.getElementById('live');

// Saved answers come back, but "Saturday" has to mean the coming Saturday.
function freshAnswers() {
  const s = { ...DEFAULTS, ...state.answers };
  // Last week's sales are over.
  if (s.dealsEnd < nextDays()[0]) s.deals = {};
  s.days = nextDays().filter(d => s.weekdays.includes(dateOf(d).getDay()));
  return s;
}

const say = t => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 50); };
const toggle = (list, x) => list.includes(x) ? list.filter(y => y !== x) : [...list, x];

// Draws the current screen. Small changes are merged into the page so focus, scroll position and
// animations carry on; a new screen slides in.
let shown = '';
const today = () => nextDays()[0];
function draw() {
  if (location.hash.startsWith('#s=') && !takeShared()) return;
  const asked = Number(location.hash.match(/^#q([1-5])$/)?.[1]) || (state.plan ? 0 : 1);
  // A reload or an old link can't skip a question that still needs an answer.
  const unanswered = STEPS.slice(0, Math.max(0, asked - 1)).findIndex(s => s.ready());
  const n = unanswered >= 0 ? unanswered + 1 : asked;
  if (n !== asked) history.replaceState(null, '', '#q' + n);
  const screen = 's' + n, next = n ? quiz(n) : results();
  if (screen === shown && app.firstElementChild) morph(app.firstElementChild, next);
  else {
    next.classList.add(!shown ? 'still' : n && n < (Number(shown.slice(1)) || 0) ? 'from-left' : 'from-right');
    app.replaceChildren(next);
    if (shown) { window.scrollTo(0, 0); next.querySelector('h1')?.focus({ preventScroll: true }); }
    shown = screen;
  }
  countTo(app.querySelector('.tag strong'));
}
// Opening a shared link. A plan already on this device is never replaced without asking.
function takeShared() {
  const plan = fromHash(location.hash);
  const use = () => {
    state.plan = plan; save(state); tab = 'meals'; skips = {};
    history.replaceState(null, '', '#plan');
  };
  if (plan && !state.plan) { use(); return true; }
  app.replaceChildren(h('div', { class: 'page' },
    h('h1', { tabindex: -1 }, plan ? 'Someone shared a plan with you' : "This link doesn't work"),
    h('p', { class: 'lead' }, plan ? `${plan.slots.length} meals for ${plan.answers.people}, from ${plan.answers.storeName}. Using it replaces the plan on this device.` : 'It may have been cut off. Ask for it again, or make your own plan.'),
    h('div', { class: 'actions' },
      plan && h('button', { class: 'main', onclick: () => { use(); draw(); } }, 'Use this plan'),
      h('button', { class: plan ? 'plain' : 'main', onclick: () => { history.replaceState(null, '', state.plan ? '#plan' : '#q1'); draw(); } }, state.plan ? 'Keep my plan' : 'Make a plan'))));
  shown = 'shared';
  return false;
}
const focusOn = k => app.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus();
function go(hash) { if (location.hash === hash) draw(); else location.hash = hash; }
window.addEventListener('hashchange', () => { editing = null; draw(); });

function choice({ k, type = 'checkbox', on, label, note, pick, name, photo }) {
  return h('label', { class: 'choice' + (note ? ' wide' : '') + (photo ? ' pictured' : '') },
    h('input', { type, name, checked: on, 'data-k': k, onchange: pick }),
    h('span', {}, photo && picture(photo), h('b', {}, label), note && h('small', {}, note)));
}
const picture = name => h('img', { src: `photos/${name}.jpg`, alt: '', loading: 'lazy', width: 280, height: 187 });
// Answers are saved as you go, so a reload picks up where you were.
const keep = patch => { a = { ...a, ...patch }; state.answers = a; save(state); };
const set = patch => { keep(patch); draw(); };
const group = (title, hint, ...kids) => h('fieldset', {}, h('legend', {}, title), hint && h('p', { class: 'hint' }, hint), h('div', { class: 'choices' }, kids));

/* ---------- quiz ---------- */

const STEPS = [
  { short: 'Store', title: 'Where do you shop?', body: storeStep, ready: () => a.store ? '' : 'Pick a store to keep going.' },
  { short: 'Days', title: "Who's eating, and when?", body: whenStep, ready: () => !a.days.length ? 'Pick at least one day.' : !a.meals.length ? 'Pick at least one meal.' : '' },
  { short: 'Food', title: 'What sounds good?', body: tasteStep, ready: () => '' },
  { short: 'Cooking', title: 'How much do you want to cook?', body: cookStep, ready: noMeals },
  { short: 'Budget', title: 'What do you want to spend?', body: moneyStep, ready: noMeals },
];
function noMeals() {
  const none = missingMeals(a).map(m => MEALS.find(x => x[0] === m)[1].toLowerCase());
  return none.length ? `We have no ${none.join(' or ')} recipes that fit. Allow more time, add something to cook with, or leave fewer foods out.` : '';
}

function quiz(n) {
  const step = STEPS[n - 1], problem = step.ready(), last = n === STEPS.length;
  const next = () => {
    if (problem) { say(problem); const el = document.getElementById('problem'); el.classList.remove('loud'); void el.offsetWidth; el.classList.add('loud'); return; }
    if (last) build(); else go('#q' + (n + 1));
  };
  const canJump = n < STEPS.length && state.plan && !STEPS.some(s => s.ready());
  return h('form', { class: 'quiz' + (n === 1 ? ' first' : ''), onsubmit: e => { e.preventDefault(); next(); } },
    h('ol', { class: 'progress', 'aria-label': `Question ${n} of 5` }, STEPS.map((x, i) => h('li', { class: i < n - 1 ? 'done' : i === n - 1 ? 'on' : '', 'aria-current': i === n - 1 ? 'step' : null }, x.short))),
    h('h1', { tabindex: -1 }, step.title),
    step.body(),
    h('div', { class: 'bar' },
      h('p', { id: 'problem' }, problem),
      h('div', {},
        n > 1 ? h('button', { type: 'button', class: 'plain', onclick: () => go('#q' + (n - 1)) }, 'Back')
          : state.plan && h('button', { type: 'button', class: 'plain', onclick: () => go('#plan') }, 'My current plan'),
        canJump && h('button', { type: 'button', class: 'plain', 'data-k': 'jump', onclick: build }, 'Same as last time'),
        h('button', { class: 'main', 'data-k': 'next' }, last ? 'Make my plan' : 'Next'))));
}

const METHODS = [['store', 'Shop in store'], ['pickup', 'Pickup'], ['delivery', 'Same day delivery']];

function storeStep() {
  const row = x => choice({ k: 'store-' + x.id, type: 'radio', name: 'store', on: a.store === x.id, label: x.name, pick: () => set({ store: x.id, storeName: x.id === 'other' ? 'your store' : x.name }) });
  const near = storesIn(a.zip).map(id => STORES.find(x => x.id === id));
  const typed = e => {
    const zip = e.target.value.replace(/\D/g, '').slice(0, 5);
    if (e.target.value !== zip) e.target.value = zip;
    // Deals belong to a region, so a new ZIP starts them over.
    if (zip !== a.zip) set({ zip, deals: {} });
  };
  const where = a.zip.length < 5 ? 'Shows stores and sales near you. It stays on this device.' : near.length ? 'Got it. Your ZIP code stays on this device.' : "We don't know that ZIP code. You can still pick a store.";
  return [
    h('p', { class: 'lead' }, 'Answer five quick questions. Get a grocery list with prices, and recipes that use what you buy.'),
    h('fieldset', {}, h('legend', {}, h('label', { for: 'zip' }, 'Your ZIP code')),
      h('div', { class: 'money' }, h('input', { id: 'zip', inputmode: 'numeric', autocomplete: 'postal-code', maxlength: 5, placeholder: 'Optional', value: a.zip, 'data-k': 'zip', oninput: typed })),
      h('p', { class: 'hint', role: 'status' }, where)),
    group('How do you want to get your groceries?', null, METHODS.map(([id, label]) => choice({ k: 'method' + id, type: 'radio', name: 'method', on: a.method === id, label, pick: () => set({ method: id }) }))),
    group(near.length ? 'Common near you' : 'Pick your store', null, (near.length ? near : STORES).map(row)),
    near.length > 0 && group('Other stores', null, STORES.filter(x => !near.includes(x)).map(row)),
    (a.method === 'delivery' || isClub(a.store)) && group('Do you have any of these?', 'Some memberships cover delivery.', MEMBERSHIPS.map(([id, label]) => choice({ k: 'member' + id, on: a.member.includes(id), label, pick: () => set({ member: toggle(a.member, id) }) }))),
    isClub(a.store) && h('p', { class: 'hint' }, `${a.storeName} sells big packs, so small households will have a lot left over. We guess at pack sizes.`),
    a.method !== 'store' && a.store === 'traderjoes' && h('p', { class: 'note' }, "Trader Joe's doesn't offer pickup or delivery."),
  ];
}

function whenStep() {
  const all = nextDays();
  const pick = d => { const days = all.filter(x => a.days.includes(x) !== (x === d)); set({ days, weekdays: days.map(x => dateOf(x).getDay()) }); };
  const many = n => { set({ people: Math.min(12, Math.max(1, a.people + n)) }); if (a.people === 1) focusOn('more'); if (a.people === 12) focusOn('less'); };
  return [
    h('fieldset', {}, h('legend', {}, 'How many people?'),
      h('div', { class: 'stepper' },
        h('button', { type: 'button', 'data-k': 'less', 'aria-label': 'One fewer person', disabled: a.people <= 1, onclick: () => many(-1) }, '−'),
        h('output', { 'aria-live': 'polite' }, String(a.people)),
        h('button', { type: 'button', 'data-k': 'more', 'aria-label': 'One more person', disabled: a.people >= 12, onclick: () => many(1) }, '+'))),
    h('fieldset', {}, h('legend', {}, 'Which days?'),
      h('div', { class: 'choices days' }, all.map((d, i) => h('label', { class: 'choice day' + (dateOf(d).getDay() === 0 ? ' sun' : '') },
        h('input', { type: 'checkbox', checked: a.days.includes(d), 'data-k': 'day' + i, 'aria-label': dayLabel(d), onchange: () => pick(d) }),
        h('span', {}, h('small', {}, i === 0 ? 'Today' : dayName(d, 'short')), h('b', {}, String(dateOf(d).getDate())), h('i', { 'aria-hidden': 'true' }, a.days.includes(d) ? '○' : '—')))))),
    group('Which meals?', null, MEALS.map(([id, label]) => choice({ k: 'meal' + id, on: a.meals.includes(id), label, pick: () => set({ meals: MEALS.map(m => m[0]).filter(m => a.meals.includes(m) !== (m === id)) }) }))),
    a.meals.includes('l') && a.meals.includes('d') && group('What about lunch?', 'Leftovers mean cooking a bigger dinner, so lunch can be soup, curry or meat with no extra work.',
      LUNCHES.map(([id, label, note]) => choice({ k: 'lunch' + id, type: 'radio', name: 'lunch', on: a.lunch === id, label, note, pick: () => set({ lunch: id }) }))),
  ];
}

function tasteStep() {
  const covered = new Set(a.avoid.includes('vegan') ? ['vegetarian', 'beef', 'pork', 'chicken', 'fish', 'shellfish', 'dairy', 'egg'] : a.avoid.includes('vegetarian') ? ['beef', 'pork', 'chicken', 'fish', 'shellfish'] : []);
  const banned = new Set(a.avoid.flatMap(id => AVOIDS.find(x => x.id === id).tags));
  const deals = isClub(a.store) ? [] : dealsNear(a.zip, today()).filter(d => !INGREDIENTS[d.id].tags.some(t => banned.has(t)));
  const price = d => `${money(d.price)} ${INGREDIENTS[d.id].label === 'each' || INGREDIENTS[d.id].label === 'per lb' ? INGREDIENTS[d.id].label : 'for ' + INGREDIENTS[d.id].label}`;
  const pickDeals = list => set({ deals: Object.fromEntries(list.map(d => [d.id, d.price])), dealsEnd: dealsEnd() });
  return [
    deals.length > 0 && group('On sale in your area', `Average prices in grocery ads across your region through ${dayLabel(dealsEnd())}. Your store may differ, so check its ad. Pick some and we'll plan meals around them.`,
      deals.map(d => choice({ k: 'deal' + d.id, on: d.id in a.deals, label: INGREDIENTS[d.id].name, note: `${price(d)}. Usually about ${money(d.usual)}`, pick: () => pickDeals(deals.filter(x => (x.id in a.deals) !== (x.id === d.id))) })),
      h('button', { type: 'button', class: 'plain all', 'data-k': 'alldeals', onclick: () => pickDeals(deals.every(d => d.id in a.deals) ? [] : deals) }, deals.every(d => d.id in a.deals) ? 'Clear all' : 'Use them all')),
    !a.zip && h('p', { class: 'note' }, 'Want to plan around sales? Add your ZIP code in the first question.'),
    craveBox(),
    group('More of this', 'Pick as many as you like. Skip it and we mix it up, mostly American, European and East Asian.', LIKES.map(([id, label, photo]) => choice({ k: 'like' + id, on: a.likes.includes(id), label, photo, pick: () => set({ likes: toggle(a.likes, id) }) }))),
    group('None of this', null, AVOIDS.filter(x => !covered.has(x.id)).map(x => choice({ k: 'no' + x.id, on: a.avoid.includes(x.id), label: x.label, pick: () => set({ avoid: toggle(a.avoid, x.id) }) }))),
    h('p', { class: 'hint' }, h('strong', {}, 'Allergies: '), 'we filter by typical ingredients, but brands differ. Always read the label.'),
    group('Any eating goals?', 'Optional. Plans lean toward meals that fit. This stays on your device.', GOALS.map(([id, label]) => choice({ k: 'goal' + id, type: 'radio', name: 'goal', on: a.goal === id, label, pick: () => set({ goal: id }) }))),
    a.goal === 'numbers' && goalNumbers(),
  ];
}

// Typing a craving waits a moment before counting, so every key press stays quick.
let craveTimer = null;
function craveBox() {
  const mine = a.craveMine && a.likes.length > 0, n = a.crave.trim() ? cravingCount(a) : 0;
  const picked = a.likes.map(id => LIKES.find(x => x[0] === id)[1]);
  const typed = e => { keep({ crave: e.target.value.slice(0, 60) }); clearTimeout(craveTimer); craveTimer = setTimeout(draw, 350); };
  return h('fieldset', {}, h('legend', {}, h('label', { for: 'crave' }, 'Craving anything?')),
    h('input', { id: 'crave', class: 'crave', type: 'search', maxlength: 60, autocomplete: 'off', placeholder: 'Try soup, chicken soup, spicy noodles or something creamy', value: a.crave, 'data-k': 'crave', oninput: typed }),
    a.likes.length > 0 && h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: a.craveMine, 'data-k': 'cravemine', onchange: () => set({ craveMine: !a.craveMine }) }),
      ` Only from the cuisines I pick below (${picked.join(', ')})`),
    h('p', { class: 'hint', role: 'status' }, !a.crave.trim() ? (a.likes.length ? 'Optional. We work it into about half your meals.' : 'Optional. Pick cuisines below to search only those.')
      : n ? `${n >= 400 ? 'Hundreds of' : n} dishes match${mine ? ' in your cuisines' : ''}. We work them into about half your meals.`
        : `Nothing matches "${a.crave.trim()}"${mine ? ' in your cuisines. Try unticking the box, or' : '. Try'} a simpler word like soup, chicken or noodles.`));
}

const ACTIVE = [['low', 'Mostly sitting'], ['some', 'Exercise a few times a week'], ['high', 'Very active']];
const AIMS = [['lose', 'Lose weight'], ['keep', 'Stay the same'], ['gain', 'Build muscle']];
function goalNumbers() {
  const b = a.body || {}, num = (k, v) => { const n = parseFloat(v); return n > 0 ? n : null; };
  const typed = k => e => keep({ [k]: num(k, e.target.value) });
  const body = (k, v) => { const next = { ...a.body, [k]: v }, got = dailyTargets(next); set({ body: next, ...(got ? { kcal: got.kcal, protein: got.protein } : {}) }); };
  const field = (k, label, max) => h('label', { class: 'own' }, label, h('input', { type: 'number', inputmode: 'numeric', min: 0, max, value: b[k], 'data-k': 'body' + k, oninput: e => body(k, parseFloat(e.target.value)) }));
  return h('div', { class: 'goals' },
    h('div', { class: 'pair' },
      h('label', { class: 'own' }, 'Calories a day', h('input', { type: 'number', inputmode: 'numeric', min: 800, max: 6000, value: a.kcal, 'data-k': 'kcal', oninput: typed('kcal') })),
      h('label', { class: 'own' }, 'Protein a day, grams', h('input', { type: 'number', inputmode: 'numeric', min: 0, max: 400, value: a.protein, 'data-k': 'protein', oninput: typed('protein') }))),
    h('details', { open: !a.kcal || null }, h('summary', {}, "Don't know? Work it out for me"),
      h('div', { class: 'pair' }, field('age', 'Age', 100), field('pounds', 'Weight, lb', 600), field('feet', 'Height, feet', 7), field('inches', 'and inches', 11)),
      group('Sex', 'Used only for the calorie math.', [['f', 'Female'], ['m', 'Male']].map(([id, label]) => choice({ k: 'sex' + id, type: 'radio', name: 'sex', on: b.sex === id, label, pick: () => body('sex', id) }))),
      group('How active?', null, ACTIVE.map(([id, label]) => choice({ k: 'act' + id, type: 'radio', name: 'act', on: b.activity === id, label, pick: () => body('activity', id) }))),
      group('Your aim', null, AIMS.map(([id, label]) => choice({ k: 'aim' + id, type: 'radio', name: 'aim', on: b.aim === id, label, pick: () => body('aim', id) }))),
      h('p', { class: 'hint', role: 'status' }, dailyTargets(b) ? `That works out to about ${a.kcal.toLocaleString('en-US')} calories and ${a.protein} g protein a day. Change the numbers above if you like.` : 'Fill these in and we will set the numbers above.')),
    h('p', { class: 'hint' }, 'Goals are for one adult. Each person\'s portion aims at them, and snacks aren\'t counted. This is a rough guide, not medical or diet advice. Talk to a doctor or dietitian about your own needs.'));
}

function slider({ k, label, min, max, value, text, note, ends, pick }) {
  return h('fieldset', { class: 'slide' }, h('legend', {}, h('label', { for: k }, label)),
    h('output', { for: k }, h('b', {}, text), note && h('span', {}, note)),
    h('input', { id: k, type: 'range', min, max, step: 1, value, 'data-k': k, 'aria-valuetext': text, oninput: e => pick(Number(e.target.value)) }),
    h('div', { class: 'ends', 'aria-hidden': 'true' }, h('span', {}, ends[0]), h('span', {}, ends[1])));
}

function cookStep() {
  const n = fitting(a).count, at = TIMES.indexOf(a.time);
  return [
    slider({ k: 'fancy', label: 'How simple?', min: 1, max: 3, value: a.fancy, text: FANCY[a.fancy - 1][0], note: FANCY[a.fancy - 1][1], ends: ['Simple', 'Fancy'], pick: v => set({ fancy: v }) }),
    slider({ k: 'time', label: 'How much time?', min: 0, max: TIMES.length - 1, value: at < 0 ? 5 : at, text: a.time ? `Up to ${a.time} minutes` : 'Any amount of time', ends: ['10 min', 'No limit'], pick: v => set({ time: TIMES[v] }) }),
    group('What do you have?', null, GEAR.map(([id, label]) => choice({ k: 'gear' + id, on: a.gear.includes(id), label, pick: () => set({ gear: toggle(a.gear, id) }) }))),
    h('p', { class: 'hint', role: 'status' }, n ? `${n.toLocaleString('en-US')} recipe${n === 1 ? ' fits' : 's fit'} your answers.` : ''),
  ];
}

// Real costs for these exact answers, worked out in the background.
let worker = null, costs = null, costsFor = '';
function findCosts() {
  const { budget, ...rest } = a, key = JSON.stringify([rest, state.prefs, state.stock]);
  if (key === costsFor) return;
  costsFor = key; costs = null;
  try {
    if (!worker) {
      worker = new Worker('js/worker.js', { type: 'module' });
      worker.onmessage = ({ data }) => { if (data.key === costsFor) { costs = data; if (shown === 's5') draw(); } };
      worker.onerror = () => { costs = { least: null }; if (shown === 's5') draw(); };
    }
    worker.postMessage({ key, fee: feeFor(a, 100), answers: rest, prefs: state.prefs, have: [...haveFor(a)], history: pastMeals(), today: today() });
  } catch { costs = { least: null }; }
}
const roundUp = n => Math.ceil(n / 5) * 5;

function moneyStep() {
  findCosts();
  const servings = a.days.length * a.meals.length * a.people;
  const typed = e => {
    const v = parseFloat(e.target.value);
    set({ budget: v > 0 ? Math.min(v, 5000) : null });
  };
  const least = costs?.least, tight = least && roundUp(least * 1.1), usual = least && Math.max(tight + 5, roundUp(costs.usual)), middle = least && roundUp((tight + usual) / 2);
  const options = least ? [
    [tight, `$${tight}`, 'Close to the lowest we can go. Some meals may repeat.'],
    ...(middle > tight && middle < usual ? [[middle, `$${middle}`, 'A good balance of price and variety.']] : []),
    [null, 'No limit', `Whatever fits you best. Usually around $${usual}.`],
  ] : [];
  const low = least && a.budget && a.budget < least;
  return [
    h('fieldset', {}, h('legend', {}, 'Your budget'),
      h('p', { class: 'hint', role: 'status' }, least ? `For ${servings} serving${servings === 1 ? '' : 's'} at ${a.storeName}. These are estimates from your answers.` : costs ? `For ${servings} servings of food.` : 'Working out what your week costs…'),
      !costs && h('div', { class: 'choices loading' }, h('i'), h('i'), h('i')),
      least && h('div', { class: 'choices' }, options.map(([v, label, note], i) => choice({ k: 'spend' + i, type: 'radio', name: 'spend', on: a.budget === v, label, note, pick: () => set({ budget: v }) }))),
      h('label', { class: 'own', for: 'budget' }, 'Or type your own'),
      h('div', { class: 'money' }, h('span', { 'aria-hidden': 'true' }, '$'),
        h('input', { id: 'budget', type: 'number', inputmode: 'decimal', min: 1, max: 5000, step: 'any', placeholder: 'No limit', value: a.budget, 'data-k': 'budget', oninput: typed })),
      h('p', { class: 'hint', role: 'status' }, low && `The cheapest plan we found costs about $${Math.ceil(least)}. Try fewer days, or tick more of what you have below.`)),
    group('What do you already have?', "We'll leave these out of the price.", BASICS.map(b => choice({ k: 'own' + b.id, on: a.basics.includes(b.id), label: b.label, pick: () => set({ basics: toggle(a.basics, b.id) }) }))),
  ];
}

// A delivery fee comes out of the budget before any food does.
const feeFor = (x, total) => (x.method === 'delivery' && deliveryFor(x.store, total, x.member).fee) || 0;
const foodOnly = x => x.budget ? { ...x, budget: Math.max(1, x.budget - feeFor(x, x.budget)) } : x;

// Things ticked in the quiz, plus shelf goods left from earlier plans.
const haveFor = x => new Set([...ownedItems(x), ...inStock(state.stock)]);
// Meals whose day has come count as eaten. A plan thrown away before then doesn't.
const pastMeals = () => [...state.history, ...(state.plan ? state.plan.slots.filter(x => x.date <= today()).map(x => [x.recipe, x.date]) : [])];
function finishPlan() {
  if (!state.plan) return;
  if (state.plan.slots.some(x => x.date <= today())) state.stock = leftovers(currentCart(), state.stock);
  state.history = pastMeals().slice(-2300);
}

function build() {
  const button = app.querySelector('[data-k="next"]');
  if (button.disabled) return;
  button.disabled = true; button.textContent = 'Picking meals…';
  // Give the button a moment to repaint before the heavy work starts.
  setTimeout(() => {
    // A page left open past midnight would otherwise plan for yesterday.
    a = freshAnswers();
    const slots = makePlan(foodOnly(a), { prefs: state.prefs, recent: state.recent, history: pastMeals(), have: haveFor(a), today: today() });
    if (!slots) { button.disabled = false; button.textContent = 'Make my plan'; draw(); say(STEPS.map(x => x.ready()).find(Boolean) || ''); return; }
    state.answers = a;
    finishPlan();
    state.plan = { answers: a, slots, checked: [], have: {}, stock: state.stock };
    remember(slots);
    tab = 'meals'; skips = {};
    save(state);
    go('#plan');
    say('Your plan is ready.');
  }, 40);
}
const remember = slots => { state.recent = [...new Set([...slots.map(x => x.recipe), ...state.recent])].slice(0, 30); };

/* ---------- results ---------- */

function ownedNow() {
  const p = state.plan, own = ownedItems(p.answers);
  // Leftovers only count if there is enough for this plan.
  if (p.stock) for (const i of buildCart(p.slots.map(s => s.recipe), p.answers, state.prefs, own).items) if ((p.stock[i.id] || 0) >= i.need * 0.95) own.add(i.id);
  for (const [id, yes] of Object.entries(state.plan.have)) yes ? own.add(id) : own.delete(id);
  return own;
}
const currentCart = () => buildCart(state.plan.slots.map(s => s.recipe), state.plan.answers, state.prefs, ownedNow());
const change = patch => { state.plan = { ...state.plan, ...patch }; save(state); draw(); };

function results() {
  const p = state.plan, pa = p.answers, cart = currentCart();
  const servings = p.slots.length * pa.people, fee = feeFor(pa, cart.total), over = pa.budget ? cart.total + fee - pa.budget : 0;
  const saved = cart.items.filter(i => i.deal && !i.owned).reduce((n, i) => n + Math.max(0, i.packs * INGREDIENTS[i.id].price - i.cost), 0);
  const buying = cart.items.filter(i => !i.owned).length;
  return h('div', { class: 'results' },
    h('header', { class: 'summary' },
      h('div', {},
        h('h1', { tabindex: -1 }, `${p.slots.length} meal${p.slots.length === 1 ? '' : 's'} from ${pa.storeName}`),
        h('p', {}, `For ${pa.people} ${pa.people === 1 ? 'person' : 'people'}. ${buying} things to buy. Best if you shop ${p.slots[0].date === today() ? 'today' : dayName(p.slots[0].date)}. `,
          cart.freshUsed < 0.995 ? `These meals use about ${Math.round(cart.freshUsed * 100)}% of the fresh food you buy.` : 'These meals use up all the fresh food you buy.'),
        p.answers.crave?.trim() && craveLine(p),
        eats(p),
        saved >= 1 && h('p', {}, h('strong', {}, `Planned around sales worth about ${money(saved)}. `), "Check your store's ad before you go."),
        over > 0 && h('p', { class: 'over' }, `This is ${money(over)} over your ${money(pa.budget)} budget, and the cheapest plan we found. Mark things you already have, or plan fewer days.`)),
      h('div', { class: 'tag' }, h('small', {}, 'About'), h('strong', {}, '$' + Math.round(cart.total + fee)), h('span', {}, fee ? `with ${money(fee)} delivery` : `${money(cart.total / servings)} a serving`))),
    h('p', { class: 'hint est' }, 'Prices are our estimates, before tax. Your store will differ. ', h('a', { href: 'about.html' }, 'How this works')),
    h('div', { class: 'actions' },
      h('button', { class: 'second', onclick: () => { a = freshAnswers(); go('#q1'); } }, 'New plan'),
      h('button', { class: 'plain', 'data-k': 'mix', onclick: remix }, 'Different meals'),
      h('button', { class: 'plain', 'data-k': 'share', onclick: share }, 'Share'),
      h('button', { class: 'plain', onclick: () => print() }, 'Print'),
      h('button', { class: 'plain', 'data-k': 'ics', onclick: toCalendar }, 'Add to calendar'),
      h('button', { class: 'plain', 'data-k': 'csv', onclick: toSheet }, 'Nutrition sheet')),
    h('div', { class: 'tabs', role: 'group', 'aria-label': 'Show' }, [['meals', 'Meals'], ['cart', `Cart (${buying})`]].map(([id, label]) =>
      h('button', { 'aria-pressed': String(tab === id), 'data-k': 'tab' + id, onclick: () => { tab = id; draw(); } }, label))),
    h('div', { class: 'columns show-' + tab }, mealList(), cartList(cart)));
}

// What one person eats from these meals on an average day, and how that compares with any goal.
function eats(p) {
  const days = new Set(p.slots.map(x => x.date)).size, sum = [0, 0];
  for (const x of p.slots) { const [k, pr] = perServing(recipeById(x.recipe)); sum[0] += k; sum[1] += pr; }
  const kcal = Math.round(sum[0] / days / 10) * 10, protein = Math.round(sum[1] / days);
  const left = p.answers.kcal - kcal, gap = left > 150 ? ` That leaves about ${(Math.round(left / 50) * 50).toLocaleString('en-US')} calories${p.answers.protein > protein ? ` and ${p.answers.protein - protein} g protein` : ''} for ${p.answers.meals.includes('b') ? 'snacks' : 'breakfast and snacks'}.` : '';
  const goal = p.answers.goal === 'numbers' && p.answers.kcal ? ` Your goal is ${p.answers.kcal.toLocaleString('en-US')}${p.answers.protein ? ` and ${p.answers.protein} g` : ''} a day.${gap}` : '';
  return h('p', { class: 'hint' }, `Each person gets about ${kcal.toLocaleString('en-US')} calories and ${protein} g protein a day from these meals.${goal} `, h('a', { href: 'about.html#nutrition' }, 'Estimates'));
}

// Everything the exports need, one entry per meal.
function exportMeals() {
  const { slots, answers } = state.plan;
  return slots.map((x, i) => {
    const r = recipeById(x.recipe), batch = answers.people * (1 + slots.filter(y => y.from === i).length);
    const frozen = x.leftover ? [] : freezeFirst(slots, i);
    return {
      date: x.date, meal: x.meal, name: x.leftover ? `Leftover ${r.name.charAt(0).toLowerCase() + r.name.slice(1)}` : r.name, mins: r.mins, leftover: !!x.leftover,
      note: [frozen.length && `Freeze the ${frozen.map(f => f.name.toLowerCase()).join(' and ')} when you get home. Move it to the fridge the day before.`, r.ahead].filter(Boolean).join(' '),
      items: x.leftover ? [] : Object.entries(r.uses).map(([id, n]) => `${quantity(id, n * batch / 4)} ${recipeName(id)}`),
      steps: x.leftover ? ['Reheat until steaming hot all the way through, 165F.'] : r.steps.map(t => fill(t, batch)),
      nutrition: perServing(r),
    };
  });
}
function toCalendar() {
  const cart = currentCart(), pa = state.plan.answers;
  const list = cart.items.filter(i => !i.owned).map(i => `${INGREDIENTS[i.id].name}, ${packLabel(i)}`).join('\n') + `\n\nAbout ${money(cart.total)}`;
  download('meal-plan.ics', 'text/calendar', calendar({ meals: exportMeals(), shop: { date: state.plan.slots[0].date, store: pa.storeName, list } }));
  toast('Calendar file saved. Open it to add the meals to your calendar.');
}
function toSheet() {
  download('meal-plan-nutrition.csv', 'text/csv', spreadsheet(exportMeals()));
  toast('Nutrition sheet saved. Numbers are per person and are estimates.');
}

function craveLine(p) {
  const n = p.slots.filter(x => craves(p.answers, recipeById(x.recipe))).length;
  return h('p', {}, n ? `${n} meal${n === 1 ? '' : 's'} match your craving for ${p.answers.crave.trim()}.` : `Nothing in this plan matches ${p.answers.crave.trim()}. Try a simpler word, or untick "only from my cuisines".`);
}

function remix() {
  // An old plan gets moved to the coming week instead of being rebuilt for days that are gone.
  const old = state.plan.answers;
  const days = old.days[0] < today() ? nextDays().filter(d => old.weekdays.includes(dateOf(d).getDay())) : old.days;
  const answers = { ...old, days };
  const slots = makePlan(foodOnly(answers), { prefs: state.prefs, recent: state.plan.slots.map(x => x.recipe), history: state.history, have: ownedNow(), today: today() });
  if (!slots) return;
  remember(slots);
  skips = {}; flash = 'all'; round++;
  change({ answers, slots, checked: [] });
  say('New meals picked. Your cart is updated.');
}

const rating = id => state.prefs.tastes[id];
function setRating(id, v) {
  const tastes = { ...state.prefs.tastes };
  if (tastes[id] === v) delete tastes[id]; else tastes[id] = v;
  state.prefs = { ...state.prefs, tastes }; save(state);
  return tastes[id];
}
function rate(i, v) {
  const id = state.plan.slots[i].recipe, now = setRating(id, v);
  if (now === -1) {
    // Take out every copy of it, not just the one that was tapped.
    state.plan.slots.forEach((x, j) => { if (x.recipe === id && j !== i) swap(j); });
    swap(i, "Got it, we won't pick that again.");
    return;
  }
  draw();
  const text = now === 1 ? "Nice. We'll pick more like it." : 'Rating removed.';
  say(text); toast(text);
}

function mealList() {
  const { slots, answers } = state.plan;
  setTimeout(() => { flash = null; });
  const all = slots.map(x => recipeById(x.recipe));
  const photos = all.map(photoFor);
  // Leftovers look like the dinner they came from.
  slots.forEach((x, i) => { if (x.from != null) photos[i] = photos[x.from]; });
  return h('section', { class: 'meals', 'aria-label': 'Meals' }, slots.map((x, i) => {
    const r = all[i], frozen = x.leftover ? [] : freezeFirst(slots, i), when = `${dayName(x.date, 'short')} ${MEALS.find(m => m[0] === x.meal)[1].toLowerCase()}`;
    // A dinner that also makes tomorrow's lunch is cooked for everyone, twice over.
    const extra = slots.filter(y => y.from === i).length, batch = answers.people * (1 + extra);
    const [kcal, protein] = perServing(r);
    const about = x.leftover ? `Leftovers. ${kcal} cal, ${protein} g protein` : `${duration(r.mins)}${r.mins > 120 ? ', mostly hands off' : ''}. ${kcal} cal, ${protein} g protein${extra ? '. Makes tomorrow\'s lunch too' : ''}`;
    const note = [frozen.length && `Freeze the ${frozen.map(f => f.name.toLowerCase()).join(' and ')} when you get home. Move it to the fridge the day before.`, r.ahead].filter(Boolean).join(' ');
    const items = x.leftover ? [] : Object.entries(r.uses).map(([id, n]) => [quantity(id, n * batch / 4), recipeName(id)]);
    const steps = x.leftover ? ['Reheat until steaming hot all the way through, 165F, stirring halfway. In the microwave that is about 2 to 3 minutes a portion.', 'Leftovers keep 3 to 4 days in the fridge. If you made it more than 4 days ago, throw it out.'] : r.steps.map(t => fill(t, batch));
    const open = () => openRecipe({ ...r, steps, about, note, items, photo: photos[i] }, { health: healthLink(r.name, perServing(r)), liked: () => rating(r.id), rate: v => { if (rating(r.id) !== v) { setRating(r.id, v); draw(); toast(v === 1 ? "Nice. We'll pick more like it." : "Got it, we won't pick that again."); } } });
    return h('article', { class: 'meal' + (flash === i || flash === 'all' ? ' fresh' : ''), 'data-k': `meal${i}-${x.recipe}-${round}` },
      h('button', { class: 'card', 'data-k': 'open' + i, onclick: open },
        h('span', { class: 'shot' + (photos[i] ? '' : ' none') }, photos[i] ? picture(photos[i]) : h('span', { class: 'plate', 'aria-hidden': 'true' }, CUISINE_NAMES[r.cuisine] || 'Home cooking'), h('span', { class: 'when' }, when)),
        craves(answers, r) && !x.leftover && h('mark', { class: 'craved' }, 'Craving'),
        h('b', {}, x.leftover ? `Leftover ${r.name.charAt(0).toLowerCase() + r.name.slice(1)}` : r.name), !x.leftover && r.side && h('span', {}, r.side), h('small', {}, about)),
      note && h('p', { class: 'note' }, note),
      h('div', { class: 'cardbar' },
        !x.leftover && h('button', { class: 'plain', 'data-k': 'like' + i, 'aria-pressed': String(rating(r.id) === 1), 'aria-label': `Like ${r.name}`, onclick: () => rate(i, 1) }, rating(r.id) === 1 ? 'Liked' : 'Like'),
        !x.leftover && h('button', { class: 'plain', 'data-k': 'not' + i, 'aria-label': `Never pick ${r.name}`, onclick: () => rate(i, -1) }, 'Not for us'),
        h('button', { class: 'plain', 'data-k': 'swap' + i, 'aria-label': `Swap ${r.name}`, onclick: () => swap(i) }, x.leftover ? 'Make something else' : 'Swap')),
      h('div', { class: 'paper' }, h('ul', {}, items.map(([n, name]) => h('li', {}, `${n} ${name}`))), h('ol', {}, steps.map(t => h('li', {}, t)))));
  }));
}

// "2 cans black beans", not "2 cans canned black beans".
const recipeName = id => { const n = INGREDIENTS[id].name.toLowerCase(); return INGREDIENTS[id].unit === 'can' ? n.replace('canned ', '') : n; };

function swap(i, lead = '') {
  if (state.plan.slots[i].from != null) state.plan = { ...state.plan, slots: state.plan.slots.map((x, k) => k === i ? { date: x.date, meal: x.meal, recipe: x.recipe } : x) };
  const p = state.plan, old = p.slots[i].recipe, was = currentCart(), before = was.total;
  let skip = [...(skips[i] || []), old];
  let slots = swapMeal(p.slots, i, foodOnly(p.answers), { prefs: state.prefs, skip, history: state.history, seed: i + 1 + skip.length * 31, have: ownedNow(), today: today() });
  // Been through them all: start the rotation again.
  if (!slots) { skip = [old]; slots = swapMeal(p.slots, i, foodOnly(p.answers), { prefs: state.prefs, skip, history: state.history, seed: i + 1 + skip.length * 31, have: ownedNow(), today: today() }); }
  if (!slots) { say('Nothing else fits your answers for this meal.'); toast('Nothing else fits your answers for this meal.'); return; }
  skips[i] = skip;
  flash = i;
  state.plan = { ...p, slots };
  // If the new meal needs more of something already ticked off, put it back on the list.
  const now = currentCart();
  change({ checked: p.checked.filter(id => (now.items.find(x => x.id === id)?.packs ?? 0) <= (was.items.find(x => x.id === id)?.packs ?? 0)) });
  focusOn('swap' + i);
  const diff = currentCart().total - before;
  const text = `${lead && lead + ' '}Swapped in ${recipeById(slots[i].recipe).name}. Cart ${Math.abs(diff) < 0.005 ? 'price is the same' : `is ${money(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'}`}.`;
  say(text); toast(text);
}

function cartList(cart) {
  const p = state.plan, own = cart.items.filter(i => i.owned);
  const mark = (id, yes) => {
    change({ have: { ...state.plan.have, [id]: yes } });
    const name = INGREDIENTS[id].name; say(yes ? `${name} moved to things you have.` : `${name} added to the cart.`);
    focusOn((yes ? 'need' : 'have') + id);
  };
  const line = i => {
    const ing = INGREDIENTS[i.id], got = p.checked.includes(i.id);
    return h('li', { class: got ? 'got' : '', 'data-k': 'line' + i.id },
      h('label', {}, h('input', { type: 'checkbox', checked: got, 'data-k': 'got' + i.id, onchange: () => change({ checked: toggle(state.plan.checked, i.id) }) }),
        h('span', {}, ing.name, h('small', {}, i.deal && h('mark', {}, 'Sale'), packLabel(i)))),
      h('button', { class: 'plain small', 'data-k': 'have' + i.id, 'aria-label': `I already have ${ing.name}`, onclick: () => mark(i.id, true) }, 'Have it'),
      findLink(p.answers.store, ing.name) && h('a', { class: 'small', href: findLink(p.answers.store, searchName(ing.name)), target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Find ${ing.name} at ${p.answers.storeName}` }, 'Find'),
      editing === i.id ? priceForm(i) : h('button', { class: 'price', 'data-k': 'price' + i.id, 'aria-label': `${ing.name}, ${money(i.cost)}. Fix this price`, onclick: () => { editing = i.id; draw(); const f = document.getElementById('fix'); f.focus(); f.select(); } }, money(i.cost)));
  };
  const spare = cart.items.filter(i => !i.owned && i.left / (i.packs * i.pack) > 0.2 && INGREDIENTS[i.id].label !== 'per lb' && i.packs * i.pack > 1);
  return h('section', { class: 'cart', 'aria-label': 'Cart' },
    p.answers.method === 'delivery' && delivery(cart),
    AISLES.map(aisle => {
      const items = cart.items.filter(i => !i.owned && INGREDIENTS[i.id].aisle === aisle);
      return items.length > 0 && [h('h2', {}, aisle), h('ul', { class: 'lines' }, items.map(line))];
    }),
    h('button', { class: 'second copy', 'data-k': 'copy', onclick: copyList }, 'Copy list'),
    h('p', { class: 'total' }, h('span', {}, 'Estimated total'), h('b', {}, money(cart.total))),
    h('p', { class: 'hint' }, 'Wrong price? Tap it to fix it. We will remember it for this store.'),
    own.length > 0 && [h('h2', {}, 'Make sure you have enough'), h('ul', { class: 'lines own' }, own.map(i => h('li', {},
      h('span', {}, INGREDIENTS[i.id].name, h('small', {}, `You need ${quantity(i.id, i.need)}${p.stock?.[i.id] && !ownedItems(p.answers).has(i.id) ? ', left from before' : ''}`)),
      h('button', { class: 'plain small', 'data-k': 'need' + i.id, 'aria-label': `Add ${INGREDIENTS[i.id].name} to the cart`, onclick: () => mark(i.id, false) }, 'Buy it'))))],
    spare.length > 0 && h('details', {}, h('summary', {}, 'What will be left over'), h('ul', { class: 'spare' }, spare.map(i => h('li', {}, `${INGREDIENTS[i.id].name}: ${quantity(i.id, i.left)}`)))),
    receipt(cart));
}

const searchName = n => n.replace(/^(Canned|Fresh|Frozen) (?=ginger|diced|black|chick|white|kidney|tuna|coconut)/, '').replace(' or other short pasta', '').replace(' or hot sauce', '');

function delivery(cart) {
  const pa = state.plan.answers, mine = deliveryFor(pa.store, cart.total, pa.member);
  const cost = d => d.none ? 'Not offered' : d.built ? 'In the prices' : d.fee == null ? 'See checkout' : d.fee ? money(d.fee) : 'No fee';
  const line = (name, d, link) => h('li', {}, h('span', {}, link ? h('a', { href: link, target: '_blank', rel: 'noopener noreferrer' }, name) : name, h('small', {}, d.note)), h('b', {}, cost(d)));
  return h('div', { class: 'delivery' }, h('h2', {}, 'Getting it delivered'),
    h('ul', { class: 'lines' }, line(pa.storeName[0].toUpperCase() + pa.storeName.slice(1), mine, HOMES[pa.store])),
    h('details', {}, h('summary', {}, 'Compare delivery fees elsewhere'), h('ul', { class: 'lines' }, deliveryChoices(cart.total, pa.member, pa.store).map(d => line(d.name, d, HOMES[d.id])))),
    h('p', { class: 'hint' }, 'Fees checked in December 2026 and can change. Tips, service fees and higher online prices are not included.'));
}

function priceForm(i) {
  const pa = state.plan.answers, name = INGREDIENTS[i.id].name;
  const done = () => { editing = null; draw(); focusOn('price' + i.id); };
  return h('form', { class: 'fix', onsubmit: e => {
    e.preventDefault();
    const v = parseFloat(document.getElementById('fix').value);
    if (v >= 0 && v < 1000) {
      const prices = state.prefs.prices;
      state.prefs = { ...state.prefs, prices: { ...prices, [pa.store]: { ...prices[pa.store], [i.id]: v } } };
      save(state);
    }
    done();
  }, onkeydown: e => { if (e.key === 'Escape') done(); } },
  h('input', { id: 'fix', type: 'number', inputmode: 'decimal', min: 0, max: 999, step: '0.01', value: i.price.toFixed(2), 'aria-label': `Price of one ${i.byWeight ? 'pound' : 'package'} of ${name}` }),
  h('button', { class: 'second' }, i.byWeight ? 'Save per lb' : i.packs > 1 ? 'Save each' : 'Save'));
}

function receipt(cart) {
  const p = state.plan, store = p.answers.storeName;
  return h('form', { class: 'receipt', onsubmit: e => {
    e.preventDefault();
    const paid = parseFloat(e.target.elements.paid.value);
    if (!(paid > 0) || !cart.total) return;
    const level = learnLevel(paid, cart, p.answers, state.prefs);
    if (!believable(level)) { const no = `${money(paid)} looks too far off for this list. Check the number, and leave out extras.`; say(no); toast(no); return; }
    state.prefs = { ...state.prefs, levels: { ...state.prefs.levels, [p.answers.store]: level } };
    save(state); draw();
    const text = `Thanks. Prices for ${store} now match your receipt.`;
    say(text); toast(text);
  } },
  h('h2', {}, 'Done shopping?'),
  h('label', { for: 'paid' }, `What did this list cost at ${store}? Leave out extras. Next time our prices will be closer.`),
  h('div', { class: 'money' }, h('span', { 'aria-hidden': 'true' }, '$'), h('input', { id: 'paid', name: 'paid', type: 'number', inputmode: 'decimal', min: 1, max: 5000, step: '0.01', required: true }), h('button', { class: 'second' }, 'Save')));
}

function toast(text) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast' }, text);
  document.body.append(t); setTimeout(() => t.remove(), 4000);
}

async function share() {
  const url = toLink(state.plan, location.origin + location.pathname);
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.share) {
    try { await navigator.share({ title: 'Our meal plan', url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('Link copied. Anyone who opens it gets this plan.'); say('Link copied.'); }
  catch { toast('Sharing is blocked in this browser.'); }
}

async function copyList() {
  const cart = currentCart();
  const text = AISLES.map(x => [x, cart.items.filter(i => !i.owned && INGREDIENTS[i.id].aisle === x)]).filter(x => x[1].length)
    .map(([x, items]) => x + '\n' + items.map(i => `${INGREDIENTS[i.id].name}, ${packLabel(i)}`).join('\n')).join('\n\n') + `\n\nAbout ${money(cart.total)} at ${state.plan.answers.storeName}`;
  try { await navigator.clipboard.writeText(text); toast('List copied.'); say('List copied.'); }
  catch { toast('Copying is blocked in this browser. Try Print instead.'); }
}

document.getElementById('forget').addEventListener('click', () => {
  if (!confirm('Erase your plan, answers, ratings and saved prices from this device?')) return;
  forget(); state = load(); a = freshAnswers(); go('#q1'); draw();
});

draw();
loadDeals().then(() => { if (shown === 's3') draw(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { /* no offline copy in this browser */ });
