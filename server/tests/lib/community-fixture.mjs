import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {randomBytes,randomUUID} from 'node:crypto';
import {Pool} from 'pg';
import {openSqlitePool} from '../../sqlite-pg-compat.mjs';
import {initializeCommunity,createCommunityStore,communityQuery} from '../../community-store.mjs';
import {newSave} from '../../../web/src/game.js';
export const engines=['sqlite',...(process.env.PB_COMMUNITY_TEST_DATABASE_URL?['postgres']:[])];
export async function fixture(t,engine='sqlite'){
 let pool,databaseUrl=null;
 if(engine==='postgres'){
  const url=new URL(process.env.PB_COMMUNITY_TEST_DATABASE_URL);
  if(!['127.0.0.1','localhost','postgres'].includes(url.hostname)||url.pathname!=='/primalbound_community_test')throw Error('Refusing non-disposable community test database.');
  const schema='community_test_'+randomBytes(8).toString('hex'),admin=new Pool({connectionString:url.href,max:1});
  await admin.query('CREATE SCHEMA '+schema);
  url.searchParams.set('options','-c search_path='+schema);databaseUrl=url.href;
  pool=new Pool({connectionString:url.href,max:5,options:'-c search_path='+schema});
  await pool.query(fs.readFileSync(new URL('../../schema.sql',import.meta.url),'utf8'));
  t.after(async()=>{await pool.end();await admin.query('DROP SCHEMA '+schema+' CASCADE');await admin.end();});
 }else{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pb-community-test-'));pool=openSqlitePool(path.join(dir,'community.sqlite'));
  t.after(async()=>{await pool.end();fs.rmSync(dir,{recursive:true,force:true});});
 }
 await initializeCommunity(pool);let time=1794288000000;
 const users=Array.from({length:30},()=>randomUUID());
 for(let i=0;i<users.length;i++)await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username',[users[i],'LoginSecret'+i,'loginsecret'+i,'secret-password-hash']);
 const store=createCommunityStore(pool,{now:()=>time,moderators:new Set([users[29]])});
 async function sql(source,args=[]){const client=await pool.connect();try{return await communityQuery(pool,client)(source,args);}finally{client.release();}}
 async function profile(index,extra={}){return store.mutate(users[index],{action:'profile-save',revision:0,name:'Player '+index,bio:'',visibility:'private',allowInvites:true,showcase:[],achievements:[],...extra});}
 async function cloud(index){const save=newSave(time);save.journey={version:1,earned:['mastery-first-tracker'],claimed:[],pinned:null};await pool.query('INSERT INTO pb_saves(user_id,save_data,revision) VALUES($1,$2::jsonb,1) ON CONFLICT (user_id) DO NOTHING RETURNING revision,updated_at',[users[index],JSON.stringify(save)]);return save;}
 async function pack(index,name='Test Pack'){await profile(index);return store.mutate(users[index],{action:'pack-create',name,description:'A test group'});}
 async function invite(owner,target){const current=await store.mine(users[owner]);return store.mutate(users[owner],{action:'pack-invite',revision:current.pack.revision,target:(await store.mine(users[target])).profile.code});}
 async function join(owner,target){await profile(target);await invite(owner,target);return store.mutate(users[target],{action:'invite-accept',invitation:(await store.mine(users[target])).invitations[0].id});}
 return {pool,databaseUrl,store,users,profile,pack,invite,join,cloud,sql,advance:ms=>time+=ms};
}
