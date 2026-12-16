// Typical nutrition for one of each ingredient's own units (see ingredients.js), as
// [calories, protein g, carbs g, fat g]. Rounded from standard USDA food composition values for the
// usual store product. Real brands vary, so treat every total built from these as an estimate.
export const NUTRITION = {
  onion: [44, 1.2, 10, 0.1], garlic: [4, 0.2, 1, 0], ginger: [5, 0.1, 1, 0], pepper: [30, 1, 7, 0.3],
  broccoli: [85, 7, 17, 1], carrot: [25, 0.6, 6, 0.1], potato: [349, 9, 79, 0.4], sweetpotato: [112, 2, 26, 0.1],
  tomato: [22, 1, 5, 0.2], spinach: [7, 0.9, 1.1, 0.1], romaine: [68, 5, 13, 1.2], cabbage: [175, 9, 41, 0.7],
  cucumber: [45, 2, 11, 0.3], zucchini: [34, 2.4, 6, 0.6], mushroom: [6, 0.9, 0.9, 0.1], greenonion: [5, 0.3, 1, 0],
  cilantro: [4, 0.3, 0.6, 0.1], lime: [11, 0.2, 3.7, 0], lemon: [12, 0.2, 4, 0.1], avocado: [240, 3, 13, 22],
  banana: [105, 1.3, 27, 0.4], greenbean: [9, 0.5, 2, 0], asparagus: [6, 0.6, 1.1, 0], cauliflower: [144, 11, 28, 1.6],
  eggplant: [113, 4.5, 27, 0.8], kale: [8, 0.6, 1.4, 0.1], bokchoy: [4, 0.4, 0.6, 0], brussels: [12, 1, 2.5, 0.1],
  snappea: [12, 0.8, 2, 0], redonion: [44, 1.2, 10, 0.1], jalapeno: [4, 0.1, 0.9, 0], basil: [5, 0.8, 0.6, 0.1],
  parsley: [22, 1.8, 3.8, 0.5], apple: [95, 0.5, 25, 0.3],
  chickenbreast: [545, 102, 0, 12], chickenthigh: [550, 89, 0, 19], groundbeef: [1152, 78, 0, 91], groundturkey: [680, 85, 0, 37],
  groundpork: [1200, 77, 0, 96], steak: [700, 96, 0, 32], smokedsausage: [90, 3.5, 1, 8], porkchop: [650, 96, 0, 27],
  bacon: [43, 3, 0.1, 3.3], sausage: [1300, 64, 9, 110], salmon: [940, 92, 0, 61], rotisserie: [270, 38, 0, 12],
  tofu: [22, 2.4, 0.6, 1.2], tempeh: [54, 5.7, 2.7, 3], plantground: [1000, 90, 30, 60], paneer: [90, 5.5, 1, 7],
  halloumi: [90, 6, 0.5, 7], hummus: [410, 19, 35, 24], pesto: [80, 1.5, 1, 8], gnocchi: [38, 1, 8, 0.1], ham: [30, 5, 1, 1],
  egg: [72, 6.3, 0.4, 4.8], milk: [150, 8, 12, 8], butter: [102, 0.1, 0, 11.5], cheddar: [455, 28, 1.5, 37],
  mozzarella: [340, 25, 4, 25], parmesan: [420, 38, 4, 28], feta: [400, 21, 6, 32], yogurt: [170, 23, 9, 4.5],
  sourcream: [445, 5.5, 10, 45], cream: [820, 7, 7, 88], creamcheese: [99, 1.7, 1.6, 10],
  bread: [75, 2.5, 14, 1], tortilla: [140, 4, 24, 3.5], corntortilla: [52, 1.4, 11, 0.7], bun: [120, 4, 22, 2],
  naan: [260, 9, 45, 5], pita: [165, 5.5, 33, 0.7],
  oil: [120, 0, 0, 14], salt: [0, 0, 0, 0], blackpepper: [6, 0.2, 1.5, 0.1], flour: [455, 13, 95, 1.2], sugar: [48, 0, 12.5, 0],
  honey: [64, 0, 17, 0], soysauce: [9, 1.3, 0.8, 0], vinegar: [3, 0, 0, 0], mustard: [9, 0.6, 0.5, 0.6], mayo: [94, 0.1, 0.1, 10],
  chilipowder: [8, 0.4, 1.4, 0.4], cumin: [8, 0.4, 0.9, 0.5], curry: [7, 0.3, 1.2, 0.3], italian: [5, 0.2, 1, 0.1],
  paprika: [6, 0.3, 1.2, 0.3], cinnamon: [6, 0.1, 2, 0], flakes: [6, 0.2, 1, 0.3], garam: [7, 0.3, 1.3, 0.3],
  coriander: [5, 0.2, 1, 0.3], oregano: [3, 0.1, 0.7, 0], sesameoil: [120, 0, 0, 14], sesameseed: [52, 1.6, 2, 4.5],
  hoisin: [35, 0.5, 7, 0.5], gochujang: [40, 1, 9, 0.2], miso: [34, 2, 4.5, 1], fishsauce: [6, 0.9, 0.7, 0], redcurry: [20, 0.5, 3, 0.7],
  tahini: [89, 2.6, 3.2, 8], chipotle: [10, 0.4, 2, 0.4], enchilada: [70, 2, 12, 2], ricevinegar: [3, 0, 0, 0], redwinevinegar: [3, 0, 0, 0],
  ketchup: [20, 0.2, 5, 0], franks: [1, 0, 0, 0], panko: [190, 6, 38, 1], balsamic: [14, 0, 2.7, 0], worcestershire: [13, 0, 3.3, 0],
  maple: [52, 0, 13.4, 0], cornstarch: [30, 0, 7.3, 0], tomatopaste: [13, 0.7, 3, 0.1], olives: [155, 1, 8, 15], capers: [2, 0.2, 0.4, 0],
  sundried: [235, 5.5, 26, 15.5], peanuts: [850, 35, 24, 72], couscous: [650, 22, 134, 1], quinoa: [625, 24, 109, 10],
  orzo: [105, 3.7, 21, 0.4], udon: [37, 1, 7.5, 0.2], ricenoodles: [103, 1, 23, 0.2], eggnoodles: [109, 4, 20, 1.2], rice: [675, 13, 148, 1.2],
  spaghetti: [105, 3.7, 21, 0.4], penne: [105, 3.7, 21, 0.4], oats: [300, 10, 54, 5], breadcrumbs: [427, 14, 78, 6],
  marinara: [130, 4, 20, 4], dicedtomato: [74, 3.7, 16, 0.4], blackbeans: [320, 21, 57, 1], chickpeas: [350, 19, 57, 6],
  whitebeans: [300, 20, 54, 1], kidneybeans: [320, 21, 57, 1], lentils: [680, 49, 115, 2], tuna: [120, 26, 0, 1],
  coconutmilk: [920, 9, 13, 95], broth: [15, 0.5, 3, 0], salsa: [70, 3, 15, 0], bbq: [480, 2, 113, 1.7], hotsauce: [15, 0.3, 3, 0.1],
  peanutbutter: [95, 3.5, 3.5, 8], chips: [140, 2, 18, 7], ramen: [370, 8, 52, 14], peas: [110, 7, 20, 0.6], corn: [120, 4, 27, 1.5],
  stirfryveg: [35, 2, 7, 0], berries: [70, 1, 17, 0.5], edamame: [190, 17, 14, 8], shrimp: [385, 91, 0, 2.5], whitefish: [375, 82, 0, 3],
  meatballs: [85, 4.5, 3, 6],
};

// Deep frying oil and pickling liquid mostly stay behind in the pan or jar.
const KEPT = { oil: 1, vinegar: 0.1, ricevinegar: 1 };

/** Per serving [calories, protein, carbs, fat] for a recipe whose amounts make 4 servings. */
export function perServing(recipe) {
  const out = [0, 0, 0, 0];
  const crumbed = !!recipe.uses.panko;
  for (const [id, n] of Object.entries(recipe.uses)) {
    const per = NUTRITION[id];
    // Shallow frying cutlets uses a lot of oil, but only about a third ends up eaten.
    const eaten = id === 'oil' && crumbed ? 0.35 : (KEPT[id] ?? 1);
    for (let i = 0; i < 4; i++) out[i] += per[i] * n * eaten / 4;
  }
  return out.map(x => Math.round(x));
}

// How a day's food is usually split across meals.
export const SHARE = { b: 0.25, l: 0.35, d: 0.4 };

/** Daily targets for one adult from a few answers (Mifflin St Jeor), or null if anything is missing. */
export function dailyTargets({ age, sex, feet, inches, pounds, activity, aim }) {
  if (!(age >= 14 && age <= 100 && pounds >= 70 && pounds <= 600 && feet >= 4 && feet <= 7 && inches >= 0 && inches < 12) || !sex) return null;
  const kg = pounds * 0.4536, cm = (feet * 12 + Number(inches)) * 2.54;
  const resting = 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161);
  const burn = resting * ({ low: 1.3, some: 1.5, high: 1.75 }[activity] || 1.4);
  const floor = sex === 'm' ? 1500 : 1200;
  const kcal = Math.max(floor, burn + ({ lose: -500, keep: 0, gain: 300 }[aim] ?? 0));
  const protein = kg * ({ lose: 1.6, keep: 1.2, gain: 1.6 }[aim] ?? 1.2);
  return { kcal: Math.round(kcal / 50) * 50, protein: Math.round(protein / 5) * 5 };
}
