const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const core = require('../core.js');
const snapshotContext = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'snapshot.js'), 'utf8'), snapshotContext);
const data = core.validate(JSON.parse(JSON.stringify(snapshotContext.window.SEATING_SNAPSHOT)));
assert.equal(data.tables.length, 20);
assert.equal(data.tables.reduce((s, t) => s + t.parties.reduce((n, p) => n + p.size, 0), 0), 200);
for (const [name, table] of [['Fasan',2],['Ibiyemi',3],['Nathan Adair',2],['Akinpelumi',5],['Gabriel Adeneye',2],['Gbolade',2],['Longe',3]]) {
  assert.equal(core.search(data, name)[0].table, table, name);
}
assert.deepEqual(core.search(data, 'Falayes').map(p => p.table), [1, 6]);
assert.equal(core.search(data, 'Ibiyemi')[0].name, 'Mr Ibiyemi and family');
assert.equal(core.search(data, "Adenekan's")[0].name, 'Mr Adenekan and family');
assert.equal(core.search(data, 'Nathan Adair')[0].name, 'Nathan Adair');
assert.equal(core.search(data, 'Editorial')[0].name, 'Editorial');
assert.equal(core.search(data, 'Oyegoke')[0].table, 2);
assert.deepEqual(data.tables[1].parties.slice(0,3).map(p=>p.name), ['Reverend/ Reverend (Mrs) Oyegoke','Pastor Tayo Fasan','Pastor Gabriel Adeneye & Family']);
assert.equal(core.search(data, 'Gabrel')[0].possible, true);
assert.equal(core.search(data, '').length, 0);
assert.equal(core.search(data, 'zzzzzzzzzz').length, 0);
const bad = JSON.parse(JSON.stringify(data)); bad.tables[0].parties[0].size = 1;
assert.throws(() => core.validate(bad));
const appSource = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
assert.equal(/loadLive|localStorage|setInterval|sourceUrl|fetch\(/.test(appSource), false, 'static mode must not load an old browser cache or request Google data');
console.log('PASS: 20 tables of 10; approved pastor moves; name and alias search; typo matching; split-family ambiguity; invalid totals.');
