'use strict';
// Regression guard for detection quality on the synthetic corpus. The thresholds sit a little below
// the numbers measured for v0.1.0 (see reports/accuracy.md), so a rule change that makes things worse fails.
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine.js');
const { evaluate } = require('./evaluate.js');
const SETTINGS = require('./eval-settings.js');

for (const name of ['dev', 'heldout']) {
  test('synthetic ' + name + ' set: recall and precision stay high', () => {
    const c = SETTINGS[name];
    const r = evaluate(c.set, c.count, c.seed);
    assert.ok(r.recall >= 0.995, name + ' recall ' + r.recall);
    assert.ok(r.precision >= 0.995, name + ' precision ' + r.precision);
  });
}

for (const file of ['negatives', 'negatives-heldout']) {
  test('benign look-alike lines (' + file + ') produce no detections', () => {
    const lines = require('./' + file + '.js');
    const hits = [];
    for (const l of lines) for (const s of E.detect(l)) hits.push(s.rule + ': ' + s.value);
    assert.deepEqual(hits, []);
  });
}
