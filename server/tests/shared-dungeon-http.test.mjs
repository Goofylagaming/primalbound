import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {communityFixture,fixtureRequest} from './fixtures/community-fixture.mjs';
const path='/web/api/community/';
const request=(f,actor,action,payload,headers={})=>fixtureRequest(f.origin,path+'action',{method:'POST',actor,headers,body:{requestId:randomUUID(),action,payload}});
test('new lodge and shared dungeon routes require current real sessions, account binding and exact origin',async t=>{
 const f=await communityFixture();t.after(()=>f.close());const a=await f.createUser('sharedhttp');assert.equal((await fixtureRequest(f.origin,path+'lodge')).status,401);
 const initial=await fixtureRequest(f.origin,path+'lodge',{actor:a});assert.equal(initial.status,200);assert.equal(initial.data.accountId,a.user.id);
 for(const [headers,status] of [[{Origin:'https://foreign.invalid'},403],[{'X-Primalbound-Account':'other'},409],[{'X-Primalbound-Community':''},403]]){const r=await request(f,a,'lodge.companion',{revision:0,sourceId:'rex'},headers);assert.equal(r.status,status);}
 const success=await request(f,a,'lodge.companion',{revision:0,sourceId:'rex'});assert.equal(success.status,200);assert.equal((await fixtureRequest(f.origin,path+'lodge',{actor:a})).data.explorer.attack,18);
 const row=(await f.pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',[a.user.id])).rows[0];assert.deepEqual(row.save_data,a.save);assert.equal(row.revision,1);
});
test('disabled community and unhealthy backups also disable lodge mutations',async t=>{const f=await communityFixture({enabled:false});t.after(()=>f.close());const a=await f.createUser('disabled');assert.equal((await request(f,a,'lodge.companion',{revision:0,sourceId:'rex'})).status,503);const other=await communityFixture();t.after(()=>other.close());const b=await other.createUser('unhealthy');other.setHealthy(false);assert.equal((await fixtureRequest(other.origin,path+'lodge',{actor:b})).status,503);});
test('HTTP strict schemas reject reward, balance and actor injection',async t=>{const f=await communityFixture();t.after(()=>f.close());const a=await f.createUser('inject');for(const extra of [{attack:999},{user:'other'},{credits:999}])assert.equal((await request(f,a,'lodge.companion',{revision:0,sourceId:'rex',...extra})).status,400);assert.equal((await fixtureRequest(f.origin,path+'lodge',{actor:a})).data.explorer.revision,0);});
