'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const journal = require('../src/journal');
const [fresh, existing] = require('../examples/moonpost');

test('backups round-trip and retain non-English field notes', () => {
  const items = [{...fresh, notes: 'Öffnen\nもう一度 🌲'}, existing];
  assert.deepEqual(journal.parse(journal.serialize(items)), items);
});

test('same-day observations with different details coexist', () => {
  const other = {...fresh, notes: 'Tried once more.'};
  const merged = journal.merge([fresh], [other, fresh, other]);
  assert.deepEqual(merged, [other, fresh]);
});

test('a different key order does not create duplicates', () => {
  const reordered = Object.fromEntries(Object.entries(fresh).reverse());
  assert.deepEqual(journal.merge([fresh], [reordered]), [fresh]);
});

test('a partial import cannot change the current journal', () => {
  const current = [fresh];
  const corrupt = {...fresh, results: {...fresh.results, resume: 'probably'}};
  assert.throws(() => journal.merge(current, [existing, corrupt]), /Invalid choice/);
  assert.deepEqual(current, [fresh]);
});

test('size limits apply to import and merge', () => {
  assert.throws(() => journal.parse(' '.repeat(journal.maxImport + 1)), /8 MiB/);
  const items = Array.from({length: journal.limit}, (_, i) => ({...existing, title: 'Test ' + i}));
  assert.throws(() => journal.merge(items, [fresh]), /250/);
  assert.throws(() => journal.serialize([...items, fresh]), /full/);
});

test('rejects broken, unversioned and incompatible backups', () => {
  for (const bad of ['{', 'null', '[]', '{}', '{"format":"lanternlog/2","records":[]}']) {
    assert.throws(() => journal.parse(bad));
  }
  const doc = JSON.parse(journal.serialize([fresh, existing]));
  doc.records[1].device = 42;
  assert.throws(() => journal.parse(JSON.stringify(doc)), /Record 2/);
});

test('only dates that exist in the calendar are valid', () => {
  for (const date of ['2025-02-29', '2026-04-31', '2026-21-02', '0000-01-01', '01/02/03']) {
    assert.throws(() => journal.record({...fresh, date}), /date/);
  }
  assert.equal(journal.record({...fresh, date: '2024-02-29'}).date, '2024-02-29');
});

test('rejects empty names, overlong strings, extra keys and invalid enums', () => {
  for (const change of [
    {title: '   '}, {title: 'Line\nbreak'}, {notes: 'x'.repeat(2001)}, {network: '__proto__'},
    {setup: 'constructor'}, {apk: 'data'}, {results: []}, {device: null}, {version: 'x\u0000y'},
  ]) assert.throws(() => journal.record({...fresh, ...change}));
});

test('report keeps multiline notes and markup inside literal blocks', () => {
  const notes = 'hello\n# heading\n<img src="x">\n~~~';
  const output = journal.markdown([{...fresh, notes}]);
  assert.match(output, /    hello\n    # heading\n    <img src="x">\n    ~~~/);
});

test('comparison distinguishes changed behavior from changed coverage', () => {
  const rows = journal.compare(fresh, existing);
  assert.deepEqual(rows.map(row => row.kind), ['same', 'same', 'changed', 'coverage']);
  const report = journal.markdown([fresh, existing], true);
  assert.match(report, /Fictional example/);
  assert.match(report, /Start playing \| Blocked \| Works \| Outcome/);
  assert.match(report, /Resume after closing \| Untested \| Works \| Coverage only/);
});

test('a step marked not applicable never counts as a failure', () => {
  const menu = {...existing, results: {...existing.results, menu: 'na'}};
  assert.equal(journal.compare(menu, fresh)[1].kind, 'coverage');
});

test('titles are matched without case, unrelated games are refused', () => {
  assert.doesNotThrow(() => journal.compare(fresh, {...existing, title: 'MOONPOST'}));
  assert.throws(() => journal.compare(fresh, {...existing, title: 'Other'}), /same game/);
});

test('the file identity matches the platform digest and contains no filename or content', async () => {
  const bytes = 'fictional test build';
  const file = new File([bytes], 'my-personal-filename.test');
  const expected = createHash('sha256').update(bytes).digest('hex');
  const identity = await journal.fingerprint(file);
  assert.deepEqual(identity, {sha256: expected, bytes: file.size});
  const exported = journal.serialize([{...fresh, ...identity}]);
  assert.doesNotMatch(exported, /my-personal-filename|fictional test build/);
  assert.equal(journal.parse(exported)[0].sha256, expected);
});

test('fingerprints need both a valid digest and a positive integer size', () => {
  for (const change of [
    {sha256: 'abc', bytes: 42}, {bytes: 10}, {sha256: 'f'.repeat(64), bytes: -5},
    {sha256: 'f'.repeat(64), bytes: 0.1}, {sha256: 'f'.repeat(64)},
  ]) assert.throws(() => journal.record({...fresh, ...change}), /fingerprint/);
});

test('rejects an empty or oversized file before reading any bytes', async () => {
  for (const size of [0, journal.maxFile + 1]) {
    await assert.rejects(journal.fingerprint({size}), /128 MiB/);
  }
});
