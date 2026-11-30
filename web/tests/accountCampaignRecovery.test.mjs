import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {serializeSave} from '../src/saveEncoding.js';
import {createDeviceSaveGuard} from '../src/deviceSaveGuard.js';
import {listCloudRestoreCopies} from '../src/cloudRestoreCopies.js';
import {restoreLocalAccountBackup} from '../src/localAccountRestore.js';
import {deviceCampaignForReplacement,prepareDeviceCampaignReplacement,commitAccountDeviceImport,keepCampaignBeforeCloudSwitch,signOutAccountCampaign} from '../src/accountCampaignRecovery.js';
class Storage{data=new Map();get length(){return this.data.size;}key(i){return [...this.data.keys()][i]??null;}getItem(k){return this.data.get(k)??null;}setItem(k,v){this.data.set(k,String(v));}removeItem(k){this.data.delete(k);}}
const key='primalbound-independent-v2',owner='account-a';
function setup(){const storage=new Storage(),device={...newSave(),stage:201,bones:9000},active={...newSave(),stage:101,bones:1000};storage.setItem(key,serializeSave(device));return {storage,device,active,raw:storage.getItem(key)};}
test('guest preparation is read-only and retains the active campaign identity',()=>{const {storage,active}=setup(),before=[...storage.data];assert.equal(prepareDeviceCampaignReplacement(storage,key,null,active),active);assert.deepEqual([...storage.data],before);});
test('account replacement keeps its active save separately and returns the actual device slot',()=>{const {storage,active,raw}=setup();const device=prepareDeviceCampaignReplacement(storage,key,owner,active);assert.equal(device.stage,201);assert.equal(storage.getItem(key),raw);assert.equal(JSON.parse(storage.getItem('primalbound-cloud-local-account-a')).stage,101);assert.equal(listCloudRestoreCopies(storage)[0].summary.stage,101);});
test('unreadable or newer separate device data blocks replacement before account-copy writes',()=>{for(const raw of ['not json',JSON.stringify({...newSave(),version:999})]){const {storage,active}=setup();storage.setItem(key,raw);const before=[...storage.data];assert.throws(()=>prepareDeviceCampaignReplacement(storage,key,owner,active));assert.deepEqual([...storage.data],before);}});
test('failed account-copy confirmation cannot replace the device campaign',()=>{const {storage,active,raw}=setup(),write=storage.setItem.bind(storage);storage.setItem=(k,v)=>{if(k.endsWith('-saved-at'))throw Error('fixture storage failure');write(k,v);};assert.throws(()=>prepareDeviceCampaignReplacement(storage,key,owner,active));assert.equal(storage.getItem(key),raw);assert.equal(storage.getItem('primalbound-cloud-local-account-a'),null);});
test('an explicit import retains both the real previous device and the active account',async()=>{const {storage,active}=setup(),guard=createDeviceSaveGuard(storage,key),incoming={...newSave(),stage:301,bones:3000};await commitAccountDeviceImport(storage,key,owner,active,guard,incoming);assert.equal(JSON.parse(storage.getItem(key)).stage,301);assert.equal(JSON.parse(storage.getItem(key+'-backup-before-import')).stage,201);assert.equal(JSON.parse(storage.getItem('primalbound-cloud-local-account-a')).stage,101);assert.equal(listCloudRestoreCopies(storage)[0].summary.stage,101);assert.equal(guard.isConflicted(),false);});
test('cancelled local recovery never runs replacement preservation or changes stored copies',async()=>{const {storage,active}=setup(),target='primalbound-cloud-local-target';storage.setItem(target,serializeSave({...newSave(),stage:51}));const before=[...storage.data],original=globalThis.window;let calls=0;globalThis.window={confirm:()=>false};try{const result=await restoreLocalAccountBackup(storage,{saveKey:key,accountBackupKey:target,currentSave:deviceCampaignForReplacement(storage,key,owner,active),beforeReplace:()=>{calls++;prepareDeviceCampaignReplacement(storage,key,owner,active);}});assert.equal(result,null);assert.equal(calls,0);assert.deepEqual([...storage.data],before);}finally{globalThis.window=original;}});

test('cloud switching preserves active and target-account caches without touching the device slot',async()=>{const {storage,active,raw}=setup();storage.setItem('primalbound-cloud-local-account-b',serializeSave({...newSave(),stage:301,bones:3000}));const guard={write:()=>{throw Error('Must not write an account campaign to guest storage');}};await keepCampaignBeforeCloudSwitch(storage,owner,active,guard,'account-b');assert.equal(storage.getItem(key),raw);assert.deepEqual(listCloudRestoreCopies(storage).map(x=>x.summary.stage).sort((a,b)=>a-b),[101,301]);});
test('a failed account copy cannot fall back to overwriting the separate device campaign',async()=>{const {storage,active,raw}=setup();storage.setItem=()=>{throw Error('fixture failure');};await assert.rejects(keepCampaignBeforeCloudSwitch(storage,owner,active,{write:()=>{throw Error('Wrong destination');}},owner));assert.equal(storage.getItem(key),raw);});

function signoutContext(storage){const events=[],ctx={connected:false,syncNow:async()=>{},queue:{current:null},connectedRef:{current:false},campaignOwner:{current:owner},storeLocalAccountCopy:()=>true,request:async()=>events.push('request'),storage,guestSaveKey:key,saveGuard:createDeviceSaveGuard(storage,key),currentUser:{current:{id:owner}},revision:{current:1},lastPayload:{current:''}};for(const name of ['setError','setUser','setConnected','setCloudRecord','setHistory','setSave','setSync','setOpen','setLocalBackupWarning','setDeviceSaveWarning','setDeviceSaveConflict'])ctx[name]=value=>events.push([name,value]);return {ctx,events};}
test('sign-out refuses unreadable or newer device data and failed account retention before contacting the server',async()=>{for(const kind of ['invalid','future','account-copy-failure']){const {storage}=setup();if(kind==='invalid')storage.setItem(key,'invalid json');if(kind==='future')storage.setItem(key,JSON.stringify({...newSave(),version:999}));const raw=storage.getItem(key),{ctx,events}=signoutContext(storage);if(kind==='account-copy-failure')ctx.storeLocalAccountCopy=()=>false;await signOutAccountCampaign(ctx);assert.equal(events.includes('request'),false);assert.equal(events.some(e=>Array.isArray(e)&&e[0]==='setSave'),false);assert.equal(ctx.campaignOwner.current,owner);assert.equal(storage.getItem(key),raw);assert.ok(events.some(e=>Array.isArray(e)&&e[0]==='setError'&&e[1]));}});
test('sign-out forgets only this account remembered cloud revision',async()=>{
 const {storage}=setup(),{ctx}=signoutContext(storage);
 storage.setItem('primalbound-cloud-base-account-a','4');
 storage.setItem('primalbound-cloud-base-account-b','9');
 await signOutAccountCampaign(ctx);
 assert.equal(storage.getItem('primalbound-cloud-base-account-a'),null);
 assert.equal(storage.getItem('primalbound-cloud-base-account-b'),'9');
 assert.equal(ctx.revision.current,null);
});
test('a refused sign-out keeps the remembered cloud revision',async()=>{
 const {storage}=setup();storage.setItem(key,'invalid json');storage.setItem('primalbound-cloud-base-account-a','4');
 const {ctx}=signoutContext(storage);
 await signOutAccountCampaign(ctx);
 assert.equal(storage.getItem('primalbound-cloud-base-account-a'),'4');
});
test('a newer device save arriving during sign-out stays untouched and account ownership remains recoverable',async()=>{const {storage}=setup(),{ctx,events}=signoutContext(storage),future=JSON.stringify({...newSave(),version:999});ctx.request=async()=>storage.setItem(key,future);await signOutAccountCampaign(ctx);assert.equal(storage.getItem(key),future);assert.equal(ctx.campaignOwner.current,owner);assert.equal(events.some(e=>Array.isArray(e)&&e[0]==='setSave'),false);assert.ok(events.some(e=>Array.isArray(e)&&e[0]==='setUser'&&e[1]===null));assert.ok(events.some(e=>Array.isArray(e)&&e[0]==='setConnected'&&e[1]===false));});
