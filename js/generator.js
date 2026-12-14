// Writes recipes from cooking rules instead of storing them. A dish type (tacos, curry, tray bake...)
// is filled with a protein, two vegetables and a sauce that belong together, and the steps, amounts,
// cooking times and safe temperatures follow from those choices.
//
// A recipe's id spells out its parts, for example "x.bowl.chickenthigh.broccoli.carrot.honeysoy",
// so a saved plan rebuilds exactly and nothing but the id is ever stored.

// amount: for 4 servings. pan and tray: minutes. styles: which cuisines it suits.
const PROTEINS = {
  chickenbreast: { word: 'chicken', n: 1.25, styles: 'asian mexican mediterranean italian indian comfort', prep: 'Cut the chicken breast into bite sized pieces.', pan: 8, tray: 18, safe: 'until it reaches 165F inside' },
  chickenthigh: { word: 'chicken', n: 1.25, styles: 'asian mexican mediterranean italian indian comfort', prep: 'Cut the chicken thighs into bite sized pieces.', pan: 9, tray: 20, safe: 'until it reaches 165F inside' },
  groundbeef: { word: 'beef', n: 1, styles: 'asian mexican italian comfort', prep: 'Break the ground beef into chunks.', pan: 8, safe: 'breaking it up, until no pink is left and it reaches 160F' },
  porkchop: { word: 'pork', n: 1.25, styles: 'asian mexican comfort mediterranean', prep: 'Cut the pork chops off any bone and into thin strips.', pan: 6, tray: 12, safe: 'until it reaches 145F inside, then let it rest 3 minutes' },
  sausage: { word: 'sausage', n: 1, styles: 'italian comfort', prep: 'Cut the sausage into chunks.', pan: 10, tray: 22, safe: 'until it reaches 160F inside' },
  shrimp: { word: 'shrimp', n: 1, styles: 'asian mexican mediterranean italian indian', prep: 'Thaw the shrimp in cold water for 10 minutes, then pat dry.', pan: 4, safe: 'until pink and firm all the way through' },
  salmon: { word: 'salmon', n: 1.25, styles: 'asian mediterranean', prep: 'Cut the salmon into large cubes.', pan: 6, tray: 12, safe: 'until it flakes and reaches 145F' },
  tofu: { word: 'tofu', n: 14, styles: 'asian indian', prep: 'Cut the tofu into cubes and pat them very dry.', pan: 9, tray: 25, safe: 'until golden on most sides' },
  chickpeas: { word: 'chickpea', n: 2, styles: 'mediterranean indian', prep: 'Drain and rinse the chickpeas.', pan: 5, tray: 22, safe: 'until lightly crisp' },
  blackbeans: { word: 'black bean', n: 2, styles: 'mexican', prep: 'Drain and rinse the black beans.', pan: 4, safe: 'until hot through' },
  whitebeans: { word: 'white bean', n: 2, styles: 'italian mediterranean', prep: 'Drain and rinse the white beans.', pan: 4, safe: 'until hot through' },
};
const ALL = 'asian mexican mediterranean italian indian comfort';
const VEG = {
  broccoli: { word: 'broccoli', n: 1, prep: 'the broccoli into small florets', pan: 6, tray: 18, styles: 'asian italian comfort mediterranean' },
  pepper: { word: 'peppers', n: 1, prep: 'the bell pepper into strips', pan: 6, tray: 20, styles: ALL },
  carrot: { word: 'carrots', n: 3, prep: 'the carrots into thin slices', pan: 7, tray: 25, styles: 'asian indian comfort mediterranean' },
  zucchini: { word: 'zucchini', n: 1, prep: 'the zucchini into half moons', pan: 5, tray: 18, styles: 'mexican italian mediterranean indian' },
  mushroom: { word: 'mushrooms', n: 8, prep: 'the mushrooms into slices', pan: 7, tray: 18, styles: 'asian italian comfort' },
  cabbage: { word: 'cabbage', n: 0.25, prep: 'the cabbage into thin ribbons', pan: 6, tray: 20, styles: 'asian mexican comfort indian' },
  spinach: { word: 'spinach', n: 3, pan: 1, styles: 'italian mediterranean indian', late: true },
  corn: { word: 'corn', n: 1.25, pan: 4, styles: 'mexican comfort', late: true },
  peas: { word: 'peas', n: 1.25, pan: 4, styles: 'asian italian indian', late: true },
  sweetpotato: { word: 'sweet potato', n: 1.5, prep: 'the sweet potato into half inch cubes', pan: 13, tray: 28, styles: 'mexican indian comfort mediterranean' },
};
// mix: how the sauce comes together. add: what to do with it in a hot pan.
const SAUCES = {
  honeysoy: { word: 'Honey soy', style: 'asian', uses: { soysauce: 4, honey: 2, garlic: 3, ginger: 1 }, mix: 'Stir together the soy sauce, honey, chopped garlic and grated ginger.' },
  peanut: { word: 'Peanut lime', style: 'asian', uses: { peanutbutter: 5, soysauce: 3, lime: 1, honey: 1, garlic: 2 }, mix: 'Whisk the peanut butter, soy sauce, lime juice, honey and chopped garlic with enough warm water to pour.' },
  sriracha: { word: 'Spicy garlic', style: 'asian', spicy: true, uses: { soysauce: 4, hotsauce: 2, sugar: 1, garlic: 5 }, mix: 'Stir together the soy sauce, hot sauce, sugar and chopped garlic.' },
  gingerscallion: { word: 'Ginger and green onion', style: 'asian', uses: { soysauce: 4, ginger: 2, greenonion: 4, vinegar: 1, sugar: 1 }, mix: 'Stir together the soy sauce, vinegar, sugar, grated ginger and sliced green onions.' },
  chililime: { word: 'Chili lime', style: 'mexican', uses: { chilipowder: 3, cumin: 1, lime: 2, garlic: 2, salt: 1 }, mix: 'Mix the chili powder, cumin, salt, chopped garlic and lime juice with a splash of water.' },
  salsa: { word: 'Salsa', style: 'mexican', uses: { salsa: 1.25, cumin: 1, salt: 0.5 }, mix: 'Stir the cumin and salt into the salsa.' },
  smoky: { word: 'Smoky', style: 'mexican', uses: { paprika: 2, chilipowder: 1, cumin: 1, garlic: 3, vinegar: 1, salt: 1 }, mix: 'Mix the smoked paprika, chili powder, cumin, salt, chopped garlic and vinegar with a splash of water.' },
  lemongarlic: { word: 'Lemon garlic', style: 'mediterranean', uses: { lemon: 1.5, garlic: 5, italian: 2, salt: 1 }, mix: 'Mix the lemon juice, chopped garlic, Italian seasoning and salt.' },
  cuminlemon: { word: 'Cumin lemon', style: 'mediterranean', uses: { cumin: 2, paprika: 1, lemon: 1, garlic: 3, salt: 1 }, mix: 'Mix the cumin, smoked paprika, lemon juice, chopped garlic and salt.' },
  honeymustard: { word: 'Honey mustard', style: 'comfort', uses: { mustard: 4, honey: 3, garlic: 2, salt: 0.75 }, mix: 'Stir together the mustard, honey, chopped garlic and salt.' },
  bbq: { word: 'BBQ', style: 'comfort', uses: { bbq: 0.75, vinegar: 1, salt: 0.5 }, mix: 'Stir the vinegar and salt into the barbecue sauce.' },
  marinara: { word: 'Tomato', style: 'italian', uses: { marinara: 2.5, garlic: 2, italian: 1 }, mix: 'Stir the chopped garlic and Italian seasoning into the marinara.' },
  pesto: { word: 'Pesto', style: 'italian', uses: { pesto: 8, lemon: 0.5 }, mix: 'Stir the lemon juice into the pesto.' },
  creamytomato: { word: 'Creamy tomato', style: 'italian', uses: { marinara: 2, creamcheese: 4, garlic: 2 }, mix: 'Stir the cream cheese and chopped garlic into the marinara. It will smooth out once it is hot.' },
  garlicbutter: { word: 'Garlic butter', style: 'italian', uses: { butter: 4, garlic: 5, lemon: 1, italian: 1, salt: 0.5 }, mix: 'Mix the soft butter with the chopped garlic, lemon juice, Italian seasoning and salt.' },
  coconut: { word: 'Coconut', style: 'indian', uses: { coconutmilk: 1, curry: 5, garlic: 3, ginger: 1, salt: 1 }, mix: 'Have the coconut milk, curry powder, chopped garlic, grated ginger and salt ready.' },
  tomatocurry: { word: 'Tomato', style: 'indian', uses: { dicedtomato: 1, curry: 4, cumin: 1, garlic: 3, ginger: 1, yogurt: 0.5, salt: 1 }, mix: 'Have the canned tomatoes, curry powder, cumin, chopped garlic, grated ginger and salt ready. The yogurt goes in at the end.' },
};

const RICE = 'Cook the rice with twice as much water, covered on low heat, for 15 minutes. Let it sit, covered, until you need it.';
const pastaStep = (what, gap) => `Boil the ${what} in salted water until just tender${gap}. Save a mug of the water, then drain.`;

// Main dishes. Each turns parts into ingredients and steps.
const DISHES = {
  bowl: { plural: 'rice bowls', photo: 'bowl', gear: [['stove', 'pan', 'pot']], mins: 30, effort: 2, meals: 'ld', sauces: 'honeysoy peanut sriracha gingerscallion chililime lemongarlic cuminlemon honeymustard bbq smoky', uses: { rice: 1.5, oil: 2 }, first: RICE, last: 'Spoon everything over the rice.' },
  noodles: { plural: 'noodles', photo: 'noodles', gear: [['stove', 'pan', 'pot']], mins: 25, effort: 2, meals: 'ld', sauces: 'honeysoy peanut sriracha gingerscallion', uses: { spaghetti: 12, oil: 2 }, first: pastaStep('spaghetti', ''), last: 'Add the spaghetti and toss over high heat until everything is coated. Loosen it with a little of the saved water.' },
  tacos: { plural: 'tacos', photo: 'tacos', gear: [['stove', 'pan']], mins: 25, effort: 2, meals: 'ld', sauces: 'chililime salsa smoky', uses: { corntortilla: 12, oil: 2, yogurt: 0.5 }, last: 'Warm the tortillas in a dry pan. Fill them and top with a spoon of yogurt.' },
  burritos: { plural: 'burritos', photo: 'wrap', gear: [['stove', 'pan', 'pot']], mins: 35, effort: 2, meals: 'ld', sauces: 'chililime salsa smoky', uses: { tortilla: 4, rice: 1, cheddar: 0.75, oil: 2 }, first: RICE, last: 'Fill the tortillas with rice, the filling and cheddar, then roll them up.' },
  pasta: { plural: 'pasta', photo: 'pasta', gear: [['stove', 'pan', 'pot']], mins: 25, effort: 2, meals: 'ld', sauces: 'marinara pesto creamytomato garlicbutter', uses: { penne: 12, parmesan: 0.25, oil: 1, salt: 1 }, first: pastaStep('pasta', ''), last: 'Toss in the pasta with a splash of the saved water and top with parmesan.' },
  curry: { plural: 'curry', photo: 'curry', gear: [['stove', 'pan', 'pot']], mins: 40, effort: 2, meals: 'ld', sauces: 'coconut tomatocurry', uses: { rice: 1.5, onion: 1, oil: 2 }, first: RICE, curry: true },
  tray: { plural: 'tray bake', photo: 'tray', gear: [['oven', 'sheet']], mins: 45, effort: 2, meals: 'd', sauces: 'honeysoy chililime smoky lemongarlic cuminlemon honeymustard bbq', uses: { potato: 1.5, oil: 3 }, tray: true },
  soup: { plural: 'soup', photo: 'soup', gear: [['stove', 'pot']], mins: 35, effort: 2, meals: 'ld', sauces: 'marinara lemongarlic cuminlemon', uses: { broth: 5, onion: 1, potato: 1, oil: 2, bread: 4 }, soup: true },
  friedrice: { plural: 'fried rice', photo: 'friedrice', gear: [['stove', 'pan', 'pot']], mins: 35, effort: 3, meals: 'ld', sauces: 'honeysoy sriracha gingerscallion', uses: { rice: 1.5, egg: 3, oil: 3 }, first: 'Cook the rice with twice as much water, covered on low heat, for 15 minutes. Spread it on a plate to steam dry.', last: 'Push everything aside, scramble the beaten eggs in the gap until firm, then add the rice and fry on high heat until hot.' },
};

// No cooking: something ready to eat, two crunchy things, a dressing and something to hold it.
const READY = {
  rotisserie: { word: 'chicken', n: 2.5, prep: 'Shred the rotisserie chicken.' },
  tuna: { word: 'tuna', n: 3, prep: 'Drain the tuna and flake it.' },
  chickpeas: { word: 'chickpea', n: 2, prep: 'Drain and rinse the chickpeas, then mash them roughly.' },
  ham: { word: 'ham', n: 9, prep: 'Slice the ham into strips.' },
  whitebeans: { word: 'white bean', n: 2, prep: 'Drain and rinse the white beans, then mash them roughly.' },
};
const CRUNCH = {
  cucumber: { word: 'cucumber', n: 1, prep: 'Slice the cucumber.' }, romaine: { word: 'romaine', n: 0.5, prep: 'Chop the romaine.' },
  tomato: { word: 'tomato', n: 2, prep: 'Dice the tomato.' }, pepper: { word: 'pepper', n: 1, prep: 'Slice the bell pepper thin.' },
  carrot: { word: 'carrot', n: 2, prep: 'Grate the carrots.' }, cabbage: { word: 'cabbage', n: 0.25, prep: 'Slice the cabbage very thin.' },
  avocado: { word: 'avocado', n: 1.5, prep: 'Slice the avocado.' }, apple: { word: 'apple', n: 1, prep: 'Slice the apple thin.' },
};
const DRESSINGS = {
  ranchish: { word: 'Lemon yogurt', style: 'mediterranean', uses: { yogurt: 0.75, lemon: 0.5, garlic: 1, salt: 0.5 }, mix: 'Stir together the yogurt, lemon juice, finely chopped garlic and salt.' },
  mustardmayo: { word: 'Honey mustard', style: 'comfort', uses: { mayo: 4, mustard: 2, honey: 1, salt: 0.25 }, mix: 'Stir together the mayo, mustard, honey and salt.' },
  oillemon: { word: 'Lemon herb', style: 'mediterranean', uses: { oil: 3, lemon: 1, italian: 1, salt: 0.75 }, mix: 'Stir together the oil, lemon juice, Italian seasoning and salt.' },
  salsayog: { word: 'Salsa', style: 'mexican', uses: { salsa: 0.75, lime: 1, cumin: 0.5, salt: 0.25 }, mix: 'Stir the lime juice, cumin and salt into the salsa.' },
  pestomayo: { word: 'Pesto', style: 'italian', uses: { pesto: 4, mayo: 2 }, mix: 'Stir the pesto into the mayo.' },
};
const HOLDERS = {
  wrap: { plural: 'wraps', photo: 'wrap', uses: { tortilla: 4 }, last: 'Roll everything up in the tortillas.' },
  pita: { plural: 'pitas', photo: 'wrap', uses: { pita: 4 }, last: 'Stuff everything into the pitas.' },
  sandwich: { plural: 'sandwiches', photo: 'sandwich', uses: { bread: 8 }, last: 'Pile everything between slices of bread.' },
  salad: { plural: 'salad', photo: 'salad', uses: { romaine: 1, bread: 4 }, last: 'Toss everything with the chopped romaine and eat it with the bread.' },
};

// Breakfasts.
const FRUIT = {
  banana: { word: 'banana', n: 3, prep: 'Slice the bananas.' }, apple: { word: 'apple', n: 2, prep: 'Chop the apples small.' }, berries: { word: 'berry', n: 2, prep: 'Thaw the berries in the fridge overnight, or for a minute in the microwave.' },
};
const FLAVOR = {
  peanut: { word: 'Peanut butter', uses: { peanutbutter: 6 }, say: 'Stir in the peanut butter.' },
  cinnamon: { word: 'Cinnamon', uses: { cinnamon: 2, sugar: 2 }, say: 'Stir in the cinnamon and sugar.' },
  honey: { word: 'Honey', uses: { honey: 3 }, say: 'Drizzle with the honey.' },
};
const OATS = {
  hot: { word: 'oatmeal', photo: 'oatmeal', gear: [['microwave'], ['stove', 'pot']], uses: { oats: 2, salt: 0.25 }, step: 'Cook the oats and salt with twice as much water: about 2 minutes per bowl in the microwave, or 5 minutes in a pot, stirring.' },
  milky: { word: 'creamy oatmeal', photo: 'oatmeal', gear: [['microwave'], ['stove', 'pot']], uses: { oats: 2, milk: 2, salt: 0.25 }, step: 'Cook the oats and salt with the milk and the same amount of water: about 2 minutes per bowl in the microwave, or 5 minutes in a pot, stirring.' },
  cold: { word: 'overnight oats', photo: 'yogurt', gear: [[]], uses: { oats: 2, milk: 2, yogurt: 1 }, step: 'The night before, stir the oats, milk and yogurt together. Cover and refrigerate.' , ahead: true },
  yogurt: { word: 'yogurt bowl', photo: 'yogurt', gear: [[]], uses: { yogurt: 4, oats: 0.5 }, step: 'Spoon the yogurt into bowls and sprinkle with the oats.' },
};
const EGGVEG = ['pepper', 'mushroom', 'spinach', 'zucchini', 'corn'];
const EGGCHEESE = { cheddar: 0.75, feta: 0.5, mozzarella: 0.75 };
const EGGBREAD = { tortilla: ['egg wraps', 4, 'Roll up in the tortillas.', 'wrap'], bread: ['eggs on toast', 8, 'Pile onto the toasted bread.', 'eggs'], corntortilla: ['egg tacos', 8, 'Fold into the warmed tortillas.', 'tacos'], pita: ['egg pitas', 4, 'Stuff into the pitas.', 'eggs'] };

const cap = s => s[0].toUpperCase() + s.slice(1);
const add = (...sets) => { const out = {}; for (const s of sets) for (const k in s) out[k] = (out[k] || 0) + s[k]; return out; };
const fits = (x, style) => x.styles.split(' ').includes(style);
const both = (x, y) => `${x} and ${y}`;
const listed = xs => xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;
const mins = n => `${n} minute${n === 1 ? '' : 's'}`;

function cutStep(protein, veg) {
  const cuts = veg.filter(v => v.prep).map(v => v.prep);
  return (cuts.length ? `Cut ${cuts.join(', and ')}. ` : '') + protein.prep;
}

function main([kind, pid, v1, v2, sid]) {
  const d = DISHES[kind], p = PROTEINS[pid], s = SAUCES[sid], veg = [VEG[v1], VEG[v2]];
  const uses = add(d.uses, { [pid]: p.n, [v1]: veg[0].n, [v2]: veg[1].n }, s.uses);
  const hard = veg.filter(v => !v.late), late = veg.filter(v => v.late);
  const names = vs => vs.map(v => v.word).join(' and ');
  const start = pid.endsWith('beans') || pid === 'chickpeas';
  const steps = [];
  if (d.tray) {
    // The slowest things go in first so everything finishes together.
    const pword = start ? p.word + 's' : p.word;
    const timed = [[40, 'potatoes'], ...veg.map(v => [v.tray, v.word]), [p.tray, pword]].sort((x, y) => y[0] - x[0]);
    const groups = [];
    for (const [t, w] of timed) groups.length && groups.at(-1).t - t < 4 ? groups.at(-1).what.push(w) : groups.push({ t, what: [w] });
    steps.push(`Heat the oven to 425F. ${cutStep(p, veg)} Cut the potatoes into small chunks.`);
    steps.push(`${s.mix} Coat the potatoes, vegetables and ${pword} in the oil, keeping them apart for now.`);
    groups.forEach((g, i) => {
      const more = g.t - (groups[i + 1]?.t ?? 0), final = i === groups.length - 1;
      steps.push(`${i ? 'Add' : 'Spread'} the ${listed(g.what)} ${i ? 'to' : 'on'} the baking sheet and roast for ${more} minutes${final ? `, ${p.safe}. Spoon the sauce over for the last 5 minutes` : ''}.`);
    });
  } else if (d.curry) {
    steps.push(d.first, `${cutStep(p, veg)} Dice the onion. ${s.mix}`);
    steps.push(`Cook the onion in the oil over medium heat for 5 minutes. Add the curry powder, ${uses.cumin ? 'cumin, ' : ''}garlic and ginger and stir for 1 minute.`);
    steps.push(`Add the ${uses.coconutmilk ? 'coconut milk' : 'tomatoes'}, salt and half a can of water.${hard.length ? ` Add the ${names(hard)} and simmer, covered, for ${Math.max(...hard.map(v => v.pan))} minutes.` : ''}`);
    steps.push(`Add the ${start ? p.word + 's' : p.word}${late.length ? ` and ${names(late)}` : ''} and simmer about ${p.pan + 2} minutes, ${start || pid === 'tofu' ? 'until hot through' : p.safe}.${uses.yogurt ? ' Take it off the heat and stir in the yogurt.' : ''} Serve over the rice.`);
  } else if (d.soup) {
    const tomato = sid === 'marinara';
    steps.push(`${cutStep(p, veg)} Dice the onion and the potatoes. ${tomato ? '' : s.mix}`.trim());
    steps.push(`Cook the onion${start ? '' : ` and ${p.word}`} in the oil over medium heat for ${start ? 5 : p.pan} minutes${start ? '' : `, ${p.safe}`}.`);
    steps.push(`Add the ${listed(['broth', ...(tomato ? ['marinara', 'chopped garlic', 'Italian seasoning'] : []), 'potatoes', ...hard.map(v => v.word)])}. Simmer 15 minutes, until the potatoes are soft.`);
    steps.push(`${start || late.length ? `Add the ${[...(start ? [p.word + 's'] : []), ...late.map(v => v.word)].join(' and ')} and cook 4 more minutes. ` : ''}${tomato ? '' : 'Stir in the lemon and spice mix. '}Serve with the bread, toasted if you like.`);
  } else {
    if (d.first) steps.push(d.first);
    steps.push(`${cutStep(p, veg)} ${s.mix}`);
    steps.push(`Cook the ${start ? p.word + 's' : p.word} in half the oil over medium high heat for about ${p.pan} minutes, ${p.safe}. Move to a clean plate.`);
    steps.push((hard.length ? `Cook the ${names(hard)} in the rest of the oil for about ${Math.max(...hard.map(v => v.pan))} minutes, until tender.${late.length ? ` Add the ${names(late)} for the last ${mins(Math.max(...late.map(v => v.pan)))}.` : ''}` : `Cook the ${names(late)} in the rest of the oil for ${mins(Math.max(...late.map(v => v.pan)))}.`) + ` Return the ${start ? p.word + 's' : p.word}, add the sauce and stir for 1 to 2 minutes until hot.`);
    steps.push(d.last);
  }
  const tail = `with ${both(veg[0].word, veg[1].word)}`;
  return {
    name: `${s.word} ${p.word} ${d.plural}`, side: tail, kind, sauce: s.word, style: s.style, meals: d.meals.split(''), effort: d.effort,
    mins: d.mins + (veg.some(v => v.pan > 10) && !d.tray ? 5 : 0), gear: d.gear, uses, steps, spicy: !!s.spicy, photo: pid === 'salmon' && d.tray ? 'salmon' : d.photo,
  };
}

function cold([hold, pid, c1, c2, did]) {
  const h = HOLDERS[hold], p = READY[pid], d = DRESSINGS[did];
  return {
    name: `${d.word} ${p.word} ${h.plural}`, side: `with ${both(CRUNCH[c1].word, CRUNCH[c2].word)}`, kind: hold, sauce: d.word, style: d.style, meals: hold === 'salad' ? ['l', 'd'] : ['l'],
    effort: 1, mins: 12, gear: [[]], uses: add(h.uses, { [pid]: p.n, [c1]: CRUNCH[c1].n, [c2]: CRUNCH[c2].n }, d.uses),
    steps: [`${p.prep} ${CRUNCH[c1].prep} ${CRUNCH[c2].prep}`, `${d.mix} Mix it with the ${p.word}${/pea|bean/.test(p.word) ? 's' : ''}.`, h.last], spicy: false, photo: h.photo,
  };
}

function oats([base, fruit, flavor]) {
  const b = OATS[base], f = FRUIT[fruit], v = FLAVOR[flavor];
  return {
    name: `${v.word} ${f.word} ${b.word}`, kind: base, style: 'any', meals: ['b'], effort: 1, mins: 8, gear: b.gear, uses: add(b.uses, { [fruit]: f.n }, v.uses),
    steps: [b.step, `${f.prep} ${v.say} Top with the fruit.`], spicy: false, photo: b.photo, ahead: b.ahead ? 'Make this the night before.' : null,
  };
}

function eggs([veg, cheese, bread]) {
  const v = VEG[veg], [what, n, last, photo] = EGGBREAD[bread];
  return {
    name: `${cap(v.word)} and ${cheese} ${what}`, kind: 'eggs', style: cheese === 'feta' ? 'mediterranean' : 'comfort', meals: ['b'], effort: 2, mins: 15, gear: [['stove', 'pan']],
    uses: { egg: 8, [veg]: v.n, [cheese]: EGGCHEESE[cheese], [bread]: n, oil: 1, salt: 0.5 },
    steps: [`${v.prep ? `Cut ${v.prep}. ` : ''}Cook the ${v.word} in the oil over medium heat for ${mins(v.pan)}. Beat the eggs with the salt.`, `Pour in the eggs and stir slowly until fully set, with no liquid left. Sprinkle in the ${cheese}.`, last], spicy: false, photo,
  };
}

const KINDS = { x: main, c: cold, o: oats, e: eggs };

function* combos() {
  for (const kind in DISHES) for (const sid of DISHES[kind].sauces.split(' ')) {
    const style = SAUCES[sid].style, d = DISHES[kind];
    const ps = Object.keys(PROTEINS).filter(p => fits(PROTEINS[p], style) && (!d.tray || PROTEINS[p].tray)
      && !(d.soup && ['salmon', 'shrimp', 'tofu', 'porkchop'].includes(p)) && !(p === 'salmon' && ['noodles', 'friedrice'].includes(kind))
      && !(p === 'porkchop' && d.curry) && !(p === 'shrimp' && kind === 'burritos') && !(sid === 'pesto' && p === 'groundbeef') && !(sid === 'peanut' && ['groundbeef', 'salmon'].includes(p)) && !(sid === 'creamytomato' && p === 'whitebeans'));
    const vs = Object.keys(VEG).filter(v => fits(VEG[v], style) && (!d.tray || VEG[v].tray));
    for (const p of ps) for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) yield ['x', kind, p, vs[i], vs[j], sid];
  }
  const cs = Object.keys(CRUNCH);
  for (const h in HOLDERS) for (const p in READY) for (const d in DRESSINGS) for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
    const pair = [cs[i], cs[j]];
    if (pair.includes('apple') && (d !== 'mustardmayo' || p === 'tuna' || pair.includes('tomato') || pair.includes('avocado'))) continue;
    if (h === 'salad' && pair.includes('romaine')) continue;
    if (d === 'salsayog' && ['tuna', 'ham', 'whitebeans'].includes(p)) continue;
    if (h === 'salad' && p === 'ham' && d === 'ranchish') continue;
    yield ['c', h, p, ...pair, d];
  }
  for (const b in OATS) for (const f in FRUIT) for (const v in FLAVOR) if (!(f === 'berries' && v === 'cinnamon')) yield ['o', b, f, v];
  for (const v of EGGVEG) for (const c in EGGCHEESE) for (const b in EGGBREAD) if (!(c === 'feta' && (v === 'corn' || b === 'corntortilla')) && !(c === 'mozzarella' && b === 'corntortilla')) yield ['e', v, c, b];
}

/** Every id the rules allow. */
export const GENERATED_IDS = [...combos()].map(c => c.join('.'));
const known = new Set(GENERATED_IDS);
const made = new Map();

/** Build one recipe from its id, or undefined if the rules don't allow it. */
export function generate(id) {
  if (!known.has(id)) return undefined;
  if (!made.has(id)) { const [k, ...parts] = id.split('.'); made.set(id, { id, ...KINDS[k](parts) }); }
  return made.get(id);
}
