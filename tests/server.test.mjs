import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from '../server.mjs';
import {fixture} from '../engine.mjs';
async function withServer(fn){const server=createServer().listen(0,'127.0.0.1');await once(server,'listening');try{await fn('http://127.0.0.1:'+server.address().port)}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}}
test('HTTP release scenarios produce expected decisions and comparison',()=>withServer(async base=>{
 for(const [mode,state] of [['baseline','ready'],['blocked','blocked'],['missing','incomplete'],['stale','incomplete'],['previous-release','incomplete']]){
  const example=await fetch(base+'/api/example?mode='+mode);assert.equal(example.status,200);const current=await example.json();
  const response=await fetch(base+'/api/evaluate',{method:'POST',body:JSON.stringify({current,previous:fixture()})});assert.equal(response.status,200);const result=await response.json();assert.equal(result.result.state,state);assert.equal(result.diff.decisionBefore,'ready');
 }
}));
test('HTTP invalid plans and scenario names cannot return readiness',()=>withServer(async base=>{
 for(const body of ['{','{}',JSON.stringify({current:{schema:'old'}})]){const response=await fetch(base+'/api/evaluate',{method:'POST',body});assert.equal(response.status,400);assert.ok((await response.json()).error)}
 assert.equal((await fetch(base+'/api/example?mode=unknown')).status,400);
 assert.equal((await fetch(base+'/missing')).status,404);
 const page=await fetch(base+'/');assert.equal(page.status,200);assert.match(await page.text(),/Release acceptance criteria/);
}));
