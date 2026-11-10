import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveCommunityModerators} from '../community-moderators.mjs';
const fake=(rows)=>({query:async(sql,params)=>{assert.equal(sql,'SELECT id,username_lower FROM pb_users WHERE username_lower=$1 LIMIT 2');assert.deepEqual(params,['goofy']);return {rows};}});
test('exact case-insensitive username resolves to account ID, not display name',async()=>{
 assert.deepEqual(await resolveCommunityModerators(fake([{id:'user-1',username_lower:'goofy'}]),{usernames:' GoOfY '}),['user-1']);
});
test('repeated names and IDs cannot duplicate grants',async()=>{
 let calls=0; const pool={query:async(...args)=>{calls++;return fake([{id:'user-1',username_lower:'goofy'}]).query(...args);}};
 assert.deepEqual(await resolveCommunityModerators(pool,{ids:' user-1,user-1 ',usernames:'Goofy,goofy'}),['user-1']);assert.equal(calls,1);
});
test('existing ID-only configuration remains compatible without username lookup',async()=>{
 assert.deepEqual(await resolveCommunityModerators(null,{ids:'a,b,a'}),['a','b']);
});
for(const [name,rows] of [['absent',[]],['ambiguous',[{id:'a',username_lower:'goofy'},{id:'b',username_lower:'goofy'}]],['wrong account',[{id:'a',username_lower:'goofy2'}]],['missing ID',[{username_lower:'goofy'}]]]){
 test(`${name} fails closed even with another configured ID`,async()=>{
  await assert.rejects(resolveCommunityModerators(fake(rows),{ids:'existing-id',usernames:'Goofy'}),/exactly one existing account/);
 });
}
test('invalid names rejected before any query; never SQL interpolation',async()=>{
 for(const usernames of ["Goofy' OR true--",'Goofy%','Goofy*','Goofy two','ab'])await assert.rejects(resolveCommunityModerators(null,{usernames}),/Invalid community moderator/);
});
test('empty configuration fails closed',async()=>{await assert.rejects(resolveCommunityModerators(null,{ids:' , ',usernames:' , '}),/at least one/);});
test('database errors propagate without fallback grants',async()=>{await assert.rejects(resolveCommunityModerators({query:async()=>{throw Error('unavailable');}},{ids:'a',usernames:'Goofy'}),/unavailable/);});

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {openSqlitePool} from '../sqlite-pg-compat.mjs';
test('real SQLite adapter resolves exact existing account without creating missing accounts',async(t)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pb-moderators-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const pool=openSqlitePool(path.join(dir,'accounts.sqlite'));
 try{
  await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username',['user-1','Goofy','goofy','test-only']);
  assert.deepEqual(await resolveCommunityModerators(pool,{usernames:'GOOFY'}),['user-1']);
  await assert.rejects(resolveCommunityModerators(pool,{usernames:'Missing'}),/exactly one existing account/);
 }finally{await pool.end();}
});
