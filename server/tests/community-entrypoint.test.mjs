import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {fixture} from './lib/community-fixture.mjs';
import {ACCOUNT_COOKIE,newSessionToken,hashSession} from '../account-core.mjs';
async function server(t,extra={}){
 const reserve=net.createServer();reserve.listen(0,'127.0.0.1');await once(reserve,'listening');const port=reserve.address().port;await new Promise(resolve=>reserve.close(resolve));
 const child=spawn(process.execPath,['index.mjs'],{cwd:new URL('../',import.meta.url),env:{...process.env,PORT:String(port),GAME_BASE_PATH:'/web',DATABASE_URL:'',DATABASE_SSL:'',PRIMALBOUND_DB_ENGINE:'',STAGING_TEST_ONLY:'false',PRIMALBOUND_SEASON_ZERO_START:'',PRIMALBOUND_COMMUNITY_ENABLED:'false',PRIMALBOUND_COMMUNITY_MODERATOR_IDS:'',...extra},stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',b=>log+=b);child.stderr.on('data',b=>log+=b);
 t.after(async()=>{if(child.exitCode===null){child.kill('SIGTERM');await once(child,'exit');}});
 const origin='http://127.0.0.1:'+port;let ready=false;
 for(let n=0;n<120;n++){try{const r=await fetch(origin+'/web/api/health');if(r.ok){ready=true;break;}}catch{}await delay(40);}
 assert.ok(ready,log);return origin;
}
test('production entrypoint leaves community off without moderator setup and preserves the existing health API',async t=>{
 const origin=await server(t,{PRIMALBOUND_COMMUNITY_ENABLED:'true'}),health=await (await fetch(origin+'/web/api/health')).json();assert.equal(health.ok,true);assert.equal(health.accountsConfigured,false);
 const cap=await fetch(origin+'/web/api/community/capabilities');assert.equal(cap.status,200);assert.equal((await cap.json()).enabled,false);
});
if(process.env.PB_COMMUNITY_TEST_DATABASE_URL)test('production PostgreSQL entrypoint mounts real authenticated community actions without touching gameplay saves',async t=>{
 const f=await fixture(t,'postgres'),save=await f.cloud(0),token=newSessionToken();await f.pool.query("INSERT INTO pb_sessions(token_hash,user_id,expires_at) VALUES ($1,$2,now()+interval '14 days')",[hashSession(token),f.users[0]]);
 const origin=await server(t,{DATABASE_URL:f.databaseUrl,PRIMALBOUND_COMMUNITY_ENABLED:'true',PRIMALBOUND_COMMUNITY_MODERATOR_IDS:f.users[29]});
 assert.equal((await (await fetch(origin+'/web/api/community/capabilities')).json()).enabled,true);
 const headers={Cookie:ACCOUNT_COOKIE+'='+token,Origin:origin.replace('http:','https:'),'Content-Type':'application/json'};
 const r=await fetch(origin+'/web/api/community/actions',{method:'POST',headers,body:JSON.stringify({accountId:f.users[0],action:'profile-save',revision:0,name:'Real Server',bio:'',visibility:'private',allowInvites:true,showcase:[],achievements:[]})});assert.equal(r.status,200);const p=(await r.json()).profile;assert.equal(p.name,'Real Server');assert.equal((await fetch(origin+'/web/community/profiles/'+p.code)).status,404);
 const stored=await f.pool.query('SELECT save_data FROM pb_saves WHERE user_id=$1',[f.users[0]]);assert.deepEqual(stored.rows[0].save_data,save);
});
