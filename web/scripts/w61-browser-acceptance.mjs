// Exercises the real production assets with synthetic guest saves only.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave} from '../src/game.js';
import {readStoredSave} from './lib/storedSave.mjs';
import {reviewEquipmentBuild,applyEquipmentBuild} from '../src/equipmentBuilds.js';
import {armOfflineJourney} from '../src/offlineJourney.js';
import {beginRift} from '../src/ancientRift.js';

if(!process.env.PLAYWRIGHT_MODULE)throw Error('Set PLAYWRIGHT_MODULE to the isolated Playwright index.mjs.');
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const key='primalbound-independent-v2',origin='http://127.0.0.1:4173',crew=['tri','raptor','rex'];
const evidence=new URL('../../evidence/',import.meta.url);fs.mkdirSync(evidence,{recursive:true});
const preview=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:['ignore','pipe','pipe']});
let previewLog='';preview.stdout.on('data',b=>previewLog+=b);preview.stderr.on('data',b=>previewLog+=b);
const results=[];
function fixture(){
 const s=newSave(Date.now());
 const saved=applyEquipmentBuild(s,reviewEquipmentBuild(s,{kind:'save',slot:0,name:'Acceptance build',crew}));
 assert.equal(saved.ok,true,saved.reason);
 return {...saved.save,active:['rex'],formation:['rex'],inventory:{...saved.save.inventory,equipped:{rex:{},tri:{},raptor:{}}}};
}
async function readSave(page){return readStoredSave(page,key);}
async function armoury(page){
 const menu=page.getByRole('button',{name:'Open navigation',exact:true});
 // domcontentloaded returns before the phone shell paints. A visibility check
 // at that moment skips the menu and never reveals Armoury.
 await menu.waitFor({state:'visible'});
 if(await menu.isVisible())await menu.click();
 await page.getByRole('button',{name:'Armoury',exact:true}).click();
 await page.getByRole('button',{name:'Saved equipment builds',exact:true}).click();
 await page.getByRole('button',{name:'Manage equipment loadouts',exact:true}).click();
 await page.getByRole('button',{name:'Review saving displayed gear',exact:true}).waitFor();
}
async function session(browser,viewport,seed){
 const context=await browser.newContext({viewport});
 await context.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.origin===origin)return route.continue();
  return route.abort();
 });
 if(seed)await context.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 await page.goto(origin,{waitUntil:'domcontentloaded'});await armoury(page);
 return {context,page,errors};
}
async function check(browser,viewport,label,name,seed,action){
 const {context,page,errors}=await session(browser,viewport,seed);
 try{
  await action(page);
  assert.deepEqual(errors,[],'Unexpected browser exceptions');
  results.push({browser:label,test:name,ok:true});console.log('PASS '+label+' '+name);
 }catch(error){
  fs.writeFileSync(new URL(label+'-'+name+'-failure.txt',evidence),String(error.stack)+'\n'+(await page.locator('body').innerText()).slice(0,16000));
  await page.screenshot({path:new URL(label+'-'+name+'-failure.png',evidence).pathname,fullPage:true});
  results.push({browser:label,test:name,ok:false,error:String(error)});throw error;
 }finally{await context.close();}
}
try{
 let ready=false;
 for(let n=0;n<100;n++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await delay(100);}
 assert.ok(ready,'Preview did not start: '+previewLog);
 for(const [label,type,viewport] of [['desktop',chromium,{width:1440,height:1000}],['mobile',webkit,{width:390,height:844}]]){
  const browser=await type.launch();
  try{
   await check(browser,viewport,label,'fresh-save',null,async page=>{
    await page.getByRole('textbox',{name:'Equipment loadout name',exact:true}).fill('First battle build');
    await page.getByRole('button',{name:'Review saving displayed gear',exact:true}).click();
    await page.getByRole('button',{name:'Confirm saving equipment loadout',exact:true}).click();
    await page.getByText('Equipment loadout saved. Worn gear is unchanged.',{exact:true}).waitFor();
    const s=await readSave(page);assert.equal(s.equipmentBuilds.builds[0].name,'First battle build');
   });
   await check(browser,viewport,label,'activate-and-reload',fixture(),async page=>{
    const before=await readSave(page);
    await page.getByRole('button',{name:'Review applying loadout',exact:true}).click();
    await page.getByRole('button',{name:'Confirm applying equipment loadout',exact:true}).click();
    await page.getByText('Equipment loadout applied. Party membership is unchanged.',{exact:true}).waitFor();
    const gearOnly=await readSave(page);assert.deepEqual(gearOnly.active,['rex']);assert.deepEqual(gearOnly.formation,['rex']);
    await page.getByRole('button',{name:'Review gear + battle party',exact:true}).click();
    const review=page.getByRole('region',{name:'Equipment loadout review',exact:true});await review.waitFor();
    assert.match(await review.innerText(),/Frontline: Thorne/);
    const panel=page.getByRole('region',{name:'Saved equipment loadouts',exact:true});
    const bounds=await panel.boundingBox();assert.ok(bounds.x>=-1&&bounds.x+bounds.width<=viewport.width+1,'Loadout controls overflow viewport');
    await panel.screenshot({path:new URL(label+'-loadout-review.png',evidence).pathname});
    await page.getByRole('button',{name:'Confirm gear and battle-party switch',exact:true}).click();
    await page.getByText(/Battle build activated\. Saved equipment, crew and formation were applied together/).waitFor();
    const after=await readSave(page);assert.deepEqual(after.active,crew);assert.deepEqual(after.formation,crew);
    assert.deepEqual(after.inventory.items,before.inventory.items);assert.equal(after.bones,before.bones);
    assert.deepEqual(after.inventory.equipped,{rex:{fang:'starter-weapon'},tri:{hide:'starter-armor'},raptor:{relic:'starter-relic'}});
    await page.reload({waitUntil:'domcontentloaded'});await armoury(page);
    const reloaded=await readSave(page);assert.deepEqual(reloaded.active,crew);assert.deepEqual(reloaded.formation,crew);assert.deepEqual(reloaded.equipmentBuilds,before.equipmentBuilds);
   });
   await check(browser,viewport,label,'cancel-review',fixture(),async page=>{
    const before=await readSave(page);
    await page.getByRole('button',{name:'Review gear + battle party',exact:true}).click();
    await page.getByRole('button',{name:'Cancel equipment review',exact:true}).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('region',{name:'Equipment loadout review',exact:true}).waitFor({state:'hidden'});
    const after=await readSave(page);assert.deepEqual(after.active,before.active);assert.deepEqual(after.inventory,before.inventory);
   });
   const offline=fixture();offline.autoAdvance=true;
   const armed=armOfflineJourney(offline,Date.now());assert.equal(armed.ok,true,armed.reason);
   await check(browser,viewport,label,'offline-lock',armed.save,async page=>{
    const before=await readSave(page);
    await page.getByRole('button',{name:'Review gear + battle party',exact:true}).click();
    await page.getByText('Resolve or cancel the prepared Offline Journey before changing equipment or battle builds.',{exact:true}).waitFor();
    const after=await readSave(page);assert.deepEqual(after.offlineJourney,before.offlineJourney);assert.deepEqual(after.active,before.active);assert.deepEqual(after.inventory,before.inventory);
   });
   const rift=fixture();rift.stage=10001;rift.active=[...crew];rift.formation=[...crew];
   const started=beginRift(rift,Date.now(),123);assert.equal(started.ok,true,started.reason);
   await check(browser,viewport,label,'rift-lock',started.save,async page=>{
    const before=await readSave(page);
    await page.getByRole('button',{name:'Review gear + battle party',exact:true}).click();
    await page.getByText('Bank or finish this crew’s Ancient Rift run before changing equipment or battle builds.',{exact:true}).waitFor();
    const after=await readSave(page);assert.deepEqual(after.ancientRift,before.ancientRift);assert.deepEqual(after.inventory,before.inventory);
   });
  }finally{await browser.close();}
 }
 console.log('W61 browser acceptance passed: '+results.length+' cases.');
}finally{
 preview.kill('SIGTERM');fs.writeFileSync(new URL('browser-results.json',evidence),JSON.stringify(results,null,2)+'\n');
 fs.writeFileSync(new URL('preview.log',evidence),previewLog);
}
