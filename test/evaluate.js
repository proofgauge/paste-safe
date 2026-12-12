'use strict';
// Measures detection on the synthetic corpus.
// A hidden item counts as caught only if every one of its characters is inside a detected span.
// A detected span is a false positive if it touches no hidden item.
const E = require('../src/engine.js');
const { generate } = require('./corpus.js');

function evaluate(set, count, seed, options) {
  const docs = generate(set, count, seed);
  const byType = {};
  let detected = 0, fp = 0, fpMaybe = 0, maybeDetected = 0, lines = 0, caught = 0, total = 0;
  const fpExamples = [], missExamples = [];
  for (const d of docs) {
    lines += d.text.split('\n').length - 1;
    const spans = E.detect(d.text, options);
    const cover = new Uint8Array(d.text.length);
    for (const s of spans) for (let i = s.start; i < s.end; i++) cover[i] = 1;
    for (const t of d.truth) {
      const b = byType[t.type] = byType[t.type] || { total: 0, caught: 0 };
      b.total++; total++;
      let ok = true;
      for (let i = t.start; i < t.end; i++) if (!cover[i]) { ok = false; break; }
      if (ok) { b.caught++; caught++; } else if (missExamples.length < 15) missExamples.push({ type: t.type, value: d.text.slice(t.start, t.end) });
    }
    for (const s of spans) {
      detected++;
      if (s.maybe) maybeDetected++;
      const hit = d.truth.some((t) => t.start < s.end && s.start < t.end);
      if (!hit) { fp++; if (s.maybe) fpMaybe++; if (fpExamples.length < 15) fpExamples.push({ rule: s.rule, value: s.value }); }
    }
  }
  return {
    set, docs: docs.length, seed, lines, items: total, caught, recall: caught / total,
    detected, falsePositives: fp, falsePositivesMaybe: fpMaybe, maybeDetected,
    precision: detected ? (detected - fp) / detected : 1,
    fpPer1000Lines: lines ? (fp / lines) * 1000 : 0,
    byType, fpExamples, missExamples
  };
}
module.exports = { evaluate };
