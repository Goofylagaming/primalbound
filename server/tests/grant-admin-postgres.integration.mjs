// Runs only against the same disposable database as the W83 event-admin harness.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {eventAdminFixture,eventFixtureRequest} from './fixtures/event-admin-fixture.mjs';
import {hashSession,newSessionToken,validateCloudSave} from '../account-core.mjs';

const request=(fixture,path,options={})=>eventFixtureRequest(fixture.origin,'/web/api/'+path,{
 ...options,
 headers:{...(options.method==='POST'?{'X-Primalbound-Grant-Admin':'1'}:{}),...options.headers}
});
async function withFixture(run){
 const fixture=await eventAdminFixture({label:'grant-admin',extraEnv:roles=>({
  PRIMALBOUND_GRANT_ADMIN_ENABLED:'true',
  PRIMALBOUND_GRANT_ADMINS:'',
  PRIMALBOUND_GRANT_ADMIN_USERNAMES:roles.admin.user.username
 })});
 try{return await run(fixture);}catch(error){console.error(fixture.log());throw error;}finally{await fixture.close();}
}

test('Postgres gift claim updates the cloud save and enrols a later signup before the cutoff',{timeout:120000},()=>withFixture(async fixture=>{
 const admin=fixture.roles.admin,player=fixture.roles.player;
 const before=(await fixture.pool.query('SELECT save_data FROM pb_saves WHERE user_id=$1',[player.user.id])).rows[0].save_data;
 const status=await request(fixture,'grant-admin/status',{actor:admin});
 assert.equal(status.status,200);
 assert.deepEqual(status.data,{enabled:true,authorized:true,accountId:admin.user.id});
 const denied=await request(fixture,'grant-admin/catalogue',{actor:player});
 assert.equal(denied.status,403);
 const preview=await request(fixture,'grant-admin/preview',{method:'POST',actor:admin,body:{
  reason:'Postgres compensation for the replaced database',
  target:{type:'player',userId:player.user.id},
  currencies:{bones:15},gear:[{baseId:'flint-fangs',count:1}],level:3
 }});
 assert.equal(preview.status,200,JSON.stringify(preview.data));
 const committed=await request(fixture,'grant-admin/grant',{method:'POST',actor:admin,body:{
  requestId:randomUUID(),previewId:preview.data.previewId,grant:preview.data.grant
 }});
 assert.equal(committed.status,200,JSON.stringify(committed.data));
 const pending=await request(fixture,'grants/pending',{actor:player});
 assert.equal(pending.status,200);
 assert.equal(pending.data.pending.length,1);
 const claimed=await request(fixture,'grants/claim',{method:'POST',actor:player,body:{
  grantIds:[pending.data.pending[0].id],revision:1,requestId:randomUUID()
 }});
 assert.equal(claimed.status,200,JSON.stringify(claimed.data));
 assert.equal(validateCloudSave(claimed.data.save),null);
 assert.equal(claimed.data.save.bones,before.bones+15);
 assert.equal(claimed.data.revision,2);
 assert.equal(claimed.data.save.version,before.version);
 const cutoff=new Date(Date.now()+86400000).toISOString();
 const campaignPreview=await request(fixture,'grant-admin/preview',{method:'POST',actor:admin,body:{
  reason:'Postgres campaign for accounts created before the cutoff',
  target:{type:'campaign',cutoff},currencies:{essence:1},gear:[],level:1
 }});
 assert.equal(campaignPreview.status,200,JSON.stringify(campaignPreview.data));
 const campaign=await request(fixture,'grant-admin/grant-all',{method:'POST',actor:admin,body:{
  requestId:randomUUID(),previewId:campaignPreview.data.previewId,grant:campaignPreview.data.grant
 }});
 assert.equal(campaign.status,200,JSON.stringify(campaign.data));
 const laterId=randomUUID(),suffix=laterId.replaceAll('-','').slice(0,8),username='Later'+suffix;
 const token=newSessionToken();
 await fixture.pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES($1,$2,$3,$4)',[laterId,username,username.toLowerCase(),'fixture-only']);
 await fixture.pool.query("INSERT INTO pb_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '14 days')",[hashSession(token),laterId]);
 const laterPending=await request(fixture,'grants/pending',{actor:{user:{id:laterId,username},token}});
 assert.equal(laterPending.status,200,JSON.stringify(laterPending.data));
 assert.equal(laterPending.data.pending.some(item=>item.currencies?.essence===1),true);
}));
