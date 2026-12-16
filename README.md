# Plan My Groceries

**[Open the app](https://stanczykwyatt.github.io/plan-my-groceries/)**

Answer five quick questions. Get a grocery list with estimated prices, and recipes that use what you buy.

1. Where are you shopping?
2. Who's eating, and when?
3. What sounds good, and what's off the table?
4. How much do you want to cook, and with what?
5. What do you want to spend?

## What it does

- Plans breakfasts, lunches and dinners for up to 12 people and 7 days
- Shows what your week really costs before you pick a budget, then works within it and tells you plainly when it can't
- Buys whole packages and picks meals that share them, so less food is wasted
- Finds what grocery ads near your ZIP code have on sale, and plans meals around it
- Handles in store, pickup or same day delivery, with memberships like Walmart+, Target Circle 360 and Sam's Club Plus
- Has a simplicity slider and a time slider that change the recipes themselves
- Remembers the spices and sauces you have left
- Turns dinner into the next day's lunch if you like, so lunch can be soup, curry or meat with no extra cooking
- Sets optional daily goals, like more protein, lighter meals or exact numbers from a quick calculator, and shows calories and protein for every meal
- Logs a meal to Apple Health through a short Shortcut you set up once, and from there to apps like MyFitnessPal or Cronometer
- Saves the week to any calendar, with cooking times, steps and a grocery run, or to a nutrition spreadsheet
- Has a craving box: type soup, chicken soup or something creamy, from your picked cuisines or all of them
- Learns from the meals you like and the ones you don't
- Walks you through cooking one step at a time, with timers
- Shares a whole plan in a link, with no server involved
- Lets you swap any meal and shows how the price changes
- Remembers prices you correct, and learns each store's price level from your receipt total
- Reminds you what to freeze when raw meat won't be cooked in time
- Keeps working when the store has no signal

There is no server, account, tracker or running cost. Everything stays in your browser.

## How recipes work

About 60 recipes are written by hand. The rest are built by rules in `js/generator.js`: a dish, a protein, one or two vegetables, a sauce and a topping that suit each other. Amounts, steps, times and safe temperatures follow from those parts. Cuisines span American, Italian, French, Spanish, Greek, Japanese, Korean, Chinese, Mexican, Thai, Indian and Middle Eastern. That gives over 3,000 distinct dinners and hundreds of thousands of exact recipes, with nothing stored but a short id.

A dish, protein and sauce that has been eaten stays away for two years. The tests simulate two years of dinners to prove it, for the default settings and for vegetarians. Strict diets and very short cooking times have fewer choices, so some dishes return sooner, oldest first.

## Prices are estimates

Some basics use US Bureau of Labor Statistics average prices for November 2026. The rest, and how each store compares, are rough guesses. There is no live store data.

Sale prices are regional averages from USDA's weekly survey of grocery ads, which is public domain. `scripts/update_deals.py` reads the reports and a GitHub Action runs it every Friday and Saturday. If a report looks wrong, the script stops and keeps the old file. Expired sales are hidden.

## Run it

Needs Python 3 to serve the files and Node 22 or later for the tests. There is nothing to install.

```bash
npm start   # then open http://localhost:4173
npm test
```

## Good to know

Allergy filters use typical ingredients and are not a guarantee. Always read the label.

This project is independent. It is not affiliated with, sponsored by or endorsed by any store. Store names are trademarks of their owners.

Code is under the [MIT License](LICENSE). Photos are CC0, public domain, CC BY or CC BY-SA, credited in [photos/CREDITS.md](photos/CREDITS.md).
