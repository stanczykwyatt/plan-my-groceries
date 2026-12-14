// Works out realistic budgets in the background so the page stays smooth.
import { makePlan, buildCart } from './planner.js';

onmessage = ({ data: { key, answers, prefs, fee, have, history, today } }) => {
  const own = new Set(have);
  const cost = budget => {
    const a = { ...answers, budget }, plan = makePlan(a, { prefs, seed: 7, have: own, history, today });
    return plan && buildCart(plan.map(s => s.recipe), a, prefs, own).total + fee;
  };
  const usual = cost(null);
  // A one dollar budget can't be met, so the planner hands back the cheapest plan it can find.
  postMessage({ key, usual, least: usual == null ? null : Math.min(usual, cost(1)) });
};
