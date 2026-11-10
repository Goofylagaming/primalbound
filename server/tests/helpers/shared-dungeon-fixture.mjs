import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {openSqlitePool} from '../../sqlite-pg-compat.mjs';
import {initializeCommunity,CommunityStore} from '../../community-store.mjs';
import {CommunityService} from '../../community-service.mjs';
import {newSave} from '../../../web/src/game.js';
export async function dungeonFixture(t,suppliedPool){
 const dir=suppliedPool?null:await mkdtemp(path.join(tmpdir(),'pb-shared-')),pool=suppliedPool||openSqlitePool(path.join(dir,'test.sqlite'));await initializeCommunity(pool);
 let now=Date.UTC(2026,10,10,8),service=new CommunityService(new CommunityStore(pool),{now:()=>now});
 const originals={};
 for(const u of ['alice','bob','charlie','outsider']){
  await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username',[u,u,u,'not-a-password']);
  const save=newSave(now);originals[u]=save;
  await pool.query('INSERT INTO pb_saves(user_id,save_data,revision) VALUES($1,$2,1) RETURNING revision,updated_at',[u,JSON.stringify(save)]);
 }
 const e={pool,service,store:service.store,originals,tick:(n=15000)=>now+=n,now:()=>now,
  act:(user,action,payload,requestId=randomUUID())=>service.mutate({id:user},{requestId,action,payload}),read:(user='alice')=>service.read({id:user},'lodge'),state:(user='alice')=>service.read({id:user},'state')};
 t.after(async()=>{if(!suppliedPool){await pool.end();await rm(dir,{recursive:true,force:true});}});
 for(const u of ['alice','bob','charlie'])await e.act(u,'profile.save',{revision:0,visibility:'unlisted',fields:['displayName'],displayName:u,bio:''});
 await e.act('alice','pack.create',{name:'Shared dungeon pack',tag:'SHARED',description:'',listed:true});
 e.join=async user=>{const state=await e.state('alice'),target=await e.state(user),i=await e.act('alice','pack.invite',{revision:state.pack.revision,profileId:target.profile.shareId});return e.act(user,'invite.respond',{id:i.inviteId,decision:'accept'});};
 await e.join('bob');
 e.register=async(user,sourceId=user==='bob'?'tri':'rex')=>e.act(user,'lodge.companion',{revision:(await e.read(user)).explorer.revision,sourceId});
 await e.register('alice');await e.register('bob');
 e.prepare=async(route='safe',users=['alice','bob'])=>{
  const created=await e.act(users[0],'dungeon.create',{route});
  for(const u of users.slice(1)){const d=await e.read(u);await e.act(u,'dungeon.join',{id:created.runId,revision:d.run.revision});}
  for(const u of users){const d=await e.read(u);await e.act(u,'dungeon.ready',{id:created.runId,revision:d.run.revision,behaviour:'balanced',rations:0,tonic:0});}
  return created.runId;
 };
 e.start=async()=>{const d=await e.read();return e.act('alice','dungeon.start',{id:d.run.id,revision:d.run.revision});};
 e.finish=async()=>{const d=await e.read();e.tick(20*60000);await e.act('alice','dungeon.sync',{id:d.run.id});return e.read();};
 return e;
}
