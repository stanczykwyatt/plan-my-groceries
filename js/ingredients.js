// Each row: name, aisle, unit recipes use, units per package, package label, price in dollars,
// tags (diet and allergens), days a raw or opened item keeps in the fridge (0 = shelf or freezer).
//
// Rows marked "bls" are anchored to US Bureau of Labor Statistics average prices for November 2026
// (public domain, https://data.bls.gov). All other prices are our own rough estimates.
// Tags lean cautious: if common versions of a product contain an allergen, it is tagged.

const P = 'Produce', M = 'Meat and fish', D = 'Dairy and eggs', B = 'Bread', S = 'Pantry', F = 'Frozen', H = 'Deli and chilled';
export const AISLES = [P, M, H, D, B, S, F];

const rows = {
  // produce
  onion: ['Yellow onion', P, 'ea', 1, 'each', 0.85, '', 30],
  garlic: ['Garlic', P, 'clove', 10, 'head', 0.75, '', 30],
  ginger: ['Fresh ginger', P, 'tbsp', 5, 'small piece', 0.9, '', 21],
  pepper: ['Bell pepper', P, 'ea', 1, 'each', 1.25, '', 8],
  broccoli: ['Broccoli', P, 'ea', 1, 'crown', 1.6, '', 6],
  carrot: ['Carrots', P, 'ea', 6, '1 lb bag', 1.2, '', 25],
  potato: ['Potatoes', P, 'lb', 5, '5 lb bag', 4.79, '', 25], // bls
  sweetpotato: ['Sweet potato', P, 'ea', 1, 'each', 1.1, '', 20],
  tomato: ['Tomato', P, 'ea', 1, 'each', 0.95, '', 6], // bls
  spinach: ['Baby spinach', P, 'cup', 6, '6 oz bag', 2.6, '', 5],
  romaine: ['Romaine lettuce', P, 'ea', 1, 'head', 2.4, '', 7],
  cabbage: ['Green cabbage', P, 'ea', 1, 'small head', 2.6, '', 25],
  cucumber: ['Cucumber', P, 'ea', 1, 'each', 0.9, '', 7],
  zucchini: ['Zucchini', P, 'ea', 1, 'each', 0.95, '', 6],
  mushroom: ['Mushrooms', P, 'oz', 8, '8 oz pack', 2.4, 'mushroom', 6],
  greenonion: ['Green onions', P, 'ea', 6, 'bunch', 1.1, '', 8],
  cilantro: ['Cilantro', P, 'cup', 1, 'bunch', 0.95, '', 6],
  lime: ['Lime', P, 'ea', 1, 'each', 0.45, '', 20],
  lemon: ['Lemon', P, 'ea', 1, 'each', 0.7, '', 20],
  avocado: ['Avocado', P, 'ea', 1, 'each', 1.1, '', 4],
  banana: ['Banana', P, 'ea', 1, 'each', 0.25, '', 5], // bls
  greenbean: ['Green beans', P, 'oz', 12, '12 oz bag', 2.6, '', 6],
  asparagus: ['Asparagus', P, 'oz', 16, '1 lb bunch', 3.6, '', 4],
  cauliflower: ['Cauliflower', P, 'ea', 1, 'head', 3.3, '', 7],
  eggplant: ['Eggplant', P, 'ea', 1, 'each', 1.9, '', 6],
  kale: ['Kale', P, 'cup', 8, 'bunch', 1.9, '', 6],
  bokchoy: ['Baby bok choy', P, 'oz', 12, '12 oz bag', 2.9, '', 5],
  brussels: ['Brussels sprouts', P, 'oz', 16, '1 lb bag', 3.3, '', 8],
  snappea: ['Snap peas', P, 'oz', 8, '8 oz bag', 3.0, '', 6],
  redonion: ['Red onion', P, 'ea', 1, 'each', 1.1, '', 30],
  jalapeno: ['Jalapeño', P, 'ea', 1, 'each', 0.2, 'spicy', 10],
  basil: ['Fresh basil', P, 'cup', 1, 'small pack', 2.3, '', 5],
  parsley: ['Fresh parsley', P, 'cup', 1.5, 'bunch', 1.2, '', 8],
  apple: ['Apple', P, 'ea', 1, 'each', 0.9, '', 25],

  // meat and fish
  chickenbreast: ['Chicken breast', M, 'lb', 1, 'per lb', 4.02, 'chicken', 2], // bls
  chickenthigh: ['Boneless chicken thighs', M, 'lb', 1, 'per lb', 3.9, 'chicken', 2],
  groundbeef: ['Ground beef', M, 'lb', 1, '1 lb pack', 6.76, 'beef', 2], // bls
  groundturkey: ['Ground turkey', M, 'lb', 1, '1 lb pack', 5.3, 'turkey chicken', 2],
  groundpork: ['Ground pork', M, 'lb', 1, '1 lb pack', 4.9, 'pork', 2],
  steak: ['Flank or sirloin steak', M, 'lb', 1, 'per lb', 10.5, 'beef', 3],
  smokedsausage: ['Smoked sausage', M, 'oz', 13, '13 oz pack', 4.6, 'pork beef soy', 10],
  porkchop: ['Pork chops', M, 'lb', 1, 'per lb', 4.23, 'pork', 3], // bls
  bacon: ['Bacon', M, 'slice', 12, '12 oz pack', 4.77, 'pork', 7], // bls
  sausage: ['Italian pork sausage', M, 'lb', 1, '1 lb pack', 5.2, 'pork', 2],
  salmon: ['Salmon fillet', M, 'lb', 1, 'per lb', 11.5, 'fish', 1],

  // deli and chilled
  rotisserie: ['Rotisserie chicken', H, 'cup', 4, 'whole, cooked', 7.0, 'chicken soy dairy gluten', 3],
  tofu: ['Extra firm tofu', H, 'oz', 14, '14 oz block', 2.3, 'soy', 5],
  tempeh: ['Tempeh', H, 'oz', 8, '8 oz pack', 3.2, 'soy gluten', 7],
  plantground: ['Plant based ground', H, 'lb', 1, '1 lb pack', 7.5, 'soy gluten', 4],
  paneer: ['Paneer', H, 'oz', 12, '12 oz block', 6.0, 'dairy', 7],
  halloumi: ['Halloumi', H, 'oz', 8, '8 oz block', 6.5, 'dairy', 20],
  hummus: ['Hummus', H, 'cup', 1.25, '10 oz tub', 3.4, 'sesame beans', 6],
  pesto: ['Basil pesto', H, 'tbsp', 12, '6 oz jar', 3.7, 'dairy nuts', 6],
  gnocchi: ['Potato gnocchi', S, 'oz', 16, '16 oz pack', 2.6, 'gluten egg dairy', 0],
  ham: ['Sliced ham', H, 'oz', 9, '9 oz pack', 4.2, 'pork', 4],

  // dairy and eggs
  egg: ['Eggs', D, 'ea', 12, 'dozen', 2.3, 'egg', 28], // bls
  milk: ['Milk', D, 'cup', 8, 'half gallon', 2.35, 'dairy', 7], // bls
  butter: ['Butter', D, 'tbsp', 32, '1 lb box', 3.73, 'dairy', 60], // bls
  cheddar: ['Shredded cheddar', D, 'cup', 2, '8 oz bag', 2.89, 'dairy', 14], // bls
  mozzarella: ['Shredded mozzarella', D, 'cup', 2, '8 oz bag', 2.8, 'dairy', 10],
  parmesan: ['Grated parmesan', D, 'cup', 1.5, '5 oz tub', 3.6, 'dairy', 45],
  feta: ['Crumbled feta', D, 'cup', 1, '5 oz tub', 3.6, 'dairy', 7],
  yogurt: ['Plain Greek yogurt', D, 'cup', 4, '32 oz tub', 5.0, 'dairy', 10],
  sourcream: ['Sour cream', D, 'cup', 2, '16 oz tub', 2.6, 'dairy', 14],
  cream: ['Heavy cream', D, 'cup', 2, '1 pint', 3.6, 'dairy', 10],
  creamcheese: ['Cream cheese', D, 'oz', 8, '8 oz block', 2.4, 'dairy', 12],

  // bread
  bread: ['Sandwich bread', B, 'slice', 20, '20 oz loaf', 2.35, 'gluten soy sesame dairy', 7], // bls
  tortilla: ['Flour tortillas', B, 'ea', 10, '10 pack', 2.7, 'gluten soy', 12],
  corntortilla: ['Corn tortillas', B, 'ea', 30, '30 pack', 2.5, '', 21],
  bun: ['Burger buns', B, 'ea', 8, '8 pack', 2.5, 'gluten soy sesame dairy egg', 6],
  naan: ['Naan', B, 'ea', 4, '4 pack', 3.8, 'gluten dairy egg sesame', 5],
  pita: ['Pita bread', B, 'ea', 6, '6 pack', 2.8, 'gluten soy sesame', 6],

  // pantry
  oil: ['Cooking oil', S, 'tbsp', 48, '24 oz bottle', 4.2, '', 0],
  salt: ['Salt', S, 'tsp', 120, '26 oz box', 1.2, '', 0],
  blackpepper: ['Black pepper', S, 'tsp', 24, 'shaker', 2.4, '', 0],
  flour: ['Flour', S, 'cup', 18, '5 lb bag', 2.63, 'gluten', 0], // bls
  sugar: ['Sugar', S, 'tbsp', 144, '4 lb bag', 3.73, '', 0], // bls
  honey: ['Honey', S, 'tbsp', 16, '12 oz bottle', 4.2, 'honey', 0],
  soysauce: ['Soy sauce', S, 'tbsp', 20, '10 oz bottle', 2.3, 'soy gluten', 0],
  vinegar: ['White vinegar', S, 'tbsp', 32, '16 oz bottle', 1.5, '', 0],
  mustard: ['Dijon mustard', S, 'tbsp', 16, '8 oz jar', 2.4, '', 0],
  mayo: ['Mayonnaise', S, 'tbsp', 30, '15 oz jar', 3.6, 'egg soy', 0],
  chilipowder: ['Chili powder', S, 'tsp', 24, 'spice jar', 1.5, '', 0],
  cumin: ['Ground cumin', S, 'tsp', 24, 'spice jar', 1.5, '', 0],
  curry: ['Curry powder', S, 'tsp', 24, 'spice jar', 1.7, '', 0],
  italian: ['Italian seasoning', S, 'tsp', 24, 'spice jar', 1.5, '', 0],
  paprika: ['Smoked paprika', S, 'tsp', 24, 'spice jar', 1.8, '', 0],
  cinnamon: ['Cinnamon', S, 'tsp', 24, 'spice jar', 1.5, '', 0],
  flakes: ['Red pepper flakes', S, 'tsp', 24, 'spice jar', 1.5, 'spicy', 0],
  garam: ['Garam masala', S, 'tsp', 24, 'spice jar', 2.4, '', 0],
  coriander: ['Ground coriander', S, 'tsp', 24, 'spice jar', 1.8, '', 0],
  oregano: ['Dried oregano', S, 'tsp', 24, 'spice jar', 1.5, '', 0],
  sesameoil: ['Toasted sesame oil', S, 'tbsp', 10, '5 oz bottle', 3.6, 'sesame', 0],
  sesameseed: ['Sesame seeds', S, 'tbsp', 12, 'small jar', 2.2, 'sesame', 0],
  hoisin: ['Hoisin sauce', S, 'tbsp', 14, '8 oz bottle', 2.9, 'soy gluten sesame', 0],
  gochujang: ['Gochujang (Korean chili paste)', S, 'tbsp', 16, '9 oz tub', 4.4, 'soy gluten spicy', 0],
  miso: ['White miso', S, 'tbsp', 22, '13 oz tub', 4.6, 'soy gluten', 0],
  fishsauce: ['Fish sauce', S, 'tbsp', 14, '7 oz bottle', 3.2, 'fish shellfish', 0],
  redcurry: ['Red curry paste', S, 'tbsp', 8, '4 oz jar', 3.3, 'spicy shellfish fish', 0],
  tahini: ['Tahini', S, 'tbsp', 28, '16 oz jar', 6.0, 'sesame', 0],
  chipotle: ['Chipotle peppers in adobo', S, 'tbsp', 12, '7 oz can', 2.3, 'spicy gluten', 0],
  enchilada: ['Red enchilada sauce', S, 'cup', 1.25, '10 oz can', 1.9, 'gluten', 0],
  ricevinegar: ['Rice vinegar', S, 'tbsp', 24, '12 oz bottle', 2.9, '', 0],
  redwinevinegar: ['Red wine vinegar', S, 'tbsp', 32, '16 oz bottle', 2.6, '', 0],
  ketchup: ['Ketchup', S, 'tbsp', 38, '20 oz bottle', 2.5, '', 0],
  franks: ['Cayenne pepper hot sauce, like Frank\'s', S, 'tbsp', 24, '12 oz bottle', 3.6, 'spicy', 0],
  panko: ['Panko breadcrumbs', S, 'cup', 4, '8 oz box', 2.9, 'gluten soy', 0],
  balsamic: ['Balsamic vinegar', S, 'tbsp', 32, '16 oz bottle', 3.2, '', 0],
  worcestershire: ['Worcestershire sauce', S, 'tbsp', 20, '10 oz bottle', 2.4, 'fish gluten soy', 0],
  maple: ['Maple syrup', S, 'tbsp', 16, '8 oz bottle', 5.5, '', 0],
  cornstarch: ['Cornstarch', S, 'tbsp', 48, '16 oz box', 1.6, '', 0],
  tomatopaste: ['Tomato paste', S, 'tbsp', 10, '6 oz can', 1.0, '', 0],
  olives: ['Pitted olives', S, 'cup', 1.2, '6 oz jar', 2.7, '', 0],
  capers: ['Capers', S, 'tbsp', 8, '3.5 oz jar', 2.6, '', 0],
  sundried: ['Sun dried tomatoes in oil', S, 'cup', 1, '8 oz jar', 4.0, '', 0],
  peanuts: ['Roasted peanuts', S, 'cup', 3, '16 oz jar', 3.0, 'nuts', 0],
  couscous: ['Couscous', S, 'cup', 1.6, '10 oz box', 2.3, 'gluten', 0],
  quinoa: ['Quinoa', S, 'cup', 2, '12 oz bag', 3.6, '', 0],
  orzo: ['Orzo', S, 'oz', 16, '1 lb box', 1.7, 'gluten', 0],
  udon: ['Udon noodles', S, 'oz', 21, '3 pack, 7 oz each', 3.6, 'gluten', 0],
  ricenoodles: ['Rice noodles', S, 'oz', 8, '8 oz box', 2.4, '', 0],
  eggnoodles: ['Egg noodles', S, 'oz', 12, '12 oz bag', 2.2, 'gluten egg', 0],
  rice: ['Long grain white rice', S, 'cup', 4.5, '2 lb bag', 2.23, '', 0], // bls
  spaghetti: ['Spaghetti', S, 'oz', 16, '1 lb box', 1.4, 'gluten', 0], // bls
  penne: ['Penne or other short pasta', S, 'oz', 16, '1 lb box', 1.4, 'gluten', 0], // bls
  oats: ['Rolled oats', S, 'cup', 13, '42 oz tub', 4.4, 'gluten', 0],
  breadcrumbs: ['Breadcrumbs', S, 'cup', 3.5, '15 oz can', 2.4, 'gluten soy dairy egg sesame', 0],
  marinara: ['Marinara sauce', S, 'cup', 3, '24 oz jar', 2.8, '', 0],
  dicedtomato: ['Canned diced tomatoes', S, 'can', 1, '14.5 oz can', 1.15, '', 0],
  blackbeans: ['Canned black beans', S, 'can', 1, '15 oz can', 1.05, 'beans', 0],
  chickpeas: ['Canned chickpeas', S, 'can', 1, '15 oz can', 1.1, 'beans', 0],
  whitebeans: ['Canned white beans', S, 'can', 1, '15 oz can', 1.15, 'beans', 0],
  kidneybeans: ['Canned kidney beans', S, 'can', 1, '15 oz can', 1.05, 'beans', 0],
  lentils: ['Dried brown lentils', S, 'cup', 2.25, '1 lb bag', 1.9, 'beans', 0],
  tuna: ['Canned tuna', S, 'can', 1, '5 oz can', 1.2, 'fish soy', 0],
  coconutmilk: ['Canned coconut milk', S, 'can', 1, '13.5 oz can', 2.2, '', 0],
  broth: ['Vegetable broth', S, 'cup', 4, '32 oz carton', 2.1, '', 0],
  salsa: ['Mild salsa', S, 'cup', 2, '16 oz jar', 2.8, '', 0],
  bbq: ['Barbecue sauce', S, 'cup', 1.5, '18 oz bottle', 2.2, 'gluten soy fish', 0],
  hotsauce: ['Sriracha or hot sauce', S, 'tbsp', 18, '9 oz bottle', 3.0, 'spicy', 0],
  peanutbutter: ['Peanut butter', S, 'tbsp', 28, '16 oz jar', 2.6, 'nuts', 0],
  chips: ['Tortilla chips', S, 'oz', 12, '12 oz bag', 3.0, '', 0],
  ramen: ['Instant ramen noodles', S, 'ea', 1, '3 oz pack', 0.5, 'gluten soy', 0],

  // frozen
  peas: ['Frozen peas', F, 'cup', 2.5, '12 oz bag', 1.5, '', 0],
  corn: ['Frozen corn', F, 'cup', 2.5, '12 oz bag', 1.5, '', 0],
  stirfryveg: ['Frozen stir fry vegetables', F, 'cup', 4, '16 oz bag', 2.4, '', 0],
  berries: ['Frozen berries', F, 'cup', 3, '16 oz bag', 4.2, '', 0],
  edamame: ['Frozen shelled edamame', F, 'cup', 2.5, '12 oz bag', 2.6, 'soy beans', 0],
  shrimp: ['Frozen peeled shrimp', F, 'lb', 1, '1 lb bag', 8.5, 'shellfish', 0],
  whitefish: ['Frozen white fish fillets', F, 'lb', 1, '1 lb bag', 6.8, 'fish', 0],
  meatballs: ['Frozen meatballs', F, 'ea', 26, '26 oz bag', 7.0, 'beef pork gluten dairy egg soy', 0],
};

export const INGREDIENTS = Object.fromEntries(Object.entries(rows).map(([id, r]) => [id, {
  id, name: r[0], aisle: r[1], unit: r[2], pack: r[3], label: r[4], price: r[5],
  tags: r[6] ? r[6].split(' ') : [], keeps: r[7],
}]));

// What people usually already own, grouped the way they think about it.
export const BASICS = [
  { id: 'oil', label: 'Cooking oil', items: ['oil'] },
  { id: 'salt', label: 'Salt and pepper', items: ['salt', 'blackpepper'] },
  { id: 'spices', label: 'Common spices', items: ['chilipowder', 'cumin', 'curry', 'italian', 'paprika', 'cinnamon', 'flakes', 'oregano'] },
  { id: 'butter', label: 'Butter', items: ['butter'] },
  { id: 'rice', label: 'Rice', items: ['rice'] },
  { id: 'pasta', label: 'Pasta', items: ['spaghetti', 'penne'] },
  { id: 'baking', label: 'Flour and sugar', items: ['flour', 'sugar'] },
  { id: 'sauces', label: 'Soy sauce and vinegar', items: ['soysauce', 'vinegar'] },
  { id: 'spreads', label: 'Mustard and mayo', items: ['mustard', 'mayo'] },
  { id: 'honey', label: 'Honey', items: ['honey'] },
  { id: 'garlic', label: 'Garlic and onions', items: ['garlic', 'onion'] },
  { id: 'eggs', label: 'Eggs', items: ['egg'] },
];
