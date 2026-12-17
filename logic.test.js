import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { shuffle, parse, record } from './logic.js';
test('shuffle holds 1-25 once and spreads evenly', () => {
  const first = Array(26).fill(0);
  for (let i = 0; i < 25000; i++) { const a = shuffle(); assert.equal(new Set(a).size, 25); first[a[0]]++; }
  assert.ok(first.slice(1).every((c) => c > 800 && c < 1200));
});
test('records and survives corrupt storage', () => {
  let s = record(record(parse('bad{'), 30000), 25000);
  assert.deepEqual([s.best, s.count, s.recent[0]], [25000, 2, 25000]);
  assert.deepEqual(parse(JSON.stringify(s)), s); assert.equal(parse('{"count":-1}').count, 0);
});
test('every cached file exists', () => {
  const files = JSON.parse(readFileSync('sw.js', 'utf8').match(/FILES = (\[.*?\])/)[1].replaceAll("'", '"'));
  assert.ok(files.slice(1).every((f) => existsSync(f)));
});
