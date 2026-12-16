// Writes recipes from cooking rules instead of storing them. A dish (tacos, curry, tray bake...) gets a
// protein, one or two vegetables, a sauce and a topping that belong together. The steps, amounts,
// times and safe temperatures follow from those choices.
//
// A recipe's id spells out its parts, like "x.bowl.chickenthigh.broccoli.carrot.honeysoy.peanuts", so a
// saved plan rebuilds exactly and nothing but the id is ever stored. "-" means that part is left out.
// The dish, protein and sauce together are the recipe's signature: what makes dinner feel new.

// Amounts everywhere are for 4 servings, in each ingredient's own unit (see ingredients.js).
const CUT = 'until it reaches 165F inside';
const PROTEINS = {
  chickenbreast: { word: 'chicken', n: 1.25, styles: 'asian mexican mediterranean italian indian comfort', prep: 'Cut the chicken breast into bite sized pieces.', pan: 7, tray: 14, safe: CUT },
  chickenthigh: { word: 'chicken', n: 1.25, styles: 'asian mexican mediterranean italian indian comfort', prep: 'Cut the chicken thighs into bite sized pieces.', pan: 9, tray: 18, safe: CUT },
  groundbeef: { word: 'beef', n: 1, styles: 'asian mexican italian comfort mediterranean', prep: '', pan: 8, safe: 'breaking it up near the end, until no pink is left and it reaches 160F', ground: true },
  groundturkey: { word: 'turkey', n: 1, styles: 'asian mexican italian comfort', prep: '', pan: 8, safe: 'breaking it up near the end, until it reaches 165F', ground: true },
  groundpork: { word: 'pork', n: 1, styles: 'asian mexican', prep: '', pan: 8, safe: 'breaking it up near the end, until no pink is left and it reaches 160F', ground: true },
  porkchop: { word: 'pork', n: 1.25, styles: 'asian mexican comfort mediterranean', prep: 'Cut the pork off any bone and into thin strips.', pan: 5, tray: 8, safe: 'until it reaches 145F, then let it rest 3 minutes' },
  steak: { word: 'steak', n: 1.25, styles: 'asian mexican mediterranean comfort', prep: 'Cut the steak into thin strips, against the grain.', pan: 3, safe: 'until browned with no red left' },
  sausage: { word: 'sausage', n: 1, styles: 'italian comfort', prep: 'Cut the sausage into chunks.', pan: 10, tray: 22, safe: 'until it reaches 160F inside' },
  smokedsausage: { word: 'smoked sausage', n: 13, styles: 'comfort', prep: 'Slice the smoked sausage into coins.', pan: 6, tray: 18, safe: 'until browned at the edges and steaming hot' },
  shrimp: { word: 'shrimp', n: 1, styles: 'asian mexican mediterranean italian indian comfort', prep: 'Thaw the shrimp in cold water for 10 minutes, then pat dry.', pan: 4, safe: 'until pink and firm all the way through' },
  salmon: { word: 'salmon', n: 1.25, styles: 'asian mediterranean comfort', prep: 'Cut the salmon into large cubes.', pan: 6, tray: 9, safe: 'until it flakes and reaches 145F' },
  tofu: { word: 'tofu', n: 14, styles: 'asian indian mexican mediterranean comfort', prep: 'Cut the tofu into cubes and press them dry with a towel.', pan: 9, tray: 25, safe: 'until crisp and golden on most sides', veg: true },
  chickpeas: { word: 'chickpeas', one: 'chickpea', n: 2, styles: 'mediterranean indian italian comfort mexican', prep: 'Drain, rinse and dry the chickpeas.', pan: 6, tray: 22, safe: 'until crisp at the edges', veg: true },
  blackbeans: { word: 'black beans', one: 'black bean', n: 2, styles: 'mexican', prep: 'Drain and rinse the black beans.', pan: 4, safe: 'until hot through', veg: true },
  whitebeans: { word: 'white beans', one: 'white bean', n: 2, styles: 'italian mediterranean comfort', prep: 'Drain and rinse the white beans.', pan: 4, safe: 'until hot through', veg: true },
  lentils: { word: 'lentils', one: 'lentil', n: 1.25, styles: 'mediterranean indian italian mexican', prep: 'Simmer the lentils in plenty of water until just tender, 20 to 25 minutes, then drain.', pan: 4, safe: 'until hot through', veg: true, slow: 15 },
  kidneybeans: { word: 'kidney beans', one: 'kidney bean', n: 2, styles: 'mexican indian comfort', prep: 'Drain and rinse the kidney beans.', pan: 4, safe: 'until hot through', veg: true },
  tempeh: { word: 'tempeh', n: 16, styles: 'asian comfort mexican', prep: 'Crumble the tempeh into small pieces.', pan: 8, safe: 'until deep golden and crisp', veg: true },
  plantground: { word: 'plant based ground', n: 1, styles: 'asian mexican italian comfort mediterranean', prep: '', pan: 8, safe: 'breaking it up near the end, until browned and 165F', ground: true },
  paneer: { word: 'paneer', n: 12, styles: 'indian', prep: 'Cut the paneer into cubes.', pan: 6, safe: 'until golden on two sides', veg: true },
  halloumi: { word: 'halloumi', n: 8, styles: 'mediterranean italian', prep: 'Slice the halloumi and pat it dry.', pan: 4, safe: 'until golden on both sides', veg: true },
  edamame: { word: 'edamame', n: 2.5, styles: 'asian', prep: 'Rinse the frozen edamame under warm water.', pan: 4, safe: 'until hot through', veg: true },
};

const ANY = 'asian mexican mediterranean italian indian comfort';
// pan and tray are minutes. late: goes in at the end of cooking.
const VEG = {
  broccoli: { word: 'broccoli', n: 1.5, prep: 'the broccoli into small florets', pan: 6, tray: 18, styles: 'asian italian comfort mediterranean' },
  pepper: { word: 'peppers', n: 1.5, prep: 'the bell pepper into strips', pan: 6, tray: 20, styles: ANY },
  carrot: { word: 'carrots', n: 3, root: 1, prep: 'the carrots into thin slices', pan: 7, tray: 25, styles: 'asian indian comfort mediterranean' },
  zucchini: { word: 'zucchini', n: 1.5, prep: 'the zucchini into half moons', pan: 5, tray: 18, styles: 'mexican italian mediterranean indian' },
  mushroom: { word: 'mushrooms', n: 8, prep: 'the mushrooms into thick slices', pan: 8, tray: 18, styles: 'asian italian comfort' },
  cabbage: { word: 'cabbage', n: 0.3, prep: 'the cabbage into thin ribbons', pan: 6, tray: 20, styles: 'asian mexican comfort indian' },
  greenbean: { word: 'green beans', n: 10, prep: 'the green beans in half', pan: 7, tray: 18, styles: 'asian italian mediterranean comfort indian' },
  asparagus: { word: 'asparagus', n: 14, prep: 'the asparagus into short pieces, without the woody ends', pan: 5, tray: 12, styles: 'asian italian mediterranean comfort' },
  cauliflower: { word: 'cauliflower', n: 0.6, root: 1, prep: 'the cauliflower into small florets', pan: 9, tray: 25, styles: 'indian mediterranean mexican italian' },
  eggplant: { word: 'eggplant', n: 1, prep: 'the eggplant into small cubes', pan: 10, tray: 25, styles: 'asian italian mediterranean indian' },
  brussels: { word: 'Brussels sprouts', n: 12, prep: 'the Brussels sprouts in quarters', pan: 9, tray: 22, styles: 'comfort asian italian' },
  snappea: { word: 'snap peas', n: 8, prep: 'the strings off the snap peas', pan: 4, styles: 'asian' },
  bokchoy: { word: 'bok choy', n: 12, prep: 'the bok choy into quarters and rinse it well', pan: 5, styles: 'asian' },
  sweetpotato: { word: 'sweet potato', n: 1.5, root: 1, prep: 'the sweet potato into half inch cubes', pan: 13, tray: 28, styles: 'mexican indian comfort mediterranean' },
  spinach: { word: 'spinach', n: 4, pan: 1, styles: 'italian mediterranean indian comfort asian', late: true },
  kale: { word: 'kale', n: 5, pan: 4, styles: 'italian mediterranean comfort', late: true },
  corn: { word: 'corn', n: 1.25, pan: 4, styles: 'mexican comfort', late: true },
  peas: { word: 'peas', n: 1.25, pan: 4, styles: 'asian italian indian', late: true },
};

// easy: made from things most kitchens have. cool: stirred in off the heat so it stays creamy.
const SAUCES = {
  // asian
  honeysoy: { word: 'Honey soy', style: 'asian', cuisine: 'chinese', easy: 1, uses: { soysauce: 4, honey: 2.5, garlic: 3, ginger: 1, ricevinegar: 1, cornstarch: 0.75 }, mix: 'Stir together the soy sauce, honey, rice vinegar, chopped garlic and grated ginger. Whisk in the cornstarch and [[water:0.33]].' },
  peanut: { word: 'Peanut lime', style: 'asian', cuisine: 'thai', easy: 1, cool: 1, uses: { peanutbutter: 6, soysauce: 3.5, lime: 1, honey: 1.5, garlic: 2 }, mix: 'Whisk the peanut butter, soy sauce, lime juice, honey and finely chopped garlic with enough warm water to pour.' },
  sriracha: { word: 'Spicy garlic', style: 'asian', cuisine: 'chinese', easy: 1, spicy: 1, uses: { soysauce: 4, hotsauce: 2, sugar: 1.5, garlic: 6, ricevinegar: 1, cornstarch: 0.75 }, mix: 'Stir together the soy sauce, hot sauce, sugar, rice vinegar and chopped garlic. Whisk in the cornstarch and [[water:0.33]].' },
  gingerscallion: { word: 'Ginger and green onion', style: 'asian', cuisine: 'chinese', uses: { soysauce: 4, ginger: 2.5, greenonion: 5, ricevinegar: 1.5, sesameoil: 1, sugar: 1, garlic: 2, oil: 1.5 }, mix: 'Stir together the soy sauce, rice vinegar, sesame oil, sugar, a spoon of oil, grated ginger, chopped garlic and thinly sliced green onions.' },
  gochujang: { word: 'Sweet chili gochujang', style: 'asian', cuisine: 'korean', spicy: 1, uses: { gochujang: 3, soysauce: 2, honey: 2, garlic: 4, ricevinegar: 1, sesameoil: 1 }, mix: 'Whisk the gochujang, soy sauce, honey, rice vinegar, sesame oil and chopped garlic with a splash of water.' },
  misobutter: { word: 'Miso butter', style: 'asian', cuisine: 'japanese', cool: 1, uses: { miso: 3, butter: 3, honey: 1, garlic: 3, lime: 0.5 }, mix: 'Mash the miso, soft butter, honey, finely chopped garlic and lime juice together.' },
  sesamegarlic: { word: 'Bulgogi style', style: 'asian', cuisine: 'korean', uses: { soysauce: 4, sesameoil: 1.5, garlic: 6, sugar: 2, sesameseed: 2, cornstarch: 0.75, apple: 0.5, greenonion: 2, blackpepper: 0.25 }, mix: 'Grate the apple. Stir it together with the soy sauce, sesame oil, sugar, black pepper, chopped garlic, sliced green onions and sesame seeds. Whisk in the cornstarch and [[water:0.33]].' },
  hoisin: { word: 'Hoisin ginger', style: 'asian', cuisine: 'chinese', uses: { hoisin: 5, soysauce: 1.5, ginger: 1.5, garlic: 3, lime: 1 }, mix: 'Stir together the hoisin, soy sauce, lime juice, grated ginger and chopped garlic.' },
  blackpepper: { word: 'Black pepper butter', style: 'asian', cuisine: 'chinese', melt: 1, easy: 1, uses: { soysauce: 3.5, butter: 3, garlic: 6, sugar: 1.5, blackpepper: 2 }, mix: 'Stir together the soy sauce, sugar, chopped garlic and the black pepper, coarsely ground.' },
  sweetsour: { word: 'Sweet and sour', style: 'asian', cuisine: 'chinese', uses: { ricevinegar: 4, sugar: 4, soysauce: 2, tomatopaste: 2, garlic: 2, cornstarch: 1 }, mix: 'Whisk the rice rice vinegar, sugar, soy sauce, tomato paste, cornstarch and chopped garlic with [[water:0.5]] until smooth.' },
  limefish: { word: 'Lime and garlic', style: 'asian', cuisine: 'thai', spicy: 1, cool: 1, uses: { fishsauce: 2.5, lime: 2, sugar: 2, garlic: 3, jalapeno: 1 }, mix: 'Stir together the fish sauce, lime juice, sugar, finely chopped garlic and thinly sliced jalapeño until the sugar dissolves.' },
  redcurry: { word: 'Red curry', style: 'asian', cuisine: 'thai', spicy: 1, curry: 1, uses: { redcurry: 3, coconutmilk: 1, fishsauce: 1, sugar: 1, lime: 1 }, bloom: 'red curry paste', liquid: 'coconut milk, fish sauce and sugar', end: 'Squeeze in the lime.' },
  koreanbbq: { word: 'Korean BBQ', style: 'asian', cuisine: 'korean', uses: { soysauce: 4, sugar: 2, garlic: 5, ginger: 1, sesameoil: 1.5, greenonion: 3, gochujang: 1, cornstarch: 0.5 }, mix: 'Stir together the soy sauce, sugar, gochujang, sesame oil, chopped garlic, grated ginger and sliced green onions. Whisk in the cornstarch and [[water:0.25]].' },
  jeyuk: { word: 'Spicy Korean', style: 'asian', cuisine: 'korean', spicy: 1, uses: { gochujang: 2.5, soysauce: 2, sugar: 1.5, garlic: 5, ginger: 1, flakes: 0.5, sesameoil: 1, ricevinegar: 1 }, mix: 'Whisk the gochujang, soy sauce, sugar, rice vinegar, sesame oil, pepper flakes, chopped garlic and grated ginger with [[water:0.25]].' },
  teriyaki: { word: 'Teriyaki', style: 'asian', cuisine: 'japanese', easy: 1, uses: { soysauce: 4, honey: 2.5, sugar: 1, ginger: 1, garlic: 2, cornstarch: 0.75 }, mix: 'Stir together the soy sauce, honey, sugar, grated ginger and chopped garlic. Whisk in the cornstarch and [[water:0.33]].' },
  shogayaki: { word: 'Ginger soy', style: 'asian', cuisine: 'japanese', uses: { soysauce: 3.5, ginger: 3, honey: 1.5, garlic: 1, sugar: 0.33 }, mix: 'Stir together the soy sauce, plenty of grated ginger, honey, sugar and chopped garlic.' },
  misoglaze: { word: 'Sweet miso', style: 'asian', cuisine: 'japanese', uses: { miso: 3, honey: 2, soysauce: 1, ginger: 1, ricevinegar: 1 }, mix: 'Whisk the miso, honey, soy sauce, rice vinegar and grated ginger with [[water:0.25]] until smooth.' },
  ponzu: { word: 'Citrus soy', style: 'asian', cuisine: 'japanese', cool: 1, uses: { soysauce: 3, lemon: 1, ricevinegar: 1, sugar: 1, sesameoil: 0.5, greenonion: 2 }, mix: 'Stir together the soy sauce, lemon juice, rice vinegar, sugar, sesame oil and sliced green onions until the sugar dissolves.' },
  kungpao: { word: 'Kung pao', style: 'asian', cuisine: 'chinese', spicy: 1, withP: 'peanuts', uses: { peanuts: 0.5, soysauce: 3, ricevinegar: 2, sugar: 1.5, cornstarch: 1, flakes: 1, garlic: 4, ginger: 1, sesameoil: 0.5 }, mix: 'Stir together the soy sauce, rice vinegar, sugar, sesame oil, pepper flakes, chopped garlic and grated ginger. Whisk in the cornstarch and [[water:0.33]].' },
  yuxiang: { word: 'Chinese garlic sauce', style: 'asian', cuisine: 'chinese', uses: { soysauce: 3, ricevinegar: 2, sugar: 2, garlic: 6, ginger: 1.5, flakes: 0.5, cornstarch: 1, greenonion: 2 }, mix: 'Stir together the soy sauce, rice vinegar, sugar, pepper flakes, chopped garlic, grated ginger and sliced green onions. Whisk in the cornstarch and [[water:0.5]].', cook: 2 },
  katsusauce: { word: '', style: 'asian', cuisine: 'japanese', cool: 1, katsu: 1, uses: { ketchup: 4, worcestershire: 3, soysauce: 1, sugar: 0.33, mustard: 0.5 }, mix: 'Stir together the ketchup, Worcestershire sauce, soy sauce, sugar and mustard for the katsu sauce.' },
  jcurry: { word: 'Japanese', style: 'asian', cuisine: 'japanese', curry: 1, first: 12, uses: { butter: 3, flour: 0.19, curry: 6, garam: 0.5, tomatopaste: 1, honey: 1.5, soysauce: 1.5, apple: 0.5, potato: 1.5, salt: 0.75 }, mix: 'Grate the apple. Cut the potatoes into 1 inch chunks.', bloom: 'butter, then the flour and curry powder, and cook the roux for 2 minutes. Add the garam masala and tomato paste', liquid: 'grated apple, potatoes, soy sauce, honey and salt, stirring until smooth', water: 2.5, end: 'It should be thick and glossy, like gravy.' },
  // mexican
  chililime: { word: 'Chili lime', style: 'mexican', cuisine: 'mexican', easy: 1, uses: { chilipowder: 3, cumin: 1, lime: 2, garlic: 3, salt: 1.25, honey: 0.5, oil: 1.5 }, mix: 'Mix the chili powder, cumin, salt, honey, chopped garlic, lime juice and a spoon of oil with a splash of water.' },
  salsa: { word: 'Salsa', style: 'mexican', cuisine: 'mexican', cook: 4, easy: 1, uses: { salsa: 1.25, cumin: 1.5, lime: 1, salt: 0.5 }, mix: 'Stir the cumin, lime juice and salt into the salsa.' },
  smoky: { word: 'Smoky paprika', style: 'mexican', cuisine: 'mexican', easy: 1, uses: { paprika: 2, chilipowder: 1, cumin: 1, garlic: 4, vinegar: 1.5, salt: 1.25, honey: 0.5, oil: 1.5 }, mix: 'Mix the smoked paprika, chili powder, cumin, salt, honey, chopped garlic, vinegar and a spoon of oil with a splash of water.' },
  chipotlecream: { word: 'Creamy chipotle', style: 'mexican', cuisine: 'mexican', spicy: 1, cool: 1, uses: { chipotle: 2, sourcream: 1, lime: 0.5, garlic: 2, salt: 1 }, mix: 'Finely chop the chipotle peppers and stir them into the sour cream with the lime juice, finely chopped garlic and salt.' },
  tinga: { word: 'Chipotle tomato', style: 'mexican', cuisine: 'mexican', cook: 6, spicy: 1, uses: { chipotle: 2, dicedtomato: 1, oregano: 1, cumin: 1, garlic: 4, salt: 1 }, mix: 'Chop the chipotle peppers and stir into the canned tomatoes with the oregano, cumin, salt and chopped garlic.' },
  enchilada: { word: 'Red enchilada', style: 'mexican', cuisine: 'mexican', cook: 4, uses: { enchilada: 1.25, cumin: 1, garlic: 2, lime: 0.5 }, mix: 'Stir the cumin, chopped garlic and lime juice into the enchilada sauce.' },
  citrus: { word: 'Citrus oregano', style: 'mexican', cuisine: 'mexican', uses: { lime: 1.5, oregano: 2, cumin: 1, garlic: 5, salt: 1.25, honey: 1, oil: 1.5 }, mix: 'Mix the lime juice, oregano, cumin, salt, honey, chopped garlic and a spoon of oil.' },
  chimichurri: { word: 'Chimichurri', style: 'mexican', cuisine: 'mexican', cool: 1, drizzle: 1, uses: { parsley: 1, oil: 8, redwinevinegar: 2, garlic: 3, oregano: 1, flakes: 0.5, salt: 1 }, mix: 'Chop the parsley very fine and stir it with the oil, red wine vinegar, finely chopped garlic, oregano, pepper flakes and salt. Let it stand 10 minutes.' },
  // mediterranean
  garlicpaprika: { word: 'Spanish garlic paprika', style: 'mediterranean', cuisine: 'european', uses: { oil: 3, garlic: 7, paprika: 3, lemon: 0.75, parsley: 0.5, flakes: 0.5, salt: 1.25 }, mix: 'Slice the garlic thin and chop the parsley.', pan: 'Turn the heat to medium low. Add the oil for the sauce and the sliced garlic and cook 1 to 2 minutes, until pale gold. Take the pan off the heat, stir in the smoked paprika, pepper flakes and salt, then [[water:0.2]], the lemon juice and the parsley.' },
  lemongarlic: { word: 'Lemon garlic', style: 'mediterranean', cuisine: 'european', melt: 1, easy: 1, uses: { lemon: 1, garlic: 6, italian: 2, butter: 3, salt: 1.25 }, mix: 'Mix the lemon juice, chopped garlic, Italian seasoning and salt.' },
  cuminlemon: { word: 'Cumin lemon', style: 'mediterranean', cuisine: 'middleeast', easy: 1, uses: { cumin: 2, paprika: 1.5, lemon: 1, garlic: 4, honey: 1, salt: 1.25, oil: 1.5 }, mix: 'Mix the cumin, smoked paprika, lemon juice, honey, chopped garlic, salt and a spoon of oil.' },
  tahini: { word: 'Lemon tahini', style: 'mediterranean', cuisine: 'middleeast', drizzle: 1, cool: 1, uses: { tahini: 6, lemon: 1, garlic: 2, cumin: 1, salt: 1.25 }, mix: 'Whisk the tahini, lemon juice, finely chopped garlic, cumin and salt with cold water, a spoonful at a time, until pale and pourable.' },
  balsamic: { word: 'Balsamic honey', style: 'mediterranean', cuisine: 'italian', cook: 3, melt: 1, uses: { balsamic: 4, honey: 2, mustard: 1, garlic: 4, butter: 1, salt: 1 }, mix: 'Whisk the balsamic vinegar, honey, mustard, chopped garlic and salt.' },
  olivecaper: { word: 'Tomato olive', style: 'mediterranean', cuisine: 'european', cook: 6, uses: { dicedtomato: 1, olives: 0.5, capers: 2, garlic: 5, oregano: 1 }, mix: 'Stir the halved olives, capers, oregano and chopped garlic into the canned tomatoes.' },
  yogurtherb: { word: 'Garlic yogurt', style: 'mediterranean', cuisine: 'european', drizzle: 1, cool: 1, uses: { yogurt: 1, lemon: 0.5, garlic: 2, oregano: 1, coriander: 1, salt: 1.25 }, mix: 'Stir together the yogurt, lemon juice, oregano, coriander, salt and finely chopped garlic.' },
  spicedtomato: { word: 'Spiced tomato', style: 'mediterranean', cuisine: 'middleeast', cook: 4, spicy: 1, uses: { tomatopaste: 4, paprika: 2, cumin: 1, coriander: 1, garlic: 4, lemon: 1, flakes: 0.75, honey: 1, salt: 1.25 }, mix: 'Mix the tomato paste, smoked paprika, cumin, coriander, pepper flakes, honey, salt, chopped garlic and lemon juice with [[water:0.5]].' },
  // italian
  marinara: { word: 'Garlicky tomato', style: 'italian', cuisine: 'italian', cook: 4, melt: 1, easy: 1, uses: { marinara: 2.5, garlic: 4, italian: 1, butter: 1 }, mix: 'Stir the chopped garlic and Italian seasoning into the marinara.' },
  pesto: { word: 'Lemon pesto', style: 'italian', cuisine: 'italian', cool: 1, uses: { pesto: 8, lemon: 0.5 }, mix: 'Stir the lemon juice into the pesto.' },
  creamytomato: { word: 'Creamy tomato', style: 'italian', cuisine: 'italian', cook: 4, easy: 1, uses: { marinara: 2, creamcheese: 4, garlic: 3, italian: 1 }, mix: 'Stir the cream cheese, Italian seasoning and chopped garlic into the marinara. It smooths out once it is hot.' },
  garlicbutter: { word: 'Garlic butter', style: 'italian', cuisine: 'italian', easy: 1, uses: { butter: 4, garlic: 7, lemon: 1, italian: 1, salt: 1 }, mix: 'Mix the soft butter with the chopped garlic, lemon juice, Italian seasoning and salt.' },
  sundriedcream: { word: 'Sun dried tomato cream', style: 'italian', cuisine: 'italian', cook: 3, uses: { cream: 1, sundried: 0.5, parmesan: 0.5, garlic: 4, italian: 1, salt: 0.75 }, mix: 'Chop the sun dried tomatoes and stir into the cream with the parmesan, Italian seasoning, salt and chopped garlic.' },
  arrabbiata: { word: 'Spicy tomato', style: 'italian', cuisine: 'italian', cook: 4, spicy: 1, easy: 1, uses: { marinara: 2.5, flakes: 1.5, garlic: 6, oil: 1 }, mix: 'Stir the pepper flakes, chopped garlic and a spoon of the oil into the marinara.' },
  lemoncream: { word: 'Lemon cream', style: 'italian', cuisine: 'italian', cook: 3, uses: { cream: 1, lemon: 0.5, parmesan: 0.5, garlic: 4, salt: 1, blackpepper: 0.5 }, mix: 'Stir the parmesan, chopped garlic, salt and the black pepper into the cream. Keep the lemon juice to add at the very end.' },
  piccata: { word: 'Lemon caper butter', style: 'italian', cuisine: 'italian', uses: { butter: 4, lemon: 1, capers: 2, garlic: 3, salt: 0.5 }, mix: 'Mix the soft butter with the capers, lemon juice, chopped garlic and salt.' },
  // indian
  coconut: { word: 'Coconut', style: 'indian', cuisine: 'indian', curry: 1, easy: 1, uses: { coconutmilk: 1, curry: 5, garlic: 4, ginger: 1.5, sugar: 0.5, lime: 1, salt: 1.5 }, bloom: 'curry powder, chopped garlic and grated ginger', liquid: 'coconut milk, sugar and salt', end: 'Squeeze in the lime.' },
  tomatocurry: { word: 'Tomato', style: 'indian', cuisine: 'indian', curry: 1, easy: 1, uses: { dicedtomato: 1, curry: 4, cumin: 1, garlic: 4, ginger: 1.5, yogurt: 0.5, salt: 1.5 }, bloom: 'curry powder, cumin, chopped garlic and grated ginger', liquid: 'canned tomatoes and salt', end: 'Take it off the heat, wait a minute, and stir in the yogurt.' },
  buttermasala: { word: 'Butter masala', style: 'indian', cuisine: 'indian', water: 1.25, curry: 1, uses: { butter: 3, tomatopaste: 5, cream: 0.75, garam: 3, cumin: 1, garlic: 5, ginger: 2, sugar: 0.5, salt: 1.5 }, bloom: 'butter, tomato paste, garam masala, cumin, chopped garlic and grated ginger', liquid: 'cream, sugar and salt', end: '' },
  peanutcurry: { word: 'Peanut coconut', style: 'indian', cuisine: 'thai', curry: 1, uses: { coconutmilk: 1, peanutbutter: 4, curry: 3, soysauce: 2, garlic: 3, ginger: 1, lime: 1, sugar: 0.5 }, bloom: 'curry powder, chopped garlic and grated ginger', liquid: 'coconut milk, peanut butter, soy sauce and sugar', end: 'Squeeze in the lime.' },
  garamtomato: { word: 'Garam masala tomato', style: 'indian', cuisine: 'indian', curry: 1, uses: { dicedtomato: 1, garam: 3, coriander: 2, garlic: 5, ginger: 2, butter: 2, honey: 0.5, salt: 1.5, cream: 0.33 }, bloom: 'butter, garam masala, coriander, chopped garlic and grated ginger', liquid: 'canned tomatoes, honey and salt', end: 'Stir in the cream.' },
  // comfort
  dijoncream: { word: 'Dijon cream', style: 'comfort', cuisine: 'european', uses: { cream: 1, mustard: 2, garlic: 3, parsley: 0.25, lemon: 0.25, salt: 0.75, blackpepper: 0.5 }, mix: 'Stir the chopped garlic, salt and black pepper into the cream. Keep the mustard, chopped parsley and lemon juice for the end.', later: ['mustard', 'parsley', 'lemon'], cook: 3 },
  paprikacream: { word: 'Paprika cream', style: 'comfort', cuisine: 'european', uses: { oil: 1, paprika: 2, sourcream: 0.75, tomatopaste: 1, garlic: 3, salt: 1 }, mix: 'Chop the garlic.', pan: 'Turn the heat to medium low. Cook the garlic in the oil for the sauce for 30 seconds, add the smoked paprika and tomato paste, and stir for 45 seconds. Add [[water:0.33]] and the salt, take the pan off the heat, wait a minute, then stir in the sour cream.' },
  buffalo: { word: 'Buffalo', style: 'comfort', cuisine: 'american', spicy: 1, melt: 1, uses: { franks: 6, butter: 3, garlic: 1 }, mix: 'Stir the chopped garlic into the hot sauce.' },
  honeymustard: { word: 'Honey mustard', style: 'comfort', cuisine: 'american', melt: 1, easy: 1, uses: { mustard: 4, honey: 3, garlic: 3, butter: 1, salt: 0.5 }, mix: 'Stir together the mustard, honey, chopped garlic and salt.' },
  bbq: { word: 'BBQ', style: 'comfort', cuisine: 'american', easy: 1, uses: { bbq: 0.75, vinegar: 1.5, paprika: 1, salt: 0.5 }, mix: 'Stir the vinegar, smoked paprika and salt into the barbecue sauce.' },
  maplemustard: { word: 'Maple mustard', style: 'comfort', cuisine: 'american', melt: 1, uses: { maple: 3, mustard: 3, paprika: 1, garlic: 3, butter: 1, salt: 0.5 }, mix: 'Whisk the maple syrup, mustard, smoked paprika, chopped garlic and salt.' },
  parsleybutter: { word: 'Garlic parsley butter', style: 'comfort', cuisine: 'european', uses: { butter: 4, garlic: 6, parsley: 0.5, lemon: 0.75, salt: 1.25 }, mix: 'Mix the soft butter with the chopped garlic, chopped parsley, lemon juice and salt.' },
  gravy: { word: 'Onion gravy', style: 'comfort', cuisine: 'american', cook: 4, uses: { onion: 1, broth: 1.5, cornstarch: 1.5, butter: 2, worcestershire: 1.5, garlic: 3, salt: 0.75, blackpepper: 0.5 }, mix: 'Slice the onion thin. Whisk the cornstarch into the broth with the Worcestershire sauce, salt, chopped garlic and black pepper.' },
  creamyherb: { word: 'Creamy herb', style: 'comfort', cuisine: 'american', cool: 1, uses: { sourcream: 1, parsley: 0.5, mustard: 1, garlic: 2, lemon: 0.25, salt: 1.25 }, mix: 'Stir together the sour cream, chopped parsley, mustard, lemon juice, finely chopped garlic and salt.' },
  cajun: { word: 'Cajun butter', style: 'comfort', cuisine: 'american', spicy: 1, uses: { paprika: 3, oregano: 1, chilipowder: 1, flakes: 0.5, garlic: 5, butter: 3, lemon: 0.5, salt: 1.25 }, mix: 'Mash the soft butter with the smoked paprika, oregano, chili powder, pepper flakes, salt, chopped garlic and lemon juice.' },
};

// The last thing on the plate: crunch, freshness or acid. This is what makes simple food taste finished.
const TOPS = {
  sesame: { word: 'sesame and green onion', styles: 'asian', uses: { sesameseed: 2, greenonion: 3 }, say: 'Scatter over the sesame seeds and sliced green onions.' },
  peanuts: { word: 'peanuts and cilantro', styles: 'asian indian', uses: { peanuts: 0.4, cilantro: 0.5 }, say: 'Scatter over the chopped peanuts and cilantro.' },
  cucumber: { word: 'quick pickled cucumber', styles: 'asian', uses: { cucumber: 1, vinegar: 2, sugar: 1, salt: 0.5 }, prep: 'Slice the cucumber thin and toss with the vinegar, sugar and salt for the topping.', say: 'Pile on the pickled cucumber, drained.' },
  basilime: { word: 'basil and lime', styles: 'asian', uses: { basil: 0.5, lime: 1 }, say: 'Tear over the basil and squeeze on the lime.' },
  pickledonion: { word: 'pickled red onion', styles: 'mexican comfort mediterranean indian', uses: { redonion: 0.5, vinegar: 4, sugar: 1, salt: 0.5 }, prep: 'Slice the red onion very thin and toss with the vinegar, sugar and salt for the topping.', say: 'Pile on the pickled red onion, drained.' },
  avocado: { word: 'avocado and lime', styles: 'mexican', uses: { avocado: 1.5, lime: 1, salt: 0.25 }, say: 'Top with sliced avocado, a squeeze of lime and a pinch of salt.' },
  slaw: { word: 'lime slaw', styles: 'mexican asian', uses: { cabbage: 0.2, lime: 1, cilantro: 0.5, salt: 0.5 }, prep: 'Slice the cabbage for the topping paper thin and toss with the lime juice, chopped cilantro and salt.', say: 'Pile on the lime slaw.' },
  feta: { word: 'feta and cilantro', styles: 'mexican', uses: { feta: 0.5, cilantro: 0.5 }, say: 'Crumble over the feta and cilantro.' },
  jalapeno: { word: 'sour cream and jalapeño', styles: 'mexican', uses: { sourcream: 0.5, jalapeno: 1 }, say: 'Finish with sour cream and thin slices of jalapeño.' },
  fetaparsley: { word: 'feta and parsley', styles: 'mediterranean', uses: { feta: 0.5, parsley: 0.5 }, say: 'Crumble over the feta and chopped parsley.' },
  choppedsalad: { word: 'chopped cucumber and tomato', styles: 'mediterranean indian', uses: { cucumber: 1, tomato: 1, lemon: 0.5, salt: 0.5 }, prep: 'Dice the cucumber and tomato small and toss with the lemon juice and salt for the topping.', say: 'Spoon over the cucumber and tomato.' },
  olives: { word: 'olives and lemon', styles: 'mediterranean', uses: { olives: 0.4, lemon: 0.5, parsley: 0.25 }, say: 'Top with the chopped olives, parsley and a squeeze of lemon.' },
  basilparm: { word: 'basil and parmesan', styles: 'italian', uses: { basil: 0.5, parmesan: 0.35 }, say: 'Finish with the parmesan and torn basil.' },
  crumbs: { word: 'crispy garlic crumbs', styles: 'italian comfort', uses: { breadcrumbs: 0.6, butter: 1.5, garlic: 2 }, prep: 'Toast the breadcrumbs for the topping in the butter with a little chopped garlic over medium heat until golden, about 3 minutes. Tip them into a bowl and wipe out the pan.', say: 'Shower with the crispy crumbs.', pan: true },
  lemonparsley: { word: 'lemon and parsley', styles: 'italian comfort mediterranean', uses: { lemon: 0.5, parsley: 0.5 }, say: 'Finish with chopped parsley and a squeeze of lemon.' },
  raita: { word: 'cool cucumber yogurt', styles: 'indian', uses: { yogurt: 0.75, cucumber: 0.5, cilantro: 0.25, salt: 0.5 }, prep: 'Grate the cucumber, squeeze it dry, and stir into the yogurt with the chopped cilantro and salt for the topping.', say: 'Spoon on the cucumber yogurt.' },
  limecilantro: { word: 'lime and cilantro', styles: 'indian asian mexican', uses: { lime: 1, cilantro: 0.5 }, say: 'Finish with chopped cilantro and a squeeze of lime.' },
  cheddar: { word: 'cheddar and green onion', styles: 'comfort', uses: { cheddar: 0.75, greenonion: 3 }, say: 'Top with the cheddar and sliced green onions.' },
};

const RICE = 'Rinse the rice. Bring it to a boil with 1¾ times as much water and a pinch of salt, then cover, turn the heat to low, and cook 15 minutes. Leave it covered, off the heat, for 10 more.';
const PAN = [['stove', 'pan']], PANPOT = [['stove', 'pan', 'pot']], TRAY = [['oven', 'sheet']];

// form decides how the steps are written. not: proteins that don't suit the dish. fancy: 3 only shows
// at the top of the simplicity slider.
const DISHES = {
  bowl: { plural: 'rice bowls', photo: 'ricebowl', gear: PANPOT, mins: 30, styles: 'asian mexican mediterranean comfort', uses: { rice: 1.5, oil: 2 }, first: RICE, last: 'Spoon everything over the rice.' },
  noodles: { plural: 'noodles', photo: 'padthai', gear: PANPOT, mins: 25, styles: 'asian', not: 'salmon', uses: { spaghetti: 12, oil: 2, salt: 1 }, boil: 'spaghetti' },
  ricenoodles: { plural: 'rice noodles', photo: 'padthai', gear: PANPOT, mins: 25, styles: 'asian', not: 'salmon', uses: { ricenoodles: 8, oil: 2 }, first: 'Soak or boil the rice noodles as the package says, then rinse them under cold water so they stay loose.', toss: 'rice noodles' },
  lettucewraps: { plural: 'lettuce wraps', photo: 'lettucewraps', gear: PAN, mins: 20, styles: 'asian', not: 'salmon steak', noveg: 'brussels broccoli asparagus eggplant', uses: { romaine: 1.5, oil: 2 }, last: 'Separate the romaine leaves and spoon the filling into them.' },
  friedrice: { plural: 'fried rice', photo: 'friedrice', gear: PANPOT, mins: 35, fancy: 2, styles: 'asian', not: 'salmon steak', sauces: 'honeysoy sriracha gingerscallion gochujang blackpepper', uses: { rice: 1.5, egg: 3, oil: 4 } },
  noodlesoup: { plural: 'noodle soup', photo: 'ramen', gear: [['stove', 'pot']], mins: 30, form: 'brothy', styles: 'asian', not: 'salmon steak', sauces: 'gingerscallion gochujang misobutter sriracha limefish', noveg: 'eggplant brussels asparagus', uses: { broth: 6, ricenoodles: 6, oil: 1 } },
  tacos: { plural: 'tacos', photo: 'tacos', gear: PAN, mins: 25, styles: 'mexican', uses: { corntortilla: 12, oil: 2 }, last: 'Char the tortillas in a dry pan for 30 seconds a side, then fill them.' },
  burritos: { plural: 'burritos', photo: 'wrap', gear: PANPOT, mins: 35, styles: 'mexican', not: 'shrimp', uses: { tortilla: 8, rice: 0.75, cheddar: 0.75, oil: 2 }, first: RICE, last: 'Fill the tortillas with rice, the filling and cheddar. Roll tightly and toast seam down in the pan until golden.' },
  quesadillas: { plural: 'quesadillas', photo: 'quesadilla', gear: PAN, mins: 25, styles: 'mexican comfort', not: 'salmon smokedsausage sausage whitebeans', sauces: 'chililime smoky tinga enchilada citrus bbq', noveg: 'carrot greenbean asparagus brussels broccoli cauliflower', uses: { tortilla: 8, cheddar: 2, oil: 2 }, last: 'Spread over half of each tortilla with the cheddar, fold, and cook in a clean pan for 3 minutes a side until crisp.' },
  loadedsweet: { plural: 'loaded sweet potatoes', photo: 'loadedsweet', gear: [['stove', 'pan', 'microwave']], mins: 25, styles: 'mexican mediterranean comfort', not: 'salmon sausage', noveg: 'sweetpotato', uses: { sweetpotato: 4, oil: 2, salt: 0.5 }, first: 'Stab the whole sweet potatoes all over with a fork. Microwave until soft, turning halfway. Four take 15 to 20 minutes, one takes about 6.', last: 'Split the sweet potatoes, salt the insides, and pile the filling on top.' },
  bibimbap: { plural: 'bibimbap bowls', photo: 'bibimbap', gear: PANPOT, mins: 40, fancy: 2, cuisine: 'korean', styles: 'asian', only: 'groundbeef steak chickenthigh chickenbreast porkchop tofu groundpork plantground', sauces: 'gochujang sesamegarlic koreanbbq jeyuk', onlyveg: 'carrot spinach mushroom eggplant bokchoy zucchini', uses: { rice: 1.5, egg: 4, oil: 4, sesameoil: 2, gochujang: 2, sugar: 0.33 }, first: RICE, last: 'Spoon everything into a bowl and wipe out the pan. Fry the eggs in [[oil:1]] until the whites and yolks are firm. Stir [[gochujang:2]], [[sesameoil:1]], the sugar and [[water:0.06]] into a drizzle. Spoon the rice into bowls, arrange everything on top with an egg, and add the drizzle to mix in at the table.' },
  udon: { plural: 'stir fried udon', photo: 'udon', gear: PAN, mins: 25, styles: 'asian', not: 'salmon', more: 1.3, sauces: 'teriyaki shogayaki misoglaze honeysoy blackpepper sesamegarlic gochujang yuxiang', uses: { udon: 28, oil: 2 }, first: 'Pour boiling water over the udon in a bowl, wait a minute until they loosen, then drain. If they are frozen, boil them for 1 minute instead.', toss: 'udon' },
  katsu: { plural: 'katsu with rice', photo: 'katsu', gear: PANPOT, mins: 50, fancy: 2, form: 'crumbed', styles: 'asian', only: 'chickenbreast porkchop tofu', sauces: 'katsusauce', noveg: 'mushroom eggplant spinach kale peas corn snappea bokchoy cabbage', uses: { rice: 1.5, cabbage: 0.25, flour: 0.5, egg: 2, panko: 2, oil: 10, salt: 0.75 }, first: RICE },
  cutlets: { plural: 'cutlets', photo: 'schnitzel', gear: PAN, mins: 45, fancy: 2, form: 'crumbed', styles: 'comfort italian mediterranean', only: 'chickenbreast porkchop', sauces: 'honeymustard creamyherb buffalo dijoncream parsleybutter paprikacream lemongarlic yogurtherb marinara piccata garlicbutter', uses: { flour: 0.5, egg: 2, panko: 2, oil: 10, salt: 0.75 } },
  stuffedpeppers: { plural: 'stuffed peppers', photo: 'stuffedpeppers', gear: [['stove', 'pan', 'oven', 'sheet']], mins: 50, fancy: 3, form: 'stuffed', styles: 'mexican italian mediterranean', only: 'groundbeef groundturkey groundpork blackbeans whitebeans chickpeas lentils kidneybeans plantground', sauces: 'enchilada tinga salsa marinara creamytomato arrabbiata spicedtomato olivecaper', noveg: 'pepper broccoli asparagus brussels greenbean', uses: { pepper: 4, oil: 2, mozzarella: 1 } },
  pasta: { plural: 'pasta', photo: 'pasta', gear: PANPOT, mins: 25, styles: 'italian', uses: { penne: 12, oil: 2, salt: 1 }, boil: 'pasta' },
  orzo: { plural: 'one pan orzo', photo: 'orzo', gear: PAN, mins: 30, form: 'onepan', styles: 'italian mediterranean', not: 'salmon steak', sauces: 'marinara creamytomato garlicbutter sundriedcream arrabbiata lemoncream piccata lemongarlic olivecaper spicedtomato', uses: { orzo: 10, broth: 3.5, oil: 2 } },
  gnocchi: { plural: 'crispy gnocchi', photo: 'gnocchi', gear: PAN, mins: 25, styles: 'italian', not: 'chickpeas whitebeans lentils halloumi', uses: { gnocchi: 24, oil: 4 }, first: 'Fry the gnocchi straight from the package in a good spoon of the oil over medium high heat, without stirring much, until golden and crisp, about 8 minutes. Tip onto a plate.', last: 'Toss the gnocchi back in for a minute so it stays crisp outside.' },
  flatbread: { plural: 'naan pizzas', photo: '', gear: [['stove', 'pan', 'oven', 'sheet']], mins: 25, form: 'pizza', styles: 'italian comfort', not: 'salmon steak chickpeas tofu tempeh kidneybeans lentils whitebeans', sauces: 'marinara pesto creamytomato arrabbiata bbq', noveg: 'carrot sweetpotato greenbean peas cabbage brussels cauliflower', uses: { naan: 4, mozzarella: 1.5, oil: 2 } },
  couscous: { plural: 'couscous bowls', photo: '', gear: PANPOT, mins: 25, styles: 'mediterranean', uses: { couscous: 1.6, oil: 2, salt: 0.5 }, first: 'Boil as much water as you have couscous, with the salt. Stir in the couscous, cover, take off the heat for 5 minutes, then fluff with a fork and a little oil.', last: 'Pile everything over the couscous.' },
  quinoa: { plural: 'quinoa bowls', photo: '', gear: PANPOT, mins: 30, fancy: 2, styles: 'mediterranean mexican', uses: { quinoa: 1.5, oil: 2, salt: 0.5 }, first: 'Rinse the quinoa. Bring it to a boil in twice as much salted water, then cover and simmer on low for 15 minutes. Let it sit 5 minutes and fluff.', last: 'Pile everything over the quinoa.' },
  pitas: { plural: 'warm pitas', photo: 'pitasandwich', gear: PAN, mins: 25, styles: 'mediterranean', noveg: 'broccoli greenbean peas', uses: { pita: 6, oil: 2 }, last: 'Warm the pitas in the dry pan and stuff them.' },
  curry: { plural: 'curry', photo: 'curry', gear: PANPOT, mins: 40, form: 'curry', styles: 'indian asian', not: 'groundbeef groundturkey groundpork porkchop steak plantground tempeh', uses: { rice: 1.5, onion: 1, oil: 2 } },
  naancurry: { plural: 'curry and naan', photo: 'curry', gear: PAN, mins: 35, form: 'curry', styles: 'indian', not: 'tempeh', uses: { naan: 4, onion: 1, oil: 2 } },
  tray: { plural: 'tray bake', photo: 'tray', gear: TRAY, mins: 50, form: 'tray', styles: 'asian mexican mediterranean comfort italian', sauces: 'honeysoy gochujang hoisin sesamegarlic misobutter chililime smoky citrus chipotlecream lemongarlic cuminlemon tahini balsamic yogurtherb spicedtomato garlicbutter pesto piccata honeymustard bbq maplemustard parsleybutter creamyherb cajun', noveg: 'sweetpotato', uses: { potato: 1.5, oil: 3, salt: 1 } },
  mash: { plural: 'with mashed potatoes', photo: 'mash', gear: PANPOT, mins: 35, fancy: 2, styles: 'comfort', not: 'groundbeef groundturkey shrimp chickpeas whitebeans kidneybeans tofu tempeh', uses: { potato: 2, butter: 2, milk: 0.5, oil: 2, salt: 1 }, first: 'Boil the potatoes in chunks in salted water until very soft, about 15 minutes. Drain, let them steam dry for a minute, then mash with the butter, milk and salt.', last: 'Spoon over the mashed potatoes with all the sauce from the pan.' },
  eggnoodles: { plural: 'over egg noodles', photo: '', gear: PANPOT, mins: 30, styles: 'comfort', not: 'salmon whitebeans chickpeas kidneybeans tofu tempeh', sauces: 'gravy creamyherb parsleybutter honeymustard cajun', uses: { eggnoodles: 10, oil: 2, salt: 1 }, boil: 'egg noodles' },
  soup: { plural: 'soup', photo: 'soup', gear: [['stove', 'pot']], mins: 35, form: 'soup', styles: 'italian mediterranean mexican', not: 'salmon shrimp steak porkchop tofu tempeh halloumi', sauces: 'marinara creamytomato arrabbiata lemongarlic cuminlemon spicedtomato tinga enchilada', uses: { broth: 5, onion: 1, potato: 1, oil: 2 } },
  toastsoup: { plural: 'soup with cheese toast', photo: 'soup', gear: [['stove', 'pot', 'pan'], ['stove', 'pot', 'oven']], mins: 40, fancy: 2, form: 'soup', styles: 'italian mediterranean', not: 'salmon shrimp steak porkchop tofu tempeh halloumi', sauces: 'marinara creamytomato arrabbiata lemongarlic spicedtomato', uses: { broth: 5, onion: 1, oil: 2, bread: 4, mozzarella: 1 } },
};

const READY = {
  rotisserie: { word: 'chicken', n: 2.5, prep: 'Shred the rotisserie chicken.' },
  tuna: { word: 'tuna', n: 3, prep: 'Drain the tuna well and flake it.' },
  chickpeas: { word: 'chickpeas', one: 'chickpea', n: 2, prep: 'Drain and rinse the chickpeas.', mash: ' Mash them roughly.' },
  ham: { word: 'ham', n: 9, prep: 'Slice the ham into strips.' },
  whitebeans: { word: 'white beans', one: 'white bean', n: 2, prep: 'Drain and rinse the white beans.', mash: ' Mash them roughly.' },
};
const CRUNCH = {
  cucumber: { word: 'cucumber', n: 1, prep: 'Slice the cucumber.' }, romaine: { word: 'romaine', n: 0.5, prep: 'Chop the romaine.' },
  tomato: { word: 'tomato', n: 2, prep: 'Slice the tomato and salt it lightly.' }, pepper: { word: 'bell pepper', n: 1, prep: 'Slice the bell pepper thin.' },
  carrot: { word: 'carrot', n: 2, prep: 'Grate the carrots.' }, cabbage: { word: 'cabbage', n: 0.25, prep: 'Slice the cabbage very thin.' },
  avocado: { word: 'avocado', n: 1.5, prep: 'Slice the avocado.' }, apple: { word: 'apple', n: 1, prep: 'Slice the apple thin.' },
  redonion: { word: 'red onion', n: 0.5, prep: 'Slice the red onion very thin.' },
};
const DRESSINGS = {
  lemonyogurt: { word: 'Lemon yogurt', style: 'mediterranean', cuisine: 'european', not: 'ham', uses: { yogurt: 0.75, lemon: 0.75, garlic: 1, oil: 1, salt: 1 }, mix: 'Stir together the yogurt, lemon juice, oil, finely chopped garlic and salt.' },
  mustardmayo: { word: 'Honey mustard', style: 'comfort', cuisine: 'american', uses: { mayo: 4, mustard: 2, honey: 1, salt: 0.5 }, mix: 'Stir together the mayo, mustard, honey and salt.' },
  lemonherb: { word: 'Lemon herb', style: 'mediterranean', cuisine: 'european', uses: { oil: 4, lemon: 1, italian: 1, mustard: 1, salt: 1 }, mix: 'Shake or whisk the oil, lemon juice, mustard, Italian seasoning and salt.' },
  salsalime: { word: 'Salsa lime', style: 'mexican', cuisine: 'mexican', not: 'tuna ham whitebeans', uses: { salsa: 0.75, lime: 1, cumin: 0.5, mayo: 2, salt: 0.5 }, mix: 'Stir the lime juice, cumin, mayo and salt into the salsa.' },
  pestomayo: { word: 'Pesto', style: 'italian', cuisine: 'italian', uses: { pesto: 4, mayo: 2, lemon: 0.25 }, mix: 'Stir the pesto and lemon juice into the mayo.' },
  caesar: { word: 'Caesar style', style: 'italian', cuisine: 'american', not: 'ham', uses: { mayo: 4, parmesan: 0.4, lemon: 1, garlic: 1, mustard: 1, salt: 0.5, blackpepper: 0.5 }, mix: 'Stir together the mayo, parmesan, lemon juice, mustard, finely chopped garlic, salt and lots of black pepper.' },
  chipotlemayo: { word: 'Chipotle lime', style: 'mexican', cuisine: 'mexican', spicy: true, not: 'ham', uses: { mayo: 4, chipotle: 1.5, lime: 1, salt: 0.5 }, mix: 'Finely chop the chipotle pepper and stir into the mayo with the lime juice and salt.' },
  peanutlime: { word: 'Peanut lime', style: 'asian', cuisine: 'thai', not: 'ham tuna whitebeans', uses: { peanutbutter: 4, soysauce: 2, lime: 1, honey: 1 }, mix: 'Whisk the peanut butter, soy sauce, lime juice and honey with a little warm water until it pours.' },
  sesamesoy: { word: 'Sesame soy', style: 'asian', cuisine: 'japanese', not: 'ham whitebeans', uses: { mayo: 3, soysauce: 1.5, sesameoil: 1, vinegar: 1, sugar: 0.5 }, mix: 'Stir together the mayo, soy sauce, sesame oil, vinegar and sugar.' },
  tahinilemon: { word: 'Lemon tahini', style: 'mediterranean', cuisine: 'middleeast', not: 'ham', uses: { tahini: 4, lemon: 1, garlic: 1, salt: 1 }, mix: 'Whisk the tahini, lemon juice, finely chopped garlic and salt with cold water until creamy.' },
  curried: { word: 'Curried', style: 'indian', cuisine: 'indian', not: 'ham', uses: { mayo: 3, yogurt: 0.25, curry: 1.5, honey: 1, lime: 0.5, salt: 0.75 }, mix: 'Stir together the mayo, yogurt, curry powder, honey, lime juice and salt.' },
};
const HOLDERS = {
  wrap: { plural: 'wraps', photo: 'wrap', uses: { tortilla: 4 }, last: 'Roll everything up in the tortillas.' },
  pita: { plural: 'pitas', photo: 'wrap', uses: { pita: 4 }, last: 'Stuff everything into the pitas.' },
  sandwich: { plural: 'sandwiches', photo: 'sandwich', uses: { bread: 8 }, last: 'Pile everything between slices of bread, toasted if you can.' },
  salad: { plural: 'salad', photo: 'salad', uses: { romaine: 1, bread: 4 }, last: 'Toss everything with the chopped romaine and eat it with the bread.' },
  chipsalad: { plural: 'salad with tortilla chips', photo: 'salad', uses: { romaine: 1, chips: 4 }, last: 'Toss everything with the chopped romaine and crush the tortilla chips over the top.' },
};

const FRUIT = {
  banana: { word: 'banana', n: 3, prep: 'Slice the bananas.' }, apple: { word: 'apple', n: 2, prep: 'Chop the apples small.' },
  berries: { word: 'berry', n: 2, prep: 'Thaw the berries in the fridge overnight, or for a minute in the microwave.' },
};
const FLAVOR = {
  peanut: { word: 'Peanut butter', uses: { peanutbutter: 6 }, say: 'Swirl in the peanut butter.' },
  cinnamon: { word: 'Cinnamon', not: 'berries', uses: { cinnamon: 2, sugar: 2 }, say: 'Stir in the cinnamon and sugar.' },
  honey: { word: 'Honey', uses: { honey: 3 }, say: 'Drizzle with the honey.' },
  maple: { word: 'Maple', uses: { maple: 3, cinnamon: 0.5 }, say: 'Drizzle with the maple syrup and dust with cinnamon.' },
};
const OATS = {
  hot: { word: 'oatmeal', photo: 'oatmeal', gear: [['microwave'], ['stove', 'pot']], uses: { oats: 2, salt: 0.5 }, step: 'Cook the oats and salt with twice as much water: about 2 minutes per bowl in the microwave, or 5 minutes in a pot, stirring.' },
  milky: { word: 'creamy oatmeal', photo: 'oatmeal', gear: [['microwave'], ['stove', 'pot']], uses: { oats: 2, milk: 2, salt: 0.5 }, step: 'Cook the oats and salt with the milk and the same amount of water: about 2 minutes per bowl in the microwave, or 5 minutes in a pot, stirring.' },
  toasted: { word: 'toasted oatmeal', photo: 'oatmeal', gear: [['stove', 'pot']], uses: { oats: 2, butter: 2, salt: 0.5 }, step: 'Toast the oats in the butter for 3 minutes until they smell like cookies. Add the salt and twice as much water and simmer 5 minutes, stirring.' },
  cold: { word: 'overnight oats', photo: 'parfait', gear: [[]], uses: { oats: 2, milk: 2, yogurt: 1 }, step: 'The night before, stir the oats, milk and yogurt together. Cover and refrigerate.', ahead: 'Make this the night before.' },
  yogurt: { word: 'yogurt bowl', photo: 'yogurt', gear: [[]], uses: { yogurt: 4, oats: 0.5 }, step: 'Spoon the yogurt into bowls and sprinkle with the oats.' },
};
const EGGVEG = ['pepper', 'mushroom', 'spinach', 'zucchini', 'corn', 'kale', 'asparagus', 'broccoli'];
const EGGCHEESE = { cheddar: 0.75, feta: 0.5, mozzarella: 0.75, parmesan: 0.4 };
const EGGBREAD = { tortilla: ['egg wraps', 4, 'Roll up in the tortillas.', 'scrambled'], bread: ['eggs on toast', 8, 'Pile onto the toasted bread.', 'scrambled'], corntortilla: ['egg tacos', 8, 'Fold into the warmed tortillas.', 'scrambled'], pita: ['egg pitas', 4, 'Stuff into the pitas.', 'scrambled'] };
const EGGTOP = { none: ['', {}, ''], salsa: ['salsa', { salsa: 0.5 }, ' Top with the salsa.'], avocado: ['avocado', { avocado: 1.5 }, ' Top with sliced avocado.'], hot: ['hot sauce', { hotsauce: 1.5 }, ' Finish with hot sauce.'], greenonion: ['green onion', { greenonion: 3 }, ' Scatter over the sliced green onions.'] };

/* ---------- writing the steps ---------- */

const cap = s => s[0].toUpperCase() + s.slice(1);
const add = (...sets) => { const out = {}; for (const s of sets) for (const k in s) out[k] = (out[k] || 0) + s[k]; return out; };
const listed = xs => xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;
const mins = n => `${n} minute${n === 1 ? '' : 's'}`;
const has = (list, x) => !!list && list.split(' ').includes(x);

// Amounts inside a step are written [[id:n]] for 4 servings and scaled when shown (see fill in format.js).
const tok = (id, n) => `[[${id}:${Math.round(n * 1000) / 1000}]]`;
/** When an ingredient is split between steps, say how much this step takes. */
function split(part, all, skip = []) {
  const ids = Object.keys(part).filter(id => !skip.includes(id) && all[id] > part[id] + 0.01);
  return ids.length ? ` Use ${listed(ids.map(id => tok(id, part[id])))} here and save the rest.` : '';
}
const scale = (uses, k) => Object.fromEntries(Object.entries(uses).map(([id, n]) => [id, n * k]));

// Dishes that hold less sauce than a panful, and how much broth orzo needs with each.
const LESS = {
  flatbread: { marinara: { marinara: 1.25 }, arrabbiata: { marinara: 1.25 }, creamytomato: { marinara: 1, creamcheese: 2 } },
  stuffedpeppers: { marinara: { marinara: 1.25 }, arrabbiata: { marinara: 1.25 }, creamytomato: { marinara: 1, creamcheese: 2 } },
};
const ORZO_BROTH = { marinara: 2, arrabbiata: 2, creamytomato: 2, olivecaper: 2.75 };
const SIMMER = { shrimp: 3, salmon: 5, chickenbreast: 7, chickenthigh: 10, tofu: 6, paneer: 5 };
const FINISH = { tacos: 5, burritos: 8, quesadillas: 16, gnocchi: 10, flatbread: 10, orzo: 12, friedrice: 8 };

function main([kind, pid, v1, v2, sid, tid]) {
  const d = DISHES[kind], p = PROTEINS[pid], s = SAUCES[sid], top = TOPS[tid], form = d.form || 'pan';
  const ids = [v1, v2].filter(v => v !== '-');
  const light = form === 'pizza' ? 0.6 : 1, vegLight = form === 'pizza' ? 0.6 : form === 'stuffed' ? 0.5 : 1;
  const base = { ...d.uses };
  if (kind === 'orzo') base.broth = ORZO_BROTH[sid] ?? 3.5;
  if (form === 'tray' && ids.length === 2) base.potato = 1;
  const sauce = scale({ ...s.uses, ...LESS[kind]?.[sid] }, d.more || 1);
  // Broth, smoked sausage and halloumi bring plenty of salt of their own.
  if (sauce.salt && (base.broth >= 3 || pid === 'smokedsausage' || pid === 'halloumi')) sauce.salt *= 0.4;
  if (form === 'pizza' && s.melt) delete sauce.butter;
  const vegUses = add(...ids.map(id => ({ [id]: VEG[id].n * (ids.length === 1 ? 1.5 : 1) * vegLight })));
  const uses = add(base, { [pid]: p.n * light }, vegUses, sauce, top?.uses);

  const veg = ids.map(v => VEG[v]), hard = veg.filter(v => !v.late).sort((x, y) => y.pan - x.pan), late = veg.filter(v => v.late);
  const words = vs => listed(vs.map(v => v.word)), cuts = hard.map(v => v.prep);
  const longest = Math.max(0, ...hard.map(v => v.pan)), lateMins = Math.max(0, ...late.map(v => v.pan));
  const cool = s.cool && !(form === 'tray' && sid === 'misobutter'), simmer = cool ? 0 : s.cook || 1;
  const later = (s.later || []).filter(id => sauce[id]), stirLater = later.length ? ` Off the heat, stir in ${listed(later.map(id => ['lemon', 'lime'].includes(id) ? `the juice of ${tok(id, sauce[id])}` : tok(id, sauce[id])))}.` : '';
  const sauceHint = split(Object.fromEntries(Object.entries(sauce).filter(([id]) => !later.includes(id))), uses);
  const mix = s.mix && s.mix + (s.pan ? '' : sauceHint);
  const topPrep = top?.prep && top.prep + split(top.uses, uses);
  const finish = top ? ` ${top.say}${top.prep ? '' : split(top.uses, uses, ['oil']).replace(' here and save the rest', '')}` : '';
  const gravy = sid === 'gravy', butter = s.melt && sauce.butter ? ' and the butter' : '';
  const cutting = [cuts.length && `Cut ${listed(cuts)}.`, p.prep].filter(Boolean).join(' ');
  const onion = form === 'curry' || form === 'soup' ? 'Dice the onion.' : '';
  const prep = [cutting, onion, topPrep, mix].filter(Boolean).join(' ');
  const season = p.veg || pid.includes('sausage') ? '' : `Season the ${p.word} with a pinch of salt. `;
  const crowd = p.n * light >= 1.2 && p.n < 2 ? ', in two batches if the pan is crowded' : '';

  const brown = (oil = 'half the oil', minutes = p.pan, done = p.safe) => p.veg
    ? `Get the pan hot over medium high heat with ${oil}. Cook the ${p.word} for about ${mins(minutes)}, ${done}. Move to a clean plate.`
    : `${season}Get the pan hot over medium high heat with ${oil}. Add the ${p.word} in one layer${crowd}, and leave it alone for the first 2 minutes so it browns. Cook about ${mins(minutes)} in all, ${done}. Move to a clean plate.`;
  // Slow vegetables get a head start so quick ones don't turn to mush.
  const gap = hard.length === 2 ? hard[0].pan - hard[1].pan : 0;
  const softened = (oil = 'the rest of the oil') => {
    const onions = gravy ? 'Cook the sliced onion in the butter over medium heat for 10 minutes, until golden. ' : '';
    const first = !hard.length ? '' : gap >= 3
      ? `Cook the ${hard[0].word} in ${oil} with a pinch of salt for ${mins(gap)}. Add the ${hard[1].word} and cook about ${mins(hard[1].pan)} more, until both are browned at the edges and just tender.`
      : `Cook the ${words(hard)} in ${oil} with a pinch of salt for about ${mins(longest)}, until browned at the edges and just tender.`;
    const second = !late.length ? '' : hard.length ? ` Add the ${words(late)} for the last ${mins(lateMins)}.` : `Cook the ${words(late)} in ${oil} with a pinch of salt for ${mins(lateMins)}.`;
    return onions + first + second;
  };
  const reduce = s.pan ? s.pan + sauceHint.replace(' here and save the rest', ' for the sauce') : `Pour in the sauce${butter}, scrape up the browned bits, and simmer ${simmer > 1 ? `about ${mins(simmer)}, until it coats a spoon` : 'for 1 minute, until glossy'}.`;
  const back = `Return the ${p.word}${s.withP ? ` and the ${s.withP}` : ''} and any juices for 1 minute, just to heat through.${stirLater}`;
  const lemonLate = sid === 'lemoncream' ? ' Take it off the heat and stir in the lemon juice.' : '';
  const onTop = s.drizzle ? ' Drizzle with the sauce.' : '';
  const steps = [];
  let total;

  if (form === 'tray') {
    const timed = [[40, 'potatoes'], ...veg.map(v => [v.tray, v.word]), [p.tray, p.word]].sort((x, y) => y[0] - x[0]);
    const groups = [];
    for (const [t, w] of timed) groups.length && groups.at(-1).t - t < 4 ? groups.at(-1).what.push(w) : groups.push({ t, what: [w] });
    steps.push(`Heat the oven to 425F with the baking sheet inside, so the food sizzles when it lands. ${cutting} Cut the potatoes into 1 inch chunks.`);
    steps.push([`Coat the potatoes, vegetables and ${p.word} in the oil and a good pinch of salt, keeping them apart for now.`, mix, butter && 'Melt the butter and stir it into the sauce.', topPrep].filter(Boolean).join(' '));
    groups.forEach((g, i) => {
      const more = g.t - (groups[i + 1]?.t ?? 0), final = i === groups.length - 1;
      steps.push(`${i ? 'Add' : 'Spread'} the ${listed(g.what)} ${i ? 'to' : 'out on'} the hot baking sheet and roast for ${mins(more)}${final ? `, ${p.safe}${cool ? '' : '. Spoon the sauce over for the last 5 minutes'}` : ''}.${i || final ? '' : ' Use two sheets if everything won\'t fit in one layer.'}`);
    });
    steps.push(`${cool ? 'Drizzle the sauce over everything.' : 'Toss everything in the sauce on the sheet.'}${stirLater.replace('Off the heat, stir', ' Scatter')}${finish}`);
    total = 55;
  } else if (form === 'curry') {
    const browned = !['shrimp', 'salmon'].includes(pid) && !p.one, cooking = SIMMER[pid] ?? 8;
    steps.push(kind === 'curry' ? RICE : 'Keep the naan ready to warm at the end.', prep);
    steps.push(`${browned ? `${season}Brown the ${p.word} in half the oil over medium high heat for 3 minutes and move to a plate. It finishes in the sauce. ` : ''}Cook the onion in ${browned ? 'the rest of the oil' : 'the oil'} over medium heat for 6 minutes, until golden. Add the ${s.bloom} and stir for 1 minute, until it smells amazing.`);
    steps.push(`Add the ${s.liquid}, plus ${tok('water', s.water || 0.75)}.${s.first ? ` Simmer, covered, for ${mins(s.first)}.` : ''}${hard.length ? ` ${gap >= 3 ? `Add the ${hard[0].word} and simmer, covered, for ${mins(gap)}. Add the ${hard[1].word} and cook ${mins(hard[1].pan)} more.` : `Add the ${words(hard)} and simmer, covered, for ${mins(longest)}.`}` : ''}`);
    steps.push(`Add the ${p.word} and simmer, uncovered, about ${mins(cooking)}, ${p.veg ? 'until hot through and the sauce has thickened' : p.safe}.${late.length ? ` Stir in the ${words(late)} for the last ${mins(late.some(v => v.word === 'kale') ? 4 : 2)}.` : ''}${s.end ? ' ' + s.end : ''}`);
    steps.push(`Taste, and add salt if it needs it. Serve ${kind === 'curry' ? 'over the rice' : 'with the naan, warmed in a dry pan'}.${finish}`);
    total = 20 + longest + cooking + (browned ? 3 : 0);
  } else if (form === 'soup') {
    const spuds = !!d.uses.potato, toast = !!d.uses.mozzarella, meat = !p.veg && !p.ground;
    const slow = hard.filter(v => v.root), quick = hard.filter(v => !v.root), sharp = ['lemongarlic', 'cuminlemon'].includes(sid);
    steps.push(prep + (spuds ? ' Cut the potatoes into small cubes.' : ''));
    steps.push(`${season}Cook the onion${p.veg ? '' : ` and ${p.word}`} in the oil over medium heat for about ${mins(p.veg ? 6 : meat ? 5 : 8)}${p.veg || meat ? ', until golden' : `, ${p.safe}`}.${meat ? ` Take out the ${p.word}. It finishes in the soup.` : ''}`);
    steps.push(`${sharp ? 'Add' : `Stir in the sauce${butter} and let it bubble for 2 minutes. Add`} the ${listed(['broth', ...(spuds ? ['potatoes'] : []), ...slow.map(v => v.word)])} and simmer for 15 minutes${spuds || slow.length ? ', until tender' : ''}.${quick.length ? ` Add the ${words(quick)} for the last ${mins(Math.max(...quick.map(v => v.pan)))}.` : ''}${meat ? ` Return the ${p.word} for the last 8 minutes, ${p.safe}.` : ''}`);
    steps.push(`${p.veg || late.length ? `Add the ${listed([...(p.veg ? [p.word] : []), ...late.map(v => v.word)])} and cook 4 more minutes. ` : ''}${p.one ? 'Mash a few against the side to thicken it. ' : ''}${sharp ? `Stir in the sauce${butter} and simmer 2 more minutes. ` : ''}Taste for salt.`);
    steps.push(`${toast ? 'Toast the bread in a dry pan or the oven, cover with the mozzarella, and let it melt. Serve with the soup.' : 'Ladle into bowls.'}${finish}`);
    total = 10 + 6 + 17 + (p.veg || late.length ? 4 : 0) + (toast ? 4 : 0);
  } else if (form === 'brothy') {
    steps.push(prep, brown('the oil').replace('Get the pan hot', 'Get a deep pot hot').replace('the pan is crowded', 'the pot is crowded'));
    steps.push(`${cool ? 'Pour in the broth' : 'Pour the sauce into the hot pot and let it sizzle for 30 seconds. Add the broth'}, scrape up the browned bits, and bring to a simmer.${hard.length ? (gap >= 3 ? ` Cook the ${hard[0].word} in it for ${mins(gap)}, then add the ${hard[1].word} for ${mins(Math.max(2, hard[1].pan - 2))}.` : ` Cook the ${words(hard)} in it for ${mins(Math.max(3, longest - 2))}.`) : ''}`);
    steps.push(`Add the rice noodles${late.length ? ` and ${words(late)}` : ''} and cook until tender, about 4 minutes.${cool ? ' Take the pot off the heat and stir in the sauce.' : ''}`);
    steps.push(`Divide between bowls with the ${p.word} on top.${finish}`);
    total = 10 + p.pan + longest + 8;
  } else if (form === 'onepan') {
    const creamy = !!sauce.cream;
    steps.push(prep, brown());
    steps.push(`${hard.length ? softened() + ' ' : ''}Stir in the orzo${hard.length ? '' : ' with the rest of the oil'} and toast it for 1 minute.`);
    steps.push(`Pour in ${creamy ? 'the broth' : `the sauce${butter} and the broth`}. Simmer, stirring often so it doesn't stick, for 10 to 12 minutes, until the orzo is tender and creamy.${!hard.length && late.length ? ` Add the ${words(late)} for the last ${mins(lateMins)}.` : ''}${creamy ? ' Stir in the sauce for the last 3 minutes.' : ''}`);
    steps.push(`${back} Loosen with a splash of water if it is thick.${lemonLate}${finish}`);
    total = 10 + p.pan + longest + 13;
  } else if (form === 'pizza') {
    steps.push(`Heat the oven to 450F. ${prep}`, brown(), softened());
    steps.push(`Set the naan on a baking sheet. Spread thinly with the sauce, then add the ${p.word}, ${words(veg)} and mozzarella. Bake until bubbling and crisp at the edges, 7 to 9 minutes.`);
    steps.push(`Cut into pieces.${finish}`);
    total = 10 + p.pan + longest + 10;
  } else if (form === 'crumbed') {
    const flat = pid === 'chickenbreast' ? 'Slice each chicken breast in half through the side to make thin cutlets.' : pid === 'porkchop' ? 'Pound the pork chops to about half an inch thick between two sheets of plastic.' : 'Cut the tofu into 4 thick slabs and press them dry with a towel.';
    const done = pid === 'porkchop' ? 'deep golden and 145F inside' : pid === 'tofu' ? 'deep golden and crisp' : 'deep golden and 165F inside';
    if (d.first) steps.push(d.first);
    steps.push(`${flat} ${[cuts.length && `Cut ${listed(cuts)}.`, kind === 'katsu' && `Shred ${tok('cabbage', base.cabbage)} as fine as you can and keep it in ice water, then drain it well.`, topPrep, mix].filter(Boolean).join(' ')}`);
    steps.push(`Season the ${p.word} with ${tok('salt', d.uses.salt)}. Set out three plates: the flour, the eggs beaten with a splash of water, and the breadcrumbs. Coat each piece in flour, then egg, then press it into the crumbs.`);
    steps.push(`${softened('a spoon of the oil')} Move to a plate and wipe out the pan.`);
    steps.push(`Heat the rest of the oil over medium heat until a crumb sizzles. It should be about a quarter inch deep, so use at least 6 tbsp in any pan and add more between batches if it runs low. Fry the ${p.word} for 3 to 4 minutes a side, until ${done}, in batches so the pan isn't crowded. Rest on a rack or paper towel and sprinkle with a little salt.`);
    const warm = s.pan ? `Pour off the oil and wipe the pan. ${reduce} Spoon it over. ` : `Pour off the oil, warm the sauce${butter} in the pan for ${mins(Math.max(1, simmer))},${stirLater ? stirLater.replace(' Off the heat, stir in', ' take it off the heat, stir in').replace(/\.$/, ',') : ''} and spoon it over. `;
    steps.push(kind === 'katsu'
      ? `Slice and lay over the rice with the ${words(veg)} and the shredded cabbage. Serve the sauce on the side.${finish}`
      : `${cool ? '' : warm}Slice and serve with the ${words(veg)}${cool ? ' and the sauce on the side' : ''}.${lemonLate}${finish}`);
    total = 35 + longest + (kind === 'katsu' ? 10 : 0);
  } else if (form === 'stuffed') {
    steps.push(`Heat the oven to 425F. Halve the peppers from top to bottom, scoop out the seeds, and roast cut side down on a baking sheet for 15 minutes. ${prep}`);
    steps.push(brown(), `${softened()} Pour in the sauce${butter}, return the ${p.word}, and simmer 4 minutes, until thick enough to mound on a spoon.`);
    steps.push('Turn the peppers over, fill them, and cover with the mozzarella. Roast 10 minutes more, until golden and bubbling.');
    steps.push(`Let them cool for a few minutes.${finish}`);
    total = 50;
  } else if (kind === 'friedrice') {
    steps.push('Rinse the rice. Bring it to a boil with 1½ times as much water, then cover, turn the heat to low, and cook 15 minutes. Spread it on a plate so the steam escapes. Dry rice fries, wet rice clumps.');
    steps.push(prep, `Beat the eggs. Scramble them in a spoon of the oil over medium high heat until set, and move to a plate. ${brown('another spoon of the oil')}`);
    steps.push(softened('another spoon of the oil'));
    steps.push('Add the rest of the oil and the rice. Press it flat and leave it alone for 2 minutes so it crisps, then toss.');
    steps.push(`Return the ${p.word} and eggs, pour the sauce${butter} around the edge of the pan, and toss for 1 minute.${finish}`);
    total = 25 + p.pan + longest;
  } else {
    if (d.boil) steps.push('Put a large pot of well salted water on to boil.');
    else if (d.first) steps.push(d.first + split(base, uses, ['salt', 'oil', 'rice', 'quinoa', 'couscous', 'sesameoil', 'egg', 'flour', 'breadcrumbs', 'gochujang', 'sugar']));
    steps.push(prep, brown());
    const boiling = d.boil ? `While the vegetables cook, boil the ${d.boil} until just tender. Save a mug of the water, then drain. ` : '';
    const toss = d.boil || d.toss, splash = d.boil ? 'a splash of the saved water' : 'a splash of water';
    if (toss && cool) {
      steps.push(boiling + softened());
      steps.push(`Return the ${p.word}, add the ${toss} with ${splash}, and toss until hot. Take the pan off the heat, add the sauce, and toss until everything is coated.${finish}`);
    } else if (toss) {
      steps.push(boiling + softened(), reduce);
      steps.push(`${back} Add the ${toss} with ${splash} and toss until everything is coated.${lemonLate}${finish}`);
    } else {
      steps.push(softened());
      steps.push(cool ? `${back} Take the pan off the heat${s.drizzle ? '' : ' and stir in the sauce'}.` : `${reduce} ${back}${lemonLate}`);
      steps.push(d.last + onTop + finish);
    }
    total = 10 + p.pan + longest + simmer + (gravy ? 10 : 0) + (FINISH[kind] || 2);
  }

  return {
    name: kind === 'katsu' ? `${cap(p.one || p.word)} katsu with rice` : `${s.word} ${p.one || p.word} ${d.plural}`, side: `with ${words(veg)}${top ? `, topped with ${top.word}` : ''}`, kind, sauce: s.word, sign: `${kind}.${pid}.${sid}`,
    style: s.style, cuisine: d.cuisine || s.cuisine, meals: ['l', 'd'], mins: Math.ceil((Math.max(d.mins, total) + (p.slow || 0)) / 5) * 5, fancy: Math.max(d.fancy || 1, top ? 2 : 1, s.easy ? 1 : 2),
    gear: d.gear, uses, steps: steps.filter(Boolean).map(x => x.trim()), spicy: !!s.spicy, photo: kind === 'tray' && pid === 'salmon' ? 'salmon' : kind === 'tray' && pid.startsWith('chicken') ? 'tray2' : d.photo || null,
  };
}

function cold([hold, pid, c1, c2, did]) {
  const h = HOLDERS[hold], p = READY[pid], d = DRESSINGS[did];
  return {
    name: `${d.word} ${p.one || p.word} ${h.plural}`, side: `with ${CRUNCH[c1].word} and ${CRUNCH[c2].word}`, kind: hold, sauce: d.word, sign: `${hold}.${pid}.${did}`,
    style: d.style, cuisine: d.cuisine, meals: ['l'], fancy: 1, mins: 12, gear: [[]], uses: add(h.uses, { [pid]: p.n, [c1]: CRUNCH[c1].n, [c2]: CRUNCH[c2].n }, d.uses),
    steps: [`${p.prep}${hold.endsWith('salad') ? '' : p.mash || ''} ${CRUNCH[c1].prep} ${CRUNCH[c2].prep}`, `${d.mix} Mix it with the ${p.word}, then taste for salt.`, h.last], spicy: !!d.spicy, photo: h.photo,
  };
}

function oats([base, fruit, flavor]) {
  const b = OATS[base], f = FRUIT[fruit], v = FLAVOR[flavor];
  return {
    name: `${v.word} ${f.word} ${b.word}`, kind: base, sign: `${base}.${fruit}.${flavor}`, style: 'any', cuisine: 'american', meals: ['b'], fancy: 1, mins: 8, gear: b.gear, uses: add(b.uses, { [fruit]: f.n }, v.uses),
    steps: [b.step, `${f.prep} ${v.say} Top with the fruit.`], spicy: false, photo: b.photo, ahead: b.ahead || null,
  };
}

function eggs([veg, cheese, bread, top]) {
  const v = VEG[veg], [what, n, last, photo] = EGGBREAD[bread], [word, extra, say] = EGGTOP[top];
  return {
    name: `${cap(v.word)} and ${cheese} ${what}`, side: word && `topped with ${word}`, kind: 'eggs', sign: `${veg}.${cheese}.${bread}`, style: cheese === 'feta' ? 'mediterranean' : 'comfort', cuisine: cheese === 'feta' ? 'european' : 'american', meals: ['b'],
    fancy: 1, mins: 15, gear: [['stove', 'pan']], uses: add({ egg: 8, [veg]: v.n, [cheese]: EGGCHEESE[cheese], [bread]: n, oil: 1, butter: 1, salt: 0.75 }, extra),
    steps: [`${v.prep ? `Cut ${v.prep}. ` : ''}Cook the ${v.word} in the oil over medium heat for ${mins(v.pan)}. Beat the eggs with the salt.`, `Melt in the butter, pour in the eggs, and stir slowly over low heat until fully set, with no liquid left. Fold in the ${cheese}.`, last + say], spicy: top === 'hot', photo,
  };
}

/* ---------- what goes with what ---------- */

const WRITERS = { x: main, c: cold, o: oats, e: eggs };

// Pairs that are allowed by the style rules but don't taste right.
function clash(kind, pid, sid) {
  const fishy = pid === 'salmon' || pid === 'shrimp';
  if (fishy && has('marinara creamytomato bbq gravy enchilada salsa peanut hoisin buttermasala peanutcurry', sid)) return pid === 'salmon' || !has('marinara creamytomato peanut buttermasala', sid);
  if (pid === 'steak' && has('peanut sweetsour olivecaper bbq', sid)) return true;
  if (pid === 'whitebeans' && has('creamytomato bbq honeymustard maplemustard sundriedcream', sid)) return true;
  if (pid === 'smokedsausage' && has('parsleybutter', sid)) return true;
  if (has('groundbeef groundturkey groundpork', pid) && has('misobutter piccata pesto limefish lemoncream balsamic honeymustard maplemustard parsleybutter tahini', sid)) return !(pid === 'groundpork' && sid === 'limefish');
  if (pid === 'chickpeas' && has('sundriedcream lemoncream creamytomato', sid)) return true;
  if (pid === 'halloumi' && has('marinara creamytomato sundriedcream lemoncream yogurtherb', sid)) return true;
  if (pid === 'plantground' && has('misobutter piccata pesto limefish lemoncream balsamic honeymustard maplemustard parsleybutter tahini', sid)) return true;
  if (pid === 'tofu' && has('gravy creamyherb parsleybutter honeymustard olivecaper enchilada', sid)) return true;
  if (pid === 'chickpeas' && has('gravy enchilada', sid)) return true;
  if (pid === 'kidneybeans' && has('parsleybutter honeymustard maplemustard creamyherb', sid)) return true;
  if (pid === 'lentils' && has('pesto piccata creamytomato', sid)) return true;
  if (pid === 'edamame' && !has('bowl noodles ricenoodles friedrice noodlesoup quinoa', kind)) return true;
  if (pid === 'tempeh' && has('parsleybutter creamyherb limefish', sid)) return true;
  if (sid === 'limefish' && has('noodles friedrice tray', kind)) return true;
  if ((sid === 'redcurry' || sid === 'jcurry') && kind !== 'curry') return true;
  if (sid === 'katsusauce' && kind !== 'katsu') return true;
  if (has('koreanbbq jeyuk', sid) && !has('steak groundbeef porkchop groundpork chickenthigh chickenbreast tofu plantground', pid)) return true;
  if (sid === 'sesamegarlic' && !has('steak groundbeef porkchop groundpork chickenthigh chickenbreast tofu plantground', pid)) return true;
  if (sid === 'garlicpaprika' && !has('chickenbreast chickenthigh shrimp porkchop chickpeas sausage', pid)) return true;
  if (sid === 'buffalo' && has('steak kidneybeans whitebeans tempeh groundbeef groundturkey', pid)) return true;
  if (has('dijoncream paprikacream', sid) && has('kidneybeans whitebeans chickpeas tempeh tofu shrimp', pid)) return true;
  if (sid === 'kungpao' && has('salmon edamame', pid)) return true;
  if (sid === 'jcurry' && has('salmon shrimp edamame tempeh', pid)) return true;
  if (sid === 'chimichurri' && kind === 'burritos') return true;
  // Sauces cooked their own way only fit dishes whose steps know how.
  if (SAUCES[sid].pan && !has('bowl couscous quinoa pitas mash cutlets tacos lettucewraps', kind)) return true;
  if (SAUCES[sid].later && !has('bowl couscous quinoa pitas mash cutlets tacos lettucewraps loadedsweet gnocchi pasta noodles ricenoodles udon eggnoodles', kind)) return true;
  if (sid === 'chimichurri' && !has('steak chickenthigh chickenbreast porkchop shrimp halloumi', pid)) return true;
  if (sid === 'buffalo' && has('salmon shrimp porkchop sausage smokedsausage', pid)) return true;
  if (pid === 'halloumi' && has('olivecaper piccata', sid)) return true;
  if (pid === 'shrimp' && has('honeymustard maplemustard balsamic', sid)) return true;
  if (pid === 'kidneybeans' && sid === 'gravy') return true;
  if (pid === 'lentils' && has('lemoncream sundriedcream', sid)) return true;
  if (kind === 'loadedsweet' && has('gravy olivecaper honeymustard maplemustard parsleybutter creamyherb', sid)) return true;
  if (kind === 'quinoa' && has('sweetsour hoisin blackpepper sriracha', sid)) return true;
  return false;
}

// One of each kind is plenty.
const ALIKE = ['broccoli cauliflower cabbage brussels', 'spinach kale', 'mushroom eggplant'];
const pairOk = (v1, v2) => v1 !== v2 && !ALIKE.some(g => has(g, v1) && has(g, v2));
/** Vegetables that can join `v` in a signature. */
export const partners = (x, v) => x.veg.filter(y => pairOk(v, y));

// Toppings that get lost, double up, or fight with what is already there.
function topClash(kind, pid, sid, t) {
  if (has('soup toastsoup noodlesoup', kind) && has('choppedsalad cucumber slaw pickledonion', t)) return true;
  if (has('toastsoup flatbread', kind) && t === 'crumbs') return true;
  if (t === 'peanuts' && SAUCES[sid].style === 'indian' && !has('coconut peanutcurry', sid)) return true;
  if (t === 'lemonparsley' && has('lemongarlic piccata lemoncream parsleybutter creamyherb dijoncream garlicpaprika', sid)) return true;
  if (has('fetaparsley olives', t) && sid === 'garlicpaprika') return true;
  if (sid === 'jcurry' && t !== 'cucumber') return true;
  if (t === 'olives' && sid === 'olivecaper') return true;
  if (t === 'pickledonion' && sid === 'balsamic') return true;
  if (has('limecilantro basilime slaw', t) && has('limefish citrus', sid)) return true;
  if (kind === 'katsu' && !has('sesame cucumber', t)) return true;
  return t === 'fetaparsley' && pid === 'halloumi';
}
// Dry spice sauces over plain grain need something juicy or creamy on top.
const needsTop = (kind, sid) => has('bowl quinoa couscous', kind) && has('chililime smoky citrus cuminlemon', sid);
const JUICY = 'avocado jalapeno choppedsalad raita slaw';

/** Every dish, protein and sauce that works together, with the vegetables and toppings it can take. */
export const SIGNATURES = (() => {
  const out = [];
  for (const [kind, d] of Object.entries(DISHES)) for (const [sid, s] of Object.entries(SAUCES)) {
    if (!has(d.styles, s.style) || (d.sauces && !has(d.sauces, sid)) || !!s.curry !== (d.form === 'curry')) continue;
    for (const [pid, p] of Object.entries(PROTEINS)) {
      if (!has(p.styles, s.style) || has(d.not, pid) || (d.only && !has(d.only, pid)) || (d.form === 'tray' && !p.tray) || clash(kind, pid, sid)) continue;
      const veg = Object.keys(VEG).filter(v => (d.onlyveg ? has(d.onlyveg, v) : has(VEG[v].styles, s.style) && !has(d.noveg, v)) && (d.form !== 'tray' || VEG[v].tray));
      const tops = Object.keys(TOPS).filter(t => has(TOPS[t].styles, s.style) && !(TOPS[t].pan && !d.gear[0].includes('pan'))
        // A cold yogurt topping on a yogurt sauce, or cheese on a fish dish, adds nothing.
        && !(s.uses.yogurt && TOPS[t].uses.yogurt) && !(s.uses.sourcream && TOPS[t].uses.sourcream) && !((pid === 'salmon' || pid === 'shrimp') && t === 'cheddar') && !(sid === 'redcurry' && t === 'cucumber')
        && !topClash(kind, pid, sid, t) && !(needsTop(kind, sid) && !has(JUICY, t)));
      out.push({ kind, pid, sid, style: s.style, cuisine: d.cuisine || s.cuisine, veg, tops, fancy: Math.max(d.fancy || 1, s.easy ? 1 : 2), mustTop: needsTop(kind, sid), make: (v1, v2, t) => ['x', kind, pid, v1, v2, sid, t].join('.') });
    }
  }
  return out;
})();
const SIGN = new Map(SIGNATURES.map(x => [`${x.kind}.${x.pid}.${x.sid}`, x]));

const coldOk = (hold, pid, c1, c2, did) => {
  const pair = [c1, c2];
  if (c1 === c2 || has(DRESSINGS[did].not, pid)) return false;
  if (pair.includes('apple') && (!has('mustardmayo curried lemonyogurt', did) || pid === 'tuna' || pair.some(c => has('tomato avocado', c)))) return false;
  if (hold.endsWith('salad') && pair.includes('romaine')) return false;
  return !(hold === 'chipsalad' && !has('salsalime chipotlemayo lemonherb', did));
};
const eggOk = (v, c, b, t) => !(c === 'feta' && (v === 'corn' || b === 'corntortilla')) && !(c === 'mozzarella' && b === 'corntortilla') && !(c === 'parmesan' && (b === 'corntortilla' || v === 'corn')) && !(t === 'salsa' && !has('tortilla corntortilla', b)) && !(t === 'avocado' && c === 'mozzarella');

/** The small sets, short enough to list in full: cold lunches and breakfasts. */
export const LISTED = (() => {
  const out = [], cs = Object.keys(CRUNCH);
  for (const h in HOLDERS) for (const p in READY) for (const d in DRESSINGS) for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (coldOk(h, p, cs[i], cs[j], d)) out.push(['c', h, p, cs[i], cs[j], d].join('.'));
  for (const b in OATS) for (const f in FRUIT) for (const v in FLAVOR) if (!has(FLAVOR[v].not, f)) out.push(['o', b, f, v].join('.'));
  for (const v of EGGVEG) for (const c in EGGCHEESE) for (const b in EGGBREAD) for (const t in EGGTOP) if (eggOk(v, c, b, t)) out.push(['e', v, c, b, t].join('.'));
  return out;
})();
const listedIds = new Set(LISTED);

function allowed(id) {
  if (listedIds.has(id)) return true;
  const [x, kind, pid, v1, v2, sid, t, extra] = id.split('.');
  const sign = x === 'x' && extra === undefined && SIGN.get(`${kind}.${pid}.${sid}`);
  return !!sign && sign.veg.includes(v1) && (v2 === '-' || (sign.veg.includes(v2) && sign.veg.indexOf(v1) < sign.veg.indexOf(v2) && pairOk(v1, v2))) && (t === '-' || sign.tops.includes(t));
}

const made = new Map();
/** Build one recipe from its id, or undefined if the rules don't allow it. */
export function generate(id) {
  if (made.has(id)) return made.get(id);
  if (typeof id !== 'string' || !allowed(id)) return undefined;
  const [k, ...parts] = id.split('.'), recipe = { id, ...WRITERS[k](parts) };
  if (made.size > 20000) made.clear();
  made.set(id, recipe);
  return recipe;
}

/** Ingredients a signature always needs, before vegetables and topping. */
export const coreOf = x => [...Object.keys(DISHES[x.kind].uses), x.pid, ...Object.keys(SAUCES[x.sid].uses)];
export const dishOf = x => ({ gear: DISHES[x.kind].gear, mins: DISHES[x.kind].mins + (PROTEINS[x.pid].slow || 0), spicy: !!SAUCES[x.sid].spicy });
export const topUses = t => Object.keys(TOPS[t].uses);
