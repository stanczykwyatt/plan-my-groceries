// "Craving anything?": plain words matched against what a dish is, what it is made of and what
// people call it. Every word typed has to fit, so "chicken soup" means soups with chicken.
import { INGREDIENTS } from './ingredients.js';

const SKIP = new Set('a an the and with some something any anything i im want wanna like really kind of in on for food dish dishes meal meals craving crave me please that this or'.split(' '));

/** Lower case, letters only, and plurals folded so "tacos" finds "taco". */
export function words(text) {
  return String(text).toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean).map(single);
}
function single(w) {
  if (w.length < 4 || /(ss|us|is)$/.test(w)) return w;
  if (w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (/(ches|shes|xes|oes)$/.test(w)) return w.slice(0, -2);
  return w.endsWith('s') ? w.slice(0, -1) : w;
}

// Extra words people use for a kind of dish.
const KIND = {
  soup: 'soup stew broth', toastsoup: 'soup stew broth', noodlesoup: 'soup broth noodle ramen pho', chili: 'chili stew soup', curry: 'curry stew', naancurry: 'curry stew',
  tacos: 'taco', burritos: 'burrito wrap', quesadillas: 'quesadilla cheesy', bowl: 'bowl rice', bibimbap: 'bowl rice korean', friedrice: 'rice fried',
  pasta: 'pasta', orzo: 'pasta orzo', gnocchi: 'pasta gnocchi', eggnoodles: 'noodle pasta', noodles: 'noodle stir fry', ricenoodles: 'noodle stir fry', udon: 'noodle udon',
  cutlets: 'crispy fried cutlet schnitzel', katsu: 'crispy fried katsu cutlet rice', tray: 'sheet pan roast roasted', mash: 'mashed potato comfort',
  flatbread: 'pizza flatbread', stuffedpeppers: 'stuffed pepper', loadedsweet: 'sweet potato loaded', lettucewraps: 'lettuce wrap light',
  couscous: 'couscous bowl', quinoa: 'quinoa bowl', pitas: 'pita wrap sandwich', wrap: 'wrap', pita: 'pita sandwich', sandwich: 'sandwich', salad: 'salad', chipsalad: 'salad',
  burger: 'burger', burger2: 'burger', melt: 'sandwich melt grilled cheesy', ricebowl: 'bowl rice stir fry', pasta4: 'pasta', padthai: 'noodle stir fry', tray2: 'sheet pan roast roasted', pitasandwich: 'pita wrap sandwich',
  scrambled: 'egg breakfast scrambled', parfait: 'yogurt overnight oat', hummus: 'hummus', ramen: 'ramen noodle soup', nachos: 'nacho', enchiladas: 'enchilada', shakshuka: 'egg shakshuka', fruit: 'fruit', potato: 'potato', oatmeal: 'oatmeal porridge oat', yogurt: 'yogurt', pancakes: 'pancake', eggs: 'egg breakfast', quesadilla: 'quesadilla cheesy',
};
const CUISINE = { american: 'american', italian: 'italian', european: 'european french spanish greek', japanese: 'japanese', korean: 'korean', chinese: 'chinese', mexican: 'mexican latin', thai: 'thai', indian: 'indian', middleeast: 'middle eastern' };
const MEAT = new Set(['beef', 'pork', 'chicken', 'turkey', 'fish', 'shellfish']);
// Enough of these to make the whole dish creamy, not just a spoon on top. Amounts are for 4.
const CREAMY = { cream: 0.5, sourcream: 0.75, creamcheese: 3, coconutmilk: 1, yogurt: 0.9, peanutbutter: 4, tahini: 4, pesto: 6 };
const CHEESE = ['cheddar', 'mozzarella', 'parmesan', 'feta', 'paneer', 'halloumi', 'creamcheese'];

/** Every word a recipe answers to. Cached because plans check it thousands of times. */
const known = new Map();
export function vocabulary(r, tags) {
  if (known.has(r.id)) return known.get(r.id);
  const ids = Object.keys(r.uses);
  // Written recipes borrow a photo's kind; generated ones have their own, and the photo means nothing.
  const text = [r.name, r.side, KIND[r.kind], r.id.startsWith('x.') ? '' : KIND[r.photo], CUISINE[r.cuisine], r.sauce, ...ids.map(id => INGREDIENTS[id].name),
    ![...tags].some(t => MEAT.has(t)) && 'vegetarian veggie meatless',
    tags.has('spicy') && 'spicy hot', ids.some(id => r.uses[id] >= (CREAMY[id] ?? Infinity)) && 'creamy', ids.some(id => CHEESE.includes(id)) && 'cheesy cheese',
    r.mins <= 20 && 'quick fast easy', ids.includes('rice') && 'rice', [...tags].filter(t => MEAT.has(t)).join(' '),
  ].filter(Boolean).join(' ');
  const set = new Set(words(text));
  known.set(r.id, set);
  if (known.size > 30000) known.clear();
  return set;
}

/** What was typed, as words to look for, or null if there is nothing to look for. */
export function craving(text) {
  const want = [...new Set(words(text || '').filter(w => !SKIP.has(w)))];
  return want.length ? want : null;
}
export const matches = (want, vocab) => want.every(w => vocab.has(w));
