import {createHash} from 'node:crypto';
export const hash = text => createHash('sha256').update(text).digest('hex');
const string=(x,n,max=100)=>{if(typeof x!=='string'||!x.length||x.length>max)throw Error(`Invalid ${n}`);return x};
function timestamp(value){
 if(typeof value!=='string')throw Error('Timestamp must use ISO 8601 with an explicit timezone');
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.exec(value);
 if(!m)throw Error('Timestamp must use ISO 8601 with an explicit timezone');
 const [y,month,day,hour,minute,second]=m.slice(1,7).map(Number),leap=y%4===0&&(y%100!==0||y%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 if(month<1||month>12||day<1||day>days[month-1]||hour>23||minute>59||second>59)throw Error('Invalid calendar timestamp');
 if(m[7]!=='Z'&&(Number(m[7].slice(1,3))>23||Number(m[7].slice(4,6))>59))throw Error('Invalid timezone offset');
 const parsed=Date.parse(value);if(!Number.isFinite(parsed))throw Error('Invalid timestamp');return parsed;
}
export function evaluate(b){
 if(!b||typeof b!=='object'||!b.artifact||!b.spec||!Array.isArray(b.evidence))throw Error('Expected artifact, spec and evidence');
 const {artifact:a,spec:s,evidence:ev}=b;string(a.name,'artifact name');string(a.revision,'revision');string(a.content,'content',500000);
 string(s.revision,'spec revision');if(!Array.isArray(s.requiredChecks)||!s.requiredChecks.length||s.requiredChecks.length>100||new Set(s.requiredChecks).size!==s.requiredChecks.length)throw Error('Required checks must be unique (1–100)');
 s.requiredChecks.forEach(x=>string(x,'check'));
 if(!Number.isFinite(s.maxAgeHours)||s.maxAgeHours<0||s.maxAgeHours>87600)throw Error('Invalid evidence age limit');
 const now=timestamp(b.asOf);if(ev.length>1000)throw Error('Too many evidence records');
 const ids=new Set;for(const e of ev){string(e.id,'evidence id');if(ids.has(e.id))throw Error('Duplicate evidence ID');ids.add(e.id);string(e.check,'check');string(e.revision,'evidence revision');if(!['pass','fail'].includes(e.status)||!/^[a-f0-9]{64}$/i.test(e.artifactHash)||!Number.isFinite(timestamp(e.observedAt)))throw Error('Invalid evidence fields');}
 const digest=hash(a.content),checks=s.requiredChecks.map(check=>{
 const candidates=ev.filter(e=>e.check===check);let state='pass',reasons=[];
 if(!candidates.length)return{check,state:'unknown',reasons:['No evidence supplied'],evidence:[]};
 for(const e of candidates){if(e.artifactHash.toLowerCase()!==digest){state='fail';reasons.push(`${e.id}: artifact digest mismatch`)}if(e.revision!==a.revision){state='fail';reasons.push(`${e.id}: revision mismatch`)}if(e.status==='fail'){state='fail';reasons.push(`${e.id}: reported failure`)}const age=(now-timestamp(e.observedAt))/3600000;if(age<0||age>s.maxAgeHours){if(state!=='fail')state='unknown';reasons.push(`${e.id}: ${age<0?'future timestamp':'stale evidence'}`)}}
 return{check,state,reasons:reasons.length?reasons:['Digest, revision, age and reported status match'],evidence:candidates.map(e=>e.id)};
 });
 const revisionMatch=s.revision===a.revision;let state=!revisionMatch||checks.some(x=>x.state==='fail')?'fail':checks.some(x=>x.state==='unknown')?'unknown':'pass';
 return{state,digest,revisionMatch,asOf:b.asOf,checks,ignoredEvidence:ev.filter(e=>!s.requiredChecks.includes(e.check)).map(e=>e.id),notice:'Evidence is supplied, not independently executed or authenticated. Passing means this acceptance contract is satisfied.'};
}
export function diff(old,current){const a=evaluate(old),b=evaluate(current);return{artifactChanged:a.digest!==b.digest,revisionChanged:old.artifact.revision!==current.artifact.revision,checks:[...new Set([...a.checks,...b.checks].map(x=>x.check))].map(check=>({check,before:a.checks.find(x=>x.check===check)?.state??'absent',after:b.checks.find(x=>x.check===check)?.state??'absent'}))}}
export function fixture(mode='baseline'){
 const artifact={name:'dispatch-rules.json',revision:'r17',content:JSON.stringify({dispatch:'priority-first',retryLimit:3,region:'lab-north'},null,2)};
 const b={asOf:'2026-12-03T12:00:00Z',artifact,spec:{revision:'r17',requiredChecks:['schema','routing-invariants','retry-limit','replay-consistency'],maxAgeHours:24},evidence:['schema','routing-invariants','retry-limit','replay-consistency'].map((check,i)=>({id:`E-${i+1}`,check,status:'pass',artifactHash:hash(artifact.content),revision:'r17',observedAt:'2026-12-03T10:00:00Z'}))};
 if(mode==='stale')b.evidence[1].observedAt='2026-11-01T10:00:00Z';if(mode==='tampered')b.artifact.content=b.artifact.content.replace('priority-first','random');if(mode==='missing')b.evidence.pop();return b;
}
