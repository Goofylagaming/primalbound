import test from 'node:test';
import assert from 'node:assert/strict';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {MAX_SAVE_BYTES} from '../../server/account-core.mjs';
import {freshExploration} from '../src/explorationState.js';
import {seasonTitleRecord} from '../src/seasonTitleState.js';
import {denseGearBase,withGearCount,encodedGearBytes,GEAR_CLOUD_LIMIT,GEAR_HEADROOM_BYTES} from '../scripts/lib/dense-gear-capacity.mjs';
import {CAMPAIGN_RACK_CAP} from '../src/facilityState.js';
import {readFileSync} from 'node:fs';
import {cloudSyncDecision,countCreatures,countGear,formatPlayedAest,publicDeviceList,saveConflictSummary,cleanDeviceLabel,WORLD_SAVE_NOTE,PLAYED_AT_KEY,readDevicePlayedAt,noteDevicePlayedAt,cloudReadHeaders,validDeviceId,cloudRestoreFailure,clearCloudBase,cloudBaseKey} from '../src/saveConflictSummary.js';
import {newSave} from '../src/game.js';
import {createDeviceSaveGuard} from '../src/deviceSaveGuard.js';
import {saveLocalAccountCopy} from '../src/cloudRecovery.js';

function memoryStorage(seed={}){
 const map=new Map(Object.entries(seed));
 return {getItem:key=>map.has(key)?map.get(key):null,setItem:(key,value)=>map.set(key,String(value)),removeItem:key=>map.delete(key)};
}

test('cross-device choices never merge and only continue a matching base revision',()=>{
 assert.equal(cloudSyncDecision({cloudExists:false,cloudRevision:0,baseRevision:null,sameSave:false}),'link');
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:null,sameSave:false}),'choose');
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:3,sameSave:false}),'choose');
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:4,sameSave:false}),'choose');
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:4,sameSave:false,connected:true}),'continue');
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:null,sameSave:true}),'adopt');
 assert.equal(WORLD_SAVE_NOTE.includes('Primalbound World'),true);
 assert.equal(cleanDeviceLabel('  Field tent  '),'Field tent');
 assert.equal(cleanDeviceLabel('<script>'),null);
 assert.equal(cleanDeviceLabel('x'.repeat(41)),null);
});

test('a conflict summary counts creatures and compact gear and uses AEST',()=>{
 const save=newSave(1793133000000);
 save.stage=41;save.dinos[0].retired=true;
 save.inventory.items=['g1',{n:947}];
 const summary=saveConflictSummary(save,{playedAt:'2026-11-26T10:04:00.000Z',deviceLabel:'Kitchen tablet'});
 assert.equal(summary.stageLabel,'Stage 40');
 assert.equal(summary.creatures,countCreatures(save));
 assert.equal(summary.gear,947);assert.equal(countGear(save),947);
 assert.match(summary.playedAt,/AEST$/);
 assert.equal(formatPlayedAest(null),'Not recorded');
 assert.equal(summary.deviceLabel,'Kitchen tablet');
 const shown=publicDeviceList([{device_id:'field-tent-device1',label:'Field tent',last_revision:2,last_synced_at:'2026-11-26T10:04:00.000Z',sync_state:'separate'}],'field-tent-device1');
 assert.equal(shown[0].thisDevice,true);assert.equal(shown[0].separate,true);
 assert.equal(Object.hasOwn(shown[0],'device_id'),false);
});

test('cross-device metadata is outside the save, so the dense 947-item bag stays 239,760 bytes',()=>{
 const clock=1793133000000,base=denseGearBase();
 const ledger=freshExploration();
 Object.assign(ledger,{seen:120,last:Array(20).fill(120),total:1000000,steps:[3,3,3],relics:7,season:{start:clock-10000,enrolled:clock-5000,points:18,claims:7}});
 base.operations.exploration=ledger;base.operations.seasonRewards=seasonTitleRecord(ledger.season,'season-zero-pathfinder');
 const fitted=withGearCount(base,180+CAMPAIGN_RACK_CAP);
 const measured=encodedGearBytes(fitted,SAVE_FORMAT_VERSION);
 assert.equal(SAVE_FORMAT_VERSION,37);
 assert.equal(fitted.inventory.items.length,947);
 assert.equal(measured.bytes,239760);
 assert.equal(GEAR_CLOUD_LIMIT-measured.bytes,GEAR_HEADROOM_BYTES);
 assert.equal(MAX_SAVE_BYTES,250000);
 assert.equal(measured.encoded.deviceLabel,undefined);
 assert.equal(measured.encoded.baseRevision,undefined);
});

test('saving the campaign replaces the last-played time instead of keeping the first visit',async()=>{
 const storage=memoryStorage({[PLAYED_AT_KEY]:'2020-01-01T00:00:00.000Z'});
 const save=newSave(1793133000000);
 const guard=createDeviceSaveGuard(storage,'primalbound-independent-v2');
 const before=Date.now();
 assert.equal((await guard.write(save)).ok,true);
 const played=readDevicePlayedAt(storage);
 assert.notEqual(played,'2020-01-01T00:00:00.000Z');
 assert.ok(Date.parse(played)>=before);
 storage.setItem(PLAYED_AT_KEY,'2020-01-01T00:00:00.000Z');
 assert.equal(saveLocalAccountCopy(storage,'account-1',save),true);
 await import('../src/saveConflictSummary.js');
 await Promise.resolve();
 assert.notEqual(readDevicePlayedAt(storage),'2020-01-01T00:00:00.000Z');
 assert.equal(noteDevicePlayedAt(storage,new Date('2026-11-26T01:00:00.000Z')),true);
 assert.equal(readDevicePlayedAt(storage),'2026-11-26T01:00:00.000Z');
 noteDevicePlayedAt(storage,new Date('2026-11-26T02:00:00.000Z'));
 assert.equal(readDevicePlayedAt(storage),'2026-11-26T02:00:00.000Z');
});

test('a cloud save read names this device and the player view omits every device id',async()=>{
 const storage=memoryStorage();
 globalThis.localStorage=storage;
 const calls=[];
 const previous=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{
  calls.push({url,init});
  return {ok:true,status:200,json:async()=>{
   const id=init.headers['x-primalbound-device'];
   return {devices:publicDeviceList([
    {device_id:id,label:'Field tent',last_revision:2,last_synced_at:'2026-11-26T10:04:00.000Z',sync_state:'synced'},
    {device_id:'kitchen-tablet-0001',label:'Kitchen tablet',last_revision:2,last_synced_at:'2026-11-26T10:04:00.000Z',sync_state:'synced'}
   ],id)};
  }};
 };
 try{
  const {request}=await import('../src/cloudAccounts.js');
  const body=await request('/api/cloud-save');
  assert.equal(calls[0].init.method,'GET');
  const id=calls[0].init.headers['x-primalbound-device'];
  assert.equal(validDeviceId(id),true);
  assert.equal(cloudReadHeaders('/api/cloud-save','GET',storage)['x-primalbound-device'],id);
  assert.deepEqual(cloudReadHeaders('/api/auth/me','GET',storage),{});
  assert.equal(body.devices[0].thisDevice,true);
  assert.equal(body.devices[1].thisDevice,false);
  assert.equal(JSON.stringify(body.devices).includes(id),false);
  assert.equal(JSON.stringify(body.devices).includes('kitchen-tablet-0001'),false);
  await request('/api/auth/me');
  assert.equal(calls[1].init.headers['x-primalbound-device'],undefined);
 }finally{globalThis.fetch=previous;}
});

test('a matching stored revision cannot upload a different campaign',async()=>{
 const {uploadCurrentDevice}=await import('../src/cloudConflictClient.js');
 let called=false;
 const ctx={recovery:null,restorePhase:{current:'idle'},user:{id:'account-a'},save:{stage:12},syncChoice:()=>'continue',setError(message){ctx.error=message;},setOpen(){},request(){called=true;}};
 assert.equal(await uploadCurrentDevice(ctx),false);
 assert.equal(called,false);
 assert.match(ctx.error,/Choose which save/);
 ctx.syncChoice=()=>'choose';
 assert.equal(await uploadCurrentDevice(ctx),false);
 assert.equal(called,false);
 const storage={items:new Map(),getItem(key){return this.items.get(key)??null;},setItem(key,value){this.items.set(key,String(value));},removeItem(key){this.items.delete(key);}};
 storage.setItem(cloudBaseKey('account-a'),'4');
 storage.setItem(cloudBaseKey('account-b'),'9');
 assert.equal(clearCloudBase(storage,'account-a'),true);
 assert.equal(storage.getItem(cloudBaseKey('account-a')),null);
 assert.equal(storage.getItem(cloudBaseKey('account-b')),'9');
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:null,sameSave:false}),'choose');
});

test('a blocked device restore stays connected and a stale revision opens the conflict flow',async()=>{
 const blocked=cloudRestoreFailure(Object.assign(new Error('Recorded discoveries cannot be removed.'),{status:409,blocked:true,conflict:false}));
 assert.equal(blocked.disconnect,false);
 assert.equal(blocked.sync,'saved');
 assert.match(blocked.message,/discoveries/);
 const stale=cloudRestoreFailure(Object.assign(new Error('Cloud progress changed on another device. Reload before recovering.'),{status:409,blocked:false,conflict:true}));
 assert.equal(stale.disconnect,true);
 assert.equal(stale.sync,'error');
 assert.match(stale.message,/another device/);
 const calls=[];
 const previous=globalThis.fetch;
 globalThis.fetch=async()=>({ok:false,status:409,json:async()=>({error:'Recorded discoveries cannot be removed.',blocked:true,conflict:false})});
 try{
  const {request}=await import('../src/cloudAccounts.js');
  await assert.rejects(request('/api/cloud-save/restore',{method:'POST',body:{revision:2,restoreRevision:1}}),error=>{
   calls.push(error);
   return error.status===409&&error.blocked===true&&error.conflict===false&&cloudRestoreFailure(error).disconnect===false;
  });
 }finally{globalThis.fetch=previous;}
 assert.equal(calls.length,1);
 globalThis.fetch=async()=>({ok:false,status:409,json:async()=>({error:'Cloud progress changed on another device. Reload before recovering.',conflict:true,blocked:false})});
 try{
  const {request}=await import('../src/cloudAccounts.js');
  await assert.rejects(request('/api/cloud-save/restore',{method:'POST',body:{revision:2,restoreRevision:1}}),error=>error.status===409&&error.conflict===true&&error.blocked===false&&cloudRestoreFailure(error).disconnect===true);
 }finally{globalThis.fetch=previous;}
});

test('a signed-in resume loads recovery history before opening the account panel',()=>{
 const source=readFileSync(new URL('../src/cloudAccounts.js',import.meta.url),'utf8');
 const resume=source.slice(source.indexOf('await refreshRecord();'),source.indexOf('await refreshRecord();')+180);
 assert.match(resume,/await refreshHistory\(\)\.catch\(\(\)=>setHistory\(\[\]\)\);if\(!cancelled\)setOpen\(true\)/);
 assert.match(source,/setSync\(err\.blocked\?"saved":"error"\)/);
 assert.match(source,/if\(err\.status===409&&err\.conflict&&!err\.blocked\)/);
 const blocked=cloudRestoreFailure(Object.assign(new Error('kept'),{status:409,blocked:true,conflict:false}));
 assert.equal(blocked.disconnect,false);
 assert.equal(blocked.sync,'saved');
});

test('keep both still shows the archived copies for review and download while disconnected',async()=>{
 const {build}=await import('esbuild');
 const {createRequire}=await import('node:module');
 const {fileURLToPath}=await import('node:url');
 const React=(await import('react')).default;
 const {renderToStaticMarkup}=await import('react-dom/server');
 const storage=memoryStorage({[PLAYED_AT_KEY]:'2026-11-26T01:00:00.000Z'});
 globalThis.localStorage=storage;
 const built=await build({entryPoints:[fileURLToPath(new URL('../src/AccountPanel.jsx',import.meta.url))],bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',external:['react','react/jsx-runtime'],loader: {'.css': 'empty', '.webp': 'dataurl'}});
 const module={exports:{}};
 new Function('require','module','exports',built.outputFiles[0].text)(createRequire(import.meta.url),module,module.exports);
 const save=newSave(1793133000000);
 const cloud={availability:'available',open:true,user:{id:'account-1',username:'Dino'},connected:false,history:[{revision:3,archiveKind:'device',stage:12,bones:100,wins:0,version:37,savedAt:'2026-11-26T01:00:00.000Z'}],cloudRecord:null,decision:'link',devices:[],deviceLabel:'Field tent',error:'',temporary:false,localBackupWarning:'',deviceSaveConflict:false,deviceSaveWarning:'',recoveryWindowDays:null,choiceNotice:'',sync:'idle',lastSynced:null,setOpen(){},setError(){},setDeviceLabel(){},hasLocalAccountBackup(){return false;},refreshHistory(){},recoverRevision(){},downloadRevisionBackup(){},downloadCloudBackup(){},logout(){}};
 const html=renderToStaticMarkup(React.createElement(module.exports.default,{cloud,save,onExportDevice(){return 'device.json';}}));
 assert.match(html,/Recovery history/);
 assert.match(html,/Kept from a device/);
 assert.match(html,/Download revision 3/);
 assert.match(html,/Last played[\s\S]*AEST/);
 assert.equal(storage.getItem(PLAYED_AT_KEY),'2026-11-26T01:00:00.000Z');
 assert.match(html,/disabled=""[^>]*>RESTORE|RESTORE/);
 const restore=html.match(/<button[^>]*>RESTORE<\/button>/);
 assert.match(restore[0],/disabled/);
});
