// FFP non-mutating API tests. Node 18+. No dependencies.
import fs from 'node:fs';
const base=process.env.FFP_API_URL || 'http://127.0.0.1:5000/api';
const results=[];
async function test(name,fn){try{await fn();results.push({name,status:'PASS'});console.log('PASS',name)}catch(e){results.push({name,status:'FAIL',detail:e.message});console.log('FAIL',name,e.message)}}
function check(v,msg){if(!v)throw Error(msg)}
async function req(path,token,method='GET',body){const r=await fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(10000)});let data;try{data=await r.json()}catch{data=null}return {status:r.status,data}}
function expect(r,status){check(r.status===status,`Expected HTTP ${status}, got ${r.status}: ${r.data?.error||''}`);return r.data}
const roles=[['admin','Administrator','AdminDemo123!'],['coordinator','Coordinator','CoordDemo123!'],['dataentry','Data Entry','EntryDemo123!']];
const matrix={volunteers:'ACE',campaigns:'ACE',assignments:'AC',donors:'AE',donations:'ACE',beneficiaries:'AE',distributions:'ACE',staff:'A','reports/campaigns':'A','reports/donations':'A','reports/volunteers':'A','lookups/staff':'AC','lookups/volunteers':'AC','lookups/open-campaigns':'AC','lookups/donors':'AE','lookups/beneficiaries':'AE','lookups/campaigns':'AE','lookups/donations':'AE'};
await test('API health',async()=>check(expect(await req('/health'),200).status==='ok','Unexpected health response'));
await test('Database connectivity',async()=>check(expect(await req('/db-check'),200).database==='connected','Database not connected'));
await test('Anonymous access rejected',async()=>expect(await req('/volunteers'),401));
await test('Invalid login rejected',async()=>expect(await req('/auth/login',null,'POST',{username:'admin',password:'invalid-test-password'}),401));
for(const [i,[username,role,defaultPassword]] of roles.entries()){
 let token;
 await test(`${role}: login`,async()=>{const d=expect(await req('/auth/login',null,'POST',{username,password:process.env['FFP_'+username.toUpperCase()+'_PASSWORD']||defaultPassword}),200);check(d.user?.role===role&&typeof d.token==='string','Wrong role or missing token');token=d.token});
 if(!token){results.push({name:`${role}: remaining checks`,status:'SKIP',detail:'Login failed'});continue}
 await test(`${role}: identity`,async()=>check(expect(await req('/auth/me',token),200).user.role===role,'Wrong role'));
 await test(`${role}: dashboard`,async()=>{const d=expect(await req('/dashboard',token),200);check(d.role===role&&d.stats&&Object.keys(d.stats).length===[10,5,5][i],'Unexpected dashboard fields');if(i!==0)check(!('staff_count' in d.stats)&&!('monetary_received' in d.stats),'Restricted fields exposed')});
 for(const [path,allowed] of Object.entries(matrix)) await test(`${role}: GET /${path}`,async()=>{const status=allowed.includes('ACE'[i])?200:403;const d=expect(await req('/'+path,token),status);if(status===200){if(path==='reports/donations'){check(d.totals&&Array.isArray(d.by_donor)&&Array.isArray(d.by_month),'Invalid donation report shape');check(Math.abs(Number(d.totals.monetary_received)-Number(d.totals.monetary_distributed)-Number(d.totals.monetary_remaining))<0.01,'Report balance mismatch')}else{check(Array.isArray(d),'Expected list');if(path==='staff')check(d.every(x=>!('password_hash' in x)),'Password hash exposed')}}});
 if(i===0){for(const [path,id] of Object.entries({volunteers:'volunteer_id',campaigns:'campaign_id',assignments:'assignment_id',donors:'donor_id',donations:'donation_id',beneficiaries:'beneficiary_id',distributions:'distribution_id',staff:'staff_id'}))await test(`Administrator: ${path} detail`,async()=>{const rows=expect(await req('/'+path,token),200);check(rows.length>0,'No records available for detail test');const d=expect(await req('/'+path+'/'+rows[0][id],token),200);check(d[id]===rows[0][id],'Detail ID mismatch')});
 await test('Donation balance arithmetic',async()=>{const rows=expect(await req('/donations?type=Monetary',token),200);check(rows.length>0,'No monetary donations');for(const row of rows){const d=expect(await req('/donations/'+row.donation_id+'/balance',token),200);check(Math.abs(Number(d.amount)-Number(d.distributed)-Number(d.remaining))<0.01,'Balance mismatch')}});
 }
}
const counts=Object.fromEntries(['PASS','FAIL','SKIP'].map(s=>[s,results.filter(r=>r.status===s).length]));
fs.mkdirSync('evidence/testing',{recursive:true});fs.writeFileSync('evidence/testing/smoke-results.json',JSON.stringify({timestamp:new Date().toISOString(),counts,results},null,2));fs.writeFileSync('evidence/testing/smoke-results.txt',results.map(r=>`${r.status} ${r.name}${r.detail?' — '+r.detail:''}`).join('\n')+'\n'+JSON.stringify(counts)+'\n');console.log(counts);process.exitCode=counts.FAIL||counts.SKIP?1:0;
