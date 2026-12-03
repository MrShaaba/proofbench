import test from'node:test';import assert from'node:assert/strict';import{evaluate,fixture,diff}from'../engine.mjs';
test('complete matching contract passes',()=>assert.equal(evaluate(fixture()).state,'pass'));
test('tampering invalidates every matching record',()=>assert.equal(evaluate(fixture('tampered')).checks.filter(x=>x.state==='fail').length,4));
test('stale and absent evidence remain unknown',()=>{for(const mode of ['stale','missing'])assert.equal(evaluate(fixture(mode)).state,'unknown')});
test('revision changes cannot reuse evidence',()=>{const b=fixture();b.artifact.revision='r18';assert.equal(evaluate(b).state,'fail')});
test('failed reports dominate stale reports',()=>{const b=fixture('stale');b.evidence[1].status='fail';assert.equal(evaluate(b).state,'fail')});
test('duplicate evidence rejected and future evidence unknown',()=>{const b=fixture();b.evidence.push({...b.evidence[0]});assert.throws(()=>evaluate(b),/Duplicate/);b.evidence.pop();b.evidence[0].observedAt='2027-01-01T00:00:00Z';assert.equal(evaluate(b).state,'unknown')});
test('diff retains removed checks and content changes',()=>{const a=fixture(),b=fixture('tampered');b.spec.requiredChecks.pop();const d=diff(a,b);assert.equal(d.artifactChanged,true);assert.equal(d.checks.at(-1).after,'absent')});

test('timezone is explicit and calendar dates are real',()=>{for(const field of ['asOf','observedAt']){const b=fixture();if(field==='asOf')b.asOf='2026-12-03T12:00:00';else b.evidence[0].observedAt='2026-12-03T10:00:00';assert.throws(()=>evaluate(b),/timezone/)}const b=fixture();b.asOf='2026-02-30T12:00:00Z';assert.throws(()=>evaluate(b),/calendar/)});
test('timezone offsets resolve consistently and hex digest case is normalized',()=>{const b=fixture();b.asOf='2026-12-03T07:00:00-05:00';b.evidence[0].artifactHash=b.evidence[0].artifactHash.toUpperCase();assert.equal(evaluate(b).state,'pass')});
