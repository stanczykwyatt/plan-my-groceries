// Everything the app remembers lives in this one record, on this device.
const KEY = 'plan-my-groceries.v1';
const empty = () => ({ answers: null, plan: null, recent: [], prefs: { prices: {}, levels: {} } });

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s && typeof s === 'object' ? { ...empty(), ...s } : empty();
  } catch { return empty(); }
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
export function forget() { try { localStorage.removeItem(KEY); } catch { /* storage is blocked, so nothing was saved */ } }
