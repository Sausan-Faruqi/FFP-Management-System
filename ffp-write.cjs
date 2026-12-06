// Run from project root. Starts its own isolated API on port 5002.
const fs=require('fs'), path=require('path'), {spawn}=require('child_process');
const backend=path.resolve(__dirname,'backend');
process.chdir(backend); require(path.join(backend,'node_modules/dotenv')).config();
process.env.DB_NAME='ffp_test_db'; process.env.PORT='5002';
const db=require(path.join(backend,'src/db')); const results=[]; let child;
const base='http://127.0.0.1:5002/api'; let A,C,E;
const check=(x,m)=>{if(!x)throw Error(m)};
async function req(p,t,m='GET',b){const r=await fetch(base+p,{method:m,headers:{...(t?{Authorization:'Bearer '+t}:{}),'Content-Type':'application/json'},...(b?{body:JSON.stringify(b)}:{}),signal:AbortSignal.timeout(10000)});return {status:r.status,data:await r.json()}}
async function call(p,t,m,b,s=200){const r=await req(p,t,m,b);check(r.status===s,`Expected ${s}, got ${r.status}: ${r.data.error||''}`);return r.data}
async function test(name,fn,deps=true){if(!deps){results.push({name,status:'SKIP'});console.log('SKIP',name);return}try{await fn();results.push({name,status:'PASS'});console.log('PASS',name)}catch(e){results.push({name,status:'FAIL',detail:e.message});console.log('FAIL',name,e.message)}}
async function login(username,password){return (await call('/auth/login',null,'POST',{username,password})).token}
async function main(){
 const r=await db.query('SELECT current_database() AS name');check(r.rows[0].name==='ffp_test_db','Wrong database');
 // Refuse to use an existing listener. Own child inherits verified DB settings.
 const net=require('net'); await new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(5002,'127.0.0.1',()=>s.close(resolve))});
 child=spawn(process.execPath,['src/index.js'],{cwd:backend,env:{...process.env},stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Test API startup timeout')),15000);child.stdout.on('data',d=>{if(d.toString().includes('FFP API ready')){clearTimeout(timer);resolve()}});child.stderr.on('data',d=>console.error(d.toString()));child.once('exit',()=>{clearTimeout(timer);reject(Error('Test API exited'))});child.once('error',reject)});
 A=await login('admin',process.env.FFP_ADMIN_PASSWORD||'AdminDemo123!'); C=await login('coordinator',process.env.FFP_COORDINATOR_PASSWORD||'CoordDemo123!'); E=await login('dataentry',process.env.FFP_DATAENTRY_PASSWORD||'EntryDemo123!');check(A&&C&&E,'Missing login token');
 const tag=Date.now().toString(), name='AUTO '+tag; let v,c,a,d,b,don,dist,staff,spare;
 const vol={full_name:name,phone:tag,city:'Karachi'}; const camp={campaign_name:name,staff_id:1,start_date:'2026-12-01',end_date:'2026-12-31',status:'Ongoing',budget:1000}; const donor={donor_name:name,donor_type:'Individual'}; const ben={full_name:name,city:'Karachi'};
 await test('Coordinator cannot create volunteer',()=>call('/volunteers',C,'POST',vol,403));
 await test('Data Entry cannot create campaign',()=>call('/campaigns',E,'POST',camp,403));
 await test('Volunteer create',async()=>{v=(await call('/volunteers',E,'POST',vol,201)).volunteer_id;check(v,'Missing ID')});
 await test('Volunteer update and read',async()=>{await call('/volunteers/'+v,E,'PUT',{...vol,city:'Lahore'});check((await call('/volunteers/'+v,A)).city==='Lahore','Update not persisted')},v);
 await test('Duplicate phone rejected',()=>call('/volunteers',E,'POST',{...vol,full_name:name+' duplicate'},409),v);
 await test('Missing volunteer name rejected',()=>call('/volunteers',E,'POST',{phone:tag+'x'},400));
 await test('Campaign create',async()=>{c=(await call('/campaigns',C,'POST',camp,201)).campaign_id;check(c,'Missing ID')});
 await test('Campaign update',async()=>{await call('/campaigns/'+c,C,'PUT',{...camp,budget:2000});check(Number((await call('/campaigns/'+c,A)).budget)===2000,'Budget mismatch')},c);
 await test('Invalid campaign dates rejected',()=>call('/campaigns',C,'POST',{...camp,end_date:'2026-11-01'},400));
 const assignment=()=>({volunteer_id:v,campaign_id:c,hours_contributed:2,role_in_campaign:'Helper'});
 await test('Assignment create via procedure',async()=>{a=(await call('/assignments',C,'POST',assignment(),201)).assignment_id;check(a,'Missing ID')},v&&c);
 await test('Duplicate assignment rejected',()=>call('/assignments',C,'POST',assignment(),409),a);
 await test('Assignment hours update',async()=>{await call('/assignments/'+a,C,'PUT',{...assignment(),hours_contributed:4});check(Number((await call('/assignments/'+a,A)).hours_contributed)===4,'Hours mismatch')},a);
 await test('Assignment delete',async()=>{await call('/assignments/'+a,C,'DELETE');await call('/assignments/'+a,A,'GET',null,404)},a);
 await test('Volunteer soft deactivation',async()=>{await call('/volunteers/'+v+'/deactivate',E,'PATCH');check((await call('/volunteers/'+v,A)).status==='Inactive','Not inactive')},v);
 await test('Inactive volunteer assignment rejected',()=>call('/assignments',C,'POST',assignment(),400),v&&c);
 await test('Unreferenced campaign delete',async()=>{await call('/campaigns/'+c,C,'DELETE');await call('/campaigns/'+c,A,'GET',null,404)},c);
 await test('Donor create',async()=>{d=(await call('/donors',E,'POST',donor,201)).donor_id;check(d,'Missing ID')});
 await test('Donor update',async()=>{await call('/donors/'+d,E,'PUT',{...donor,city:'Karachi'});check((await call('/donors/'+d,A)).city==='Karachi','City mismatch')},d);
 await test('Beneficiary create',async()=>{b=(await call('/beneficiaries',E,'POST',ben,201)).beneficiary_id;check(b,'Missing ID')});
 await test('Beneficiary update',async()=>{await call('/beneficiaries/'+b,E,'PUT',{...ben,city:'Lahore'});check((await call('/beneficiaries/'+b,A)).city==='Lahore','City mismatch')},b);
 const money=()=>({donor_id:d,donation_type:'Monetary',amount:1000,payment_method:'Cash'});
 await test('Monetary donation procedure',async()=>{don=(await call('/donations',E,'POST',money(),201)).donation_id;check(don,'Missing ID')},d);
 await test('In-kind donation procedure',()=>call('/donations',E,'POST',{donor_id:d,donation_type:'In-kind',item_description:'Test food packs'},201),d);
 await test('Negative donation rejected',()=>call('/donations',E,'POST',{...money(),amount:-1},400),d);
 await test('Missing in-kind description rejected',()=>call('/donations',E,'POST',{donor_id:d,donation_type:'In-kind'},400),d);
 const distribution=()=>({donation_id:don,beneficiary_id:b,amount_distributed:400});
 await test('Distribution procedure',async()=>{dist=(await call('/distributions',E,'POST',distribution(),201)).distribution_id;check(dist,'Missing ID')},don&&b);
 await test('Excess distribution trigger',async()=>{const x=await call('/distributions',E,'POST',{...distribution(),amount_distributed:700},400);check(/exceeds remaining balance/i.test(x.error),'Unexpected rejection reason')},dist);
 await test('Remaining balance after rejection',async()=>{const x=await call('/donations/'+don+'/balance',A);check(Number(x.remaining)===600,'Expected 600 remaining')},dist);
 await test('Distribution update',async()=>{await call('/distributions/'+dist,E,'PUT',{...distribution(),amount_distributed:500});check(Number((await call('/donations/'+don+'/balance',A)).remaining)===500,'Expected 500 remaining')},dist);
 await test('Donation reduction below distributed total rejected',async()=>{const x=await call('/donations/'+don,E,'PUT',{...money(),amount:100},400);check(/below distributed total/i.test(x.error),'Unexpected rejection reason')},dist);
 await test('Linked donor deletion rejected',async()=>{const x=await req('/donors/'+d,E,'DELETE');check([400,409].includes(x.status),'Expected FK rejection')},don);
 await test('Beneficiary soft deactivation',async()=>{await call('/beneficiaries/'+b+'/deactivate',E,'PATCH');check((await call('/beneficiaries/'+b,A)).status==='Inactive','Not inactive')},b);
 await test('Inactive beneficiary distribution rejected',async()=>{const x=await call('/distributions',E,'POST',{...distribution(),amount_distributed:1},400);check(/beneficiary must be active/i.test(x.error),'Unexpected rejection reason')},dist);
 await test('Unlinked donor create/delete',async()=>{spare=(await call('/donors',E,'POST',{...donor,donor_name:name+' spare'},201)).donor_id;await call('/donors/'+spare,E,'DELETE');await call('/donors/'+spare,A,'GET',null,404)});
 const account={full_name:name,role:'Data Entry',username:'auto'+tag,password:'TemporaryTest123!'};
 await test('Non-admin staff creation forbidden',()=>call('/staff',E,'POST',account,403));
 await test('Staff create and hash hidden',async()=>{const x=await call('/staff',A,'POST',account,201);staff=x.staff_id;check(staff&&!('password_hash' in x),'Missing ID or exposed hash')});
 await test('Staff update',async()=>{await call('/staff/'+staff,A,'PUT',{...account,full_name:name+' edited'});check((await call('/staff/'+staff,A)).full_name===name+' edited','Name mismatch')},staff);
 await test('Staff password reset and login',async()=>{await call('/staff/'+staff+'/password',A,'PATCH',{password:'ChangedTest123!'});await call('/auth/login',null,'POST',{username:account.username,password:account.password},401);check(await login(account.username,'ChangedTest123!'),'New password login failed')},staff);
 await test('Staff delete',async()=>{await call('/staff/'+staff,A,'DELETE');await call('/staff/'+staff,A,'GET',null,404)},staff);
}
main().catch(e=>{results.push({name:'Setup or execution',status:'FAIL',detail:e.message});console.error(e.message)}).finally(async()=>{if(child)child.kill();await db.end();const counts=Object.fromEntries(['PASS','FAIL','SKIP'].map(s=>[s,results.filter(x=>x.status===s).length]));const dir=path.join(__dirname,'evidence/testing');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'write-results.json'),JSON.stringify({database:'ffp_test_db',timestamp:new Date().toISOString(),counts,results},null,2));fs.writeFileSync(path.join(dir,'write-results.txt'),results.map(x=>`${x.status} ${x.name} ${x.detail||''}`).join('\n')+'\n'+JSON.stringify(counts));console.log(counts);process.exitCode=counts.FAIL||counts.SKIP?1:0});
