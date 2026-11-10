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
