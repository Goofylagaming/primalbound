import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createPlatform} from '../src/platform/index.js';
import {createWebAdapter} from '../src/platform/webAdapter.js';
import {createSteamAdapter} from '../src/platform/steamAdapter.js';
import {createDesktopPlatform} from '../src/platform/desktopHook.js';
import {reviewSteamLink,normaliseSteamId} from '../src/platform/identity.js';

const STEAM_ID='10000000000000000';
const trail=()=>({version:36,stage:11,wins:0,bones:450,dinos:[]});

test('the default platform is the web adapter and does not load a desktop adapter',async()=>{
 let loads=0;
 const platform=await createPlatform({loadAdapter(){loads+=1;return createSteamAdapter();}});
 assert.equal(platform.id,'web');
 assert.equal(loads,0);
 assert.equal(await platform.ready(),true);
 const save=trail(),before=JSON.stringify(save);
 const synced=await platform.syncAchievements(save);
 assert.equal(synced.ok,true);
 assert.equal(synced.delivered,false);
 assert.deepEqual(synced.unlocked,['pb_milestone_first_trail']);
 assert.deepEqual(await platform.currentIdentity(),{linked:false,steamId:null});
 assert.equal(JSON.stringify(save),before);
});

test('an explicit web request ignores a steam build flag and the loader',async()=>{
 let loads=0;
 const platform=await createPlatform({platform:'web',env:{VITE_PRIMALBOUND_PLATFORM:'steam'},loadAdapter(){loads+=1;throw new Error('desktop import');}});
 assert.equal(platform.id,'web');
 assert.equal(loads,0);
});

test('a steam flag without a loader stays on the web adapter',async()=>{
 const platform=await createPlatform({env:{VITE_PRIMALBOUND_PLATFORM:'steam'}});
 assert.equal(platform.id,'web');
 assert.equal(await platform.ready(),true);
});

test('the desktop hook works while Steam is absent',async()=>{
 const save=trail(),before=JSON.stringify(save);
 const platform=await createDesktopPlatform();
 assert.equal(platform.id,'steam');
 assert.equal(await platform.ready(),false);
 const synced=await platform.syncAchievements(save);
 assert.equal(synced.ok,true);
 assert.equal(synced.delivered,false);
 assert.deepEqual(synced.unlocked,['pb_milestone_first_trail']);
 assert.deepEqual(await platform.setPresence('Clearing a trail'),{ok:true,delivered:false});
 assert.deepEqual(await platform.currentIdentity(),{linked:false,steamId:null});
 assert.equal(JSON.stringify(save),before);
});

test('an App ID is refused and the game keeps the web adapter',async()=>{
 assert.throws(()=>createSteamAdapter({appId:1}),/App ID/);
 assert.throws(()=>createSteamAdapter({bridge:{appId:'1',ready(){return true;}}}),/App ID/);
 const platform=await createPlatform({platform:'steam',loadAdapter:()=>createSteamAdapter({appId:1})});
 assert.equal(platform.id,'web');
 const save=trail(),before=JSON.stringify(save);
 assert.equal((await platform.syncAchievements(save)).delivered,false);
 assert.equal(JSON.stringify(save),before);
});

test('steam bridge failures stay inside the adapter',async()=>{
 const save=trail(),before=JSON.stringify(save);
 let attempts=0;
 const platform=await createDesktopPlatform({
  ready(){throw new Error('client missing');},
  setAchievements(){attempts+=1;throw new Error('stats rejected');},
  setPresence(){throw new Error('presence rejected');},
  currentUser(){throw new Error('identity rejected');}
 });
 assert.equal(platform.id,'steam');
 assert.equal(await platform.ready(),false);
 const first=await platform.syncAchievements(save);
 const second=await platform.syncAchievements(save);
 assert.equal(first.ok,false);
 assert.equal(first.delivered,false);
 assert.deepEqual(first.unlocked,['pb_milestone_first_trail']);
 assert.deepEqual(second.unlocked,first.unlocked);
 assert.equal(attempts,2);
 assert.deepEqual(await platform.setPresence({save}),{ok:false,delivered:false});
 assert.deepEqual(await platform.currentIdentity(),{linked:false,steamId:null});
 assert.equal(JSON.stringify(save),before);
});

test('a healthy bridge receives ids only, once, and cannot mark the account linked',async()=>{
 const sent=[],presence=[];
 const platform=await createDesktopPlatform({
  ready(){return true;},
  setAchievements(ids){sent.push([...ids]);},
  setPresence(status){presence.push(status);},
  currentUser(){return {linked:true,steamId:STEAM_ID,accountId:'should-not-stick'};}
 });
 const save=trail();
 assert.equal(await platform.ready(),true);
 const first=await platform.syncAchievements(save);
 const second=await platform.syncAchievements(save);
 assert.equal(first.delivered,true);
 assert.deepEqual(sent,[['pb_milestone_first_trail']]);
 assert.equal(second.delivered,true);
 save.wins=1000;
 const third=await platform.syncAchievements(save);
 assert.deepEqual(sent[1],['pb_milestone_battle_tested','pb_milestone_legacy_thousand_wins']);
 assert.deepEqual(third.unlocked,['pb_milestone_first_trail','pb_milestone_battle_tested','pb_milestone_legacy_thousand_wins']);
 assert.equal(JSON.stringify(save.dinos),JSON.stringify([]));
 const long='Expedition '.repeat(20);
 assert.deepEqual(await platform.setPresence(long),{ok:true,delivered:true});
 assert.equal(presence[0].length,128);
 assert.deepEqual(await platform.currentIdentity(),{linked:false,steamId:STEAM_ID});
});

test('the web adapter ignores its argument and does not throw',async()=>{
 const adapter=createWebAdapter(),save=trail(),before=JSON.stringify(save);
 assert.deepEqual(await adapter.syncAchievements(save),{delivered:false});
 assert.equal(JSON.stringify(save),before);
});

test('steam linking never copies or merges saves',()=>{
 assert.equal(normaliseSteamId(STEAM_ID),STEAM_ID);
 assert.equal(normaliseSteamId(76561198000000000),null);
 assert.equal(normaliseSteamId('7656119'),null);
 assert.equal(normaliseSteamId('steam-name'),null);
 const hostile={steamId:STEAM_ID,accountId:'account-1',worldSavePresent:true,copySaves:true,mergeWorld:true,merge:true};
 const linked=reviewSteamLink(hostile);
 assert.equal(linked.action,'link');
 assert.equal(linked.copySaves,false);
 assert.equal(linked.mergeWorld,false);
 assert.equal(linked.worldSave,'unchanged');
 assert.equal(reviewSteamLink({steamId:STEAM_ID}).action,'refuse');
 assert.equal(reviewSteamLink({}).action,'none');
 assert.equal(reviewSteamLink({steamId:STEAM_ID,accountId:'account-1',existingSteamId:STEAM_ID}).action,'unchanged');
 assert.equal(reviewSteamLink({steamId:STEAM_ID,accountId:'account-1',existingSteamId:'20000000000000000'}).action,'refuse');
 for(const result of [linked,reviewSteamLink({}),reviewSteamLink({steamId:STEAM_ID}),reviewSteamLink({steamId:STEAM_ID,accountId:'account-1',existingSteamId:'20000000000000000',worldSavePresent:true})]){
  assert.equal(result.copySaves,false);
  assert.equal(result.mergeWorld,false);
  assert.equal(result.worldSave,'unchanged');
 }
});

test('browser platform modules do not import the desktop adapter except the shell hook',()=>{
 const index=fs.readFileSync(new URL('../src/platform/index.js',import.meta.url),'utf8');
 const web=fs.readFileSync(new URL('../src/platform/webAdapter.js',import.meta.url),'utf8');
 assert.equal(index.includes('steamAdapter'),false);
 assert.equal(index.includes('desktopHook'),false);
 assert.equal(web.includes('steam'),false);
 const root=new URL('../src/',import.meta.url);
 const mentions=[];
 for(const file of fs.readdirSync(root,{recursive:true})){
  const name=String(file);
  if(!/\.(js|jsx)$/.test(name))continue;
  const text=fs.readFileSync(new URL(name,root),'utf8').toLowerCase();
  if(text.includes('steamadapter')||text.includes('createdesktopplatform')||text.includes('steamworks')||text.includes('greenworks'))mentions.push(name.split('\\').join('/'));
 }
 assert.deepEqual(mentions.sort(),['platform/desktopHook.js','platform/steamAdapter.js']);
});
