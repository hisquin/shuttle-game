export function shuffle(n = 25, rand = Math.random) {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const valid = (t) => Number.isFinite(t) && t > 0;
export function parse(raw) {
  try {
    const s = JSON.parse(raw);
    if (Number.isInteger(s?.count) && s.count > 0 && valid(s.sum) && valid(s.best) && Array.isArray(s.recent))
      return { count: s.count, sum: s.sum, best: s.best, recent: s.recent.filter(valid).slice(0, 10) };
  } catch { /* corrupt data: start fresh */ }
  return { count: 0, sum: 0, best: null, recent: [] };
}
export const record = (s, t) => ({ count: s.count + 1, sum: s.sum + t, best: s.best === null ? t : Math.min(s.best, t), recent: [t, ...s.recent].slice(0, 10) });
export const fmt = (ms) => (valid(ms) ? (ms / 1000).toFixed(3) + 's' : 'None yet');
