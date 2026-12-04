const string=(x,n,max=100)=>{if(typeof x!=='string'||!x.trim()||x.length>max)throw Error(`Invalid ${n}`);return x};
function timestamp(value){
 if(typeof value!=='string')throw Error('Timestamp must use ISO 8601 with an explicit timezone');
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.exec(value);
 if(!m)throw Error('Timestamp must use ISO 8601 with an explicit timezone');
 const [y,month,day,hour,minute,second]=m.slice(1,7).map(Number),leap=y%4===0&&(y%100!==0||y%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 if(month<1||month>12||day<1||day>days[month-1]||hour>23||minute>59||second>59)throw Error('Invalid calendar timestamp');
 if(m[7]!=='Z'&&(Number(m[7].slice(1,3))>23||Number(m[7].slice(4,6))>59))throw Error('Invalid timezone offset');
 const parsed=Date.parse(value);if(!Number.isFinite(parsed))throw Error('Invalid timestamp');return parsed;
}
const compare={lte:(a,b)=>a<=b,gte:(a,b)=>a>=b,eq:(a,b)=>a===b};
export function evaluate(bundle){
 if(!bundle||bundle.schema!=='release-acceptance-v1'||!bundle.release||!Array.isArray(bundle.criteria)||!Array.isArray(bundle.results))throw Error('Expected release-acceptance-v1 with release, criteria and results');
 const {release,criteria,results}=bundle;string(release.id,'release id');string(release.name,'release name');string(release.version,'release version');
 const now=timestamp(bundle.asOf);
 if(!criteria.length||criteria.length>100)throw Error('Supply 1–100 criteria');
 const ids=new Set();
 for(const c of criteria){
  string(c.id,'criterion id');string(c.title,'criterion title',200);
  if(ids.has(c.id))throw Error('Duplicate criterion ID');ids.add(c.id);
  if(typeof c.required!=='boolean'||!['boolean','number'].includes(c.kind))throw Error('Invalid criterion kind or required flag');
  if(!Number.isFinite(c.maxAgeHours)||c.maxAgeHours<0||c.maxAgeHours>87600)throw Error('Invalid result age limit');
  if(c.kind==='number'&&(!Object.hasOwn(compare,c.operator)||!Number.isFinite(c.target)))throw Error('Invalid numeric criterion');
  if(c.kind==='boolean'&&typeof c.target!=='boolean')throw Error('Boolean criterion needs a boolean target');
  if(c.unit!==undefined&&typeof c.unit!=='string')throw Error('Invalid criterion unit');
 }
 if(!criteria.some(c=>c.required))throw Error('At least one criterion must be required');
 if(results.length>1000)throw Error('Too many results');
 const resultIds=new Set();
 for(const r of results){
  string(r.id,'result id');string(r.criterionId,'result criterion');string(r.releaseId,'result release');string(r.version,'result version');timestamp(r.observedAt);
  if(resultIds.has(r.id))throw Error('Duplicate result ID');resultIds.add(r.id);
  if(typeof r.value!=='boolean'&&!Number.isFinite(r.value))throw Error('Result value must be boolean or finite number');
  const c=criteria.find(c=>c.id===r.criterionId);
  if(c&&typeof r.value!==(c.kind==='boolean'?'boolean':'number'))throw Error('Result type does not match criterion');
 }
 const selected=new Set();
 const checks=criteria.map(c=>{
  const base={id:c.id,title:c.title,required:c.required,expectation:c.kind==='boolean'?String(c.target):`${({lte:'at most',gte:'at least',eq:'exactly'})[c.operator]} ${c.target}${c.unit?' '+c.unit:''}`};
  const matching=results.filter(r=>r.criterionId===c.id&&r.releaseId===release.id&&r.version===release.version);
  const available=matching.filter(r=>timestamp(r.observedAt)<=now).sort((a,b)=>timestamp(b.observedAt)-timestamp(a.observedAt)||a.id.localeCompare(b.id));
  const unknown=reason=>({...base,state:'unknown',reason,selectedResults:[],value:null});
  if(!available.length)return unknown(matching.length?'Only future results exist at the evaluation time':'No result for this release and version');
  const latest=available[0],ties=available.filter(r=>timestamp(r.observedAt)===timestamp(latest.observedAt));
  if(ties.some(r=>r.value!==latest.value))return unknown('Conflicting results at the latest observation time');
  if((now-timestamp(latest.observedAt))/3600000>c.maxAgeHours)return unknown('Latest result is older than the criterion age limit');
  ties.forEach(r=>selected.add(r.id));
  const passed=c.kind==='boolean'?latest.value===c.target:compare[c.operator](latest.value,c.target);
  return {...base,state:passed?'pass':'fail',reason:passed?'Latest applicable result meets the criterion':'Latest applicable result does not meet the criterion',value:latest.value,selectedResults:ties.map(r=>r.id)};
 });
 const required=checks.filter(c=>c.required),state=required.some(c=>c.state==='fail')?'blocked':required.some(c=>c.state==='unknown')?'incomplete':'ready';
 return {state,release,asOf:bundle.asOf,checks,summary:{required:required.length,passed:required.filter(c=>c.state==='pass').length,failed:required.filter(c=>c.state==='fail').length,unknown:required.filter(c=>c.state==='unknown').length},unusedResults:results.filter(r=>!selected.has(r.id)).map(r=>r.id),notice:'Readiness evaluates supplied results against declared criteria. It does not run tests or deploy a release. Optional criteria are advisory.'};
}
export function diff(previous,current){
 const a=evaluate(previous),b=evaluate(current);
 return {releaseChanged:previous.release.id!==current.release.id||previous.release.version!==current.release.version,decisionBefore:a.state,decisionAfter:b.state,checks:[...new Set([...a.checks,...b.checks].map(c=>c.id))].map(id=>({id,before:a.checks.find(c=>c.id===id)?.state??'absent',after:b.checks.find(c=>c.id===id)?.state??'absent',criterionChanged:JSON.stringify(previous.criteria.find(c=>c.id===id))!==JSON.stringify(current.criteria.find(c=>c.id===id))}))};
}
export function fixture(mode='baseline'){
 if(!['baseline','blocked','missing','stale','previous-release'].includes(mode))throw Error('Unknown release scenario');
 const release={id:'dispatch-app',name:'Dispatch application',version:'2.4.0'};
 const criteria=[
  {id:'smoke',title:'Core workflows complete',required:true,kind:'boolean',target:true,maxAgeHours:24},
  {id:'latency',title:'95th percentile response time',required:true,kind:'number',operator:'lte',target:250,unit:'ms',maxAgeHours:24},
  {id:'completion',title:'Replay completion rate',required:true,kind:'number',operator:'gte',target:99,unit:'%',maxAgeHours:24},
  {id:'notes',title:'Release notes reviewed',required:true,kind:'boolean',target:true,maxAgeHours:168},
  {id:'walkthrough',title:'Optional walkthrough recorded',required:false,kind:'boolean',target:true,maxAgeHours:168}
 ];
 const values=[true,190,99.8,true];
 const results=criteria.slice(0,4).map((c,i)=>({id:`R-${i+1}`,criterionId:c.id,releaseId:release.id,version:release.version,value:values[i],observedAt:'2026-12-04T10:00:00Z'}));
 if(mode==='blocked')results[1].value=310;
 if(mode==='missing')results.splice(0,1);
 if(mode==='stale')results[1].observedAt='2026-12-01T10:00:00Z';
 if(mode==='previous-release')results.forEach(r=>r.version='2.3.0');
 return {schema:'release-acceptance-v1',release,asOf:'2026-12-04T12:00:00Z',criteria,results};
}
