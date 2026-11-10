import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,engines} from './lib/community-fixture.mjs';
import {communityTestServer} from './lib/community-test-server.mjs';
import {ACCOUNT_COOKIE} from '../account-core.mjs';
for(const engine of engines){
 test(engine+' real community HTTP sessions, origins, privacy, reports and account switching',async t=>{
  const f=await fixture(t,engine),host=await communityTestServer(f);t.after(host.close);
  const call=(path,options={},who=0)=>fetch(host.origin+'/web'+path,{...options,headers:{...(who===null?{}:{Cookie:ACCOUNT_COOKIE+'='+host.tokens[who]}),...options.headers}});
  const post=(body,who=0,headers={})=>call('/api/community/actions',{method:'POST',headers:{'Content-Type':'application/json',Origin:host.origin.replace('http:','https:'),...headers},body:JSON.stringify({accountId:f.users[who],...body})},who);
  assert.equal((await call('/api/community/capabilities',{},null)).status,200);
  assert.equal((await call('/api/community/me',{},null)).status,401);
  const forged=await call('/api/community/me',{headers:{Cookie:ACCOUNT_COOKIE+'='+'x'.repeat(43)}},null);assert.equal(forged.status,401);
  const me=await call('/api/community/me');assert.equal(me.headers.get('cache-control'),'no-store');assert.equal((await me.json()).accountId,f.users[0]);
  const profile={action:'profile-save',revision:0,name:'Visible Alias',bio:'<img src=x onerror=alert(1)>',visibility:'public',allowInvites:true,showcase:[],achievements:[]};
  for(const Origin of ['https://evil.example','null','',host.origin])assert.equal((await post(profile,0,{Origin})).status,403);
  assert.equal((await post(profile,0,{'Content-Type':'text/plain'})).status,415);
  const missingActor=await call('/api/community/actions',{method:'POST',headers:{'Content-Type':'application/json',Origin:host.origin.replace('http:','https:')},body:JSON.stringify(profile)});assert.equal(missingActor.status,409);
  assert.equal((await post({...profile,accountId:f.users[1]})).status,409);
  assert.equal((await post({...profile,userId:f.users[1]})).status,400);
  assert.equal((await post({...profile,bio:'x'.repeat(9000)})).status,413);
  const saved=await post(profile);assert.equal(saved.status,200);const record=(await saved.json()).profile;
  const page=await call('/community/profiles/'+record.code,{},null);assert.equal(page.status,200);assert.equal(page.headers.get('cache-control'),'no-store');assert.ok(page.headers.get('x-robots-tag').includes('noindex'));const html=await page.text();assert.ok(html.includes('Visible Alias'));assert.ok(!html.includes('<img'));assert.ok(!html.includes('LoginSecret'));assert.ok(!html.includes(f.users[0]));
  const publicJson=await call('/api/community/profiles/'+record.code,{},null);assert.equal(publicJson.status,200);assert.equal((await publicJson.json()).profile.visibility,undefined);
  // A review from a different signed-in account must never write to the new account.
  const switched=await post({...profile,revision:1,accountId:f.users[0]},1);assert.equal(switched.status,409);assert.equal((await f.store.mine(f.users[1])).profile,null);
  const hide=await post({action:'profile-hide'});assert.equal(hide.status,200);
  const hidden=await call('/api/community/profiles/'+record.code,{},null),unknown=await call('/api/community/profiles/'+'0'.repeat(24),{},null);assert.equal(hidden.status,404);assert.deepEqual(await hidden.json(),await unknown.json());
  assert.equal((await call('/api/community/reports')).status,403);assert.equal((await call('/api/community/reports',{},29)).status,200);
  assert.equal((await call('/api/community/me',{method:'DELETE'})).status,404);
 });
 test(engine+' unavailable or backup-paused community never mutates account data',async t=>{
  const f=await fixture(t,engine);
  for(const options of [{enabled:false},{enabled:true,healthy:()=>false}]){
   const host=await communityTestServer(f,options);
   try{assert.equal((await (await fetch(host.origin+'/web/api/community/capabilities')).json()).enabled,false);
    const r=await fetch(host.origin+'/web/api/community/actions',{method:'POST',headers:{Cookie:ACCOUNT_COOKIE+'='+host.tokens[0],'Content-Type':'application/json',Origin:host.origin.replace('http:','https:')},body:JSON.stringify({action:'pack-create',accountId:f.users[0],name:'Blocked',description:''})});assert.equal(r.status,503);
   }finally{await host.close();}
  }
  assert.equal(Number((await f.sql('SELECT count(*) AS n FROM pb_community_packs')).rows[0].n),0);
 });
}
import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {communityFixture,fixtureRequest} from './fixtures/community-fixture.mjs';
const request=(f,path,options)=>fixtureRequest(f.origin,'/web/api/community/'+path,options);
const payload=()=>({requestId:randomUUID(),action:'profile.save',payload:{revision:0,visibility:'public',fields:['displayName'],displayName:'Public explorer',bio:''}});
async function setup(t,options){const f=await communityFixture(options);t.after(()=>f.close());const alice=await f.createUser('alice');return {f,alice};}
test('real HTTPS cookie session authenticates a mounted same-origin mutation and no response exposes the token',async t=>{const {f,alice}=await setup(t);const r=await request(f,'action',{method:'POST',actor:alice,body:payload()});assert.equal(r.status,200);assert.equal(r.headers['cache-control'],'no-store');assert.ok(!JSON.stringify(r).includes(alice.token));const publicRead=await request(f,'profiles/'+r.data.profileId);assert.equal(publicRead.status,200);assert.equal(publicRead.data.profile.displayName,'Public explorer');});
for(const [name,options,status] of [
 ['anonymous',{noActor:true},401],['wrong origin',{headers:{Origin:'https://evil.example'}},403],['missing origin',{headers:{Origin:''}},403],['wrong actor binding',{headers:{'X-Primalbound-Account':'bob'}},409],['missing intent header',{headers:{'X-Primalbound-Community':''}},403],['non-JSON',{headers:{'Content-Type':'text/plain'}},415],['stale session',{headers:{Cookie:'primalbound_session=not-a-session'}},401]
])test('HTTP rejects '+name+' without creating a profile',async t=>{const {f,alice}=await setup(t);const r=await request(f,'action',{method:'POST',actor:options.noActor?undefined:alice,body:payload(),headers:options.headers});assert.equal(r.status,status);assert.deepEqual((await request(f,'profiles')).data.profiles,[]);});
test('malformed, oversized and spoofed envelopes fail before mutation',async t=>{const {f,alice}=await setup(t);for(const [body,status] of [['{broken',400],['x'.repeat(12500),413],[{...payload(),user:'bob',role:'owner'},400]])assert.equal((await request(f,'action',{method:'POST',actor:alice,body})).status,status);assert.equal((await request(f,'state',{actor:alice})).data.profile.revision,0);});
test('disabled or unhealthy storage fails closed while status remains read-only',async t=>{const {f,alice}=await setup(t,{enabled:false});assert.equal((await request(f,'status')).data.enabled,false);assert.equal((await request(f,'action',{method:'POST',actor:alice,body:payload()})).status,503);const other=await communityFixture();t.after(()=>other.close());other.setHealthy(false);assert.equal((await request(other,'status')).data.enabled,false);assert.equal((await request(other,'profiles')).status,503);});
test('only expected methods/routes are allowed; guests cannot inspect state or moderation',async t=>{const {f,alice}=await setup(t);assert.equal((await request(f,'state')).status,401);assert.equal((await request(f,'moderation',{actor:alice})).status,403);assert.equal((await request(f,'profiles',{method:'DELETE',actor:alice})).status,405);assert.equal((await request(f,'unknown',{actor:alice})).status,404);});
test('session revoked between review and submit cannot act or read private membership',async t=>{const {f,alice}=await setup(t);await f.pool.query('DELETE FROM pb_sessions WHERE token_hash=$1',[(await import('../account-core.mjs')).hashSession(alice.token)]);assert.equal((await request(f,'action',{method:'POST',actor:alice,body:payload()})).status,401);assert.equal((await request(f,'state',{actor:alice})).status,401);});
