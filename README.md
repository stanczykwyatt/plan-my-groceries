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
- Learns from the meals you like and the ones you don't
- Walks you through cooking one step at a time, with timers
- Shares a whole plan in a link, with no server involved
- Lets you swap any meal and shows how the price changes
- Remembers prices you correct, and learns each store's price level from your receipt total
- Reminds you what to freeze when raw meat won't be cooked in time
- Keeps working when the store has no signal

There is no server, account, tracker or running cost. Everything stays in your browser.

## How recipes work

About 50 recipes are written by hand. Thousands more are built by rules in `js/generator.js`, which combine a dish, a protein, two vegetables and a sauce that suit each other. Amounts, steps, cooking times and safe temperatures follow from those parts. Tests check every possible recipe.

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

Code is under the [MIT License](LICENSE). Photos are CC0 or public domain, listed in [photos/CREDITS.md](photos/CREDITS.md). The Archivo typeface is under the [SIL Open Font License](fonts/OFL.txt).
