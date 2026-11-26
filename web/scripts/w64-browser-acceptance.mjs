// Real production assets with disposable synthetic guest saves; no account writes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave} from '../src/game.js';
import {readStoredSave} from './lib/storedSave.mjs';
import {armOfflineJourney} from '../src/offlineJourney.js';
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin='http://127.0.0.1:4176',key='primalbound-independent-v2',evidence=new URL('../../evidence/',import.meta.url);
fs.mkdirSync(evidence,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4176','--strictPort'],{stdio:['ignore','pipe','pipe']});
let log='';server.stdout.on('data',x=>log+=x);server.stderr.on('data',x=>log+=x);
const results=[];
function fixture(){const s=newSave(Date.now());s.stage=1002;s.bones=100000;s.idle.stones=1000;
 s.inventory.items.push(...[['target','set-twinfang-2-fang',2],['spare','set-twinfang-2-fang',1],['reforge','set-ironhide-2-fang',1],['common','bone-claws',1],['reserved','bone-claws',1],['locked','old-amber',1]].map(([uid,baseId,level])=>({uid,baseId,level,obtainedAt:Date.now(),...(uid==='locked'?{locked:true}:{})})));
 s.equipmentBuilds={version:1,builds:[{slot:0,name:'Protected spare',crew:['rex'],gear:[{fang:'reserved'}]}]};return s;}
const read=page=>readStoredSave(page,key);
const protectedFields=s=>Object.fromEntries(['stage','dinos','active','formation','essence','shards','wins','equipmentBuilds'].map(k=>[k,s[k]]));
async function forge(page){const menu=page.getByRole('button',{name:'Open navigation',exact:true});await menu.click();await page.getByRole('button',{name:'Armoury',exact:true}).click();await page.getByRole('button',{name:'Gear Forge',exact:true}).click();await page.getByRole('region',{name:'Gear Forge',exact:true}).waitFor();}
async function confirm(page,destructive=false){if(destructive)await page.getByLabel('I understand the listed item changes are permanent.',{exact:true}).check();await page.getByRole('button',{name:'Confirm forge changes',exact:true}).click();await page.getByText('Forge complete. The reviewed changes were applied.',{exact:true}).waitFor();}
const waitItem=async(page,uid,level,baseId)=>{const start=Date.now();while(Date.now()-start<15000){const item=(await read(page)).inventory.items.find(x=>x.uid===uid);if(item?.level===level&&(!baseId||item.baseId===baseId))return;await delay(100);}throw Error(uid+' did not reach level '+level);};
const waitItem=async(page,uid,level,baseId)=>{
 const start=Date.now();
 while(Date.now()-start<15000){
  const item=(await read(page)).inventory.items.find(x=>x.uid===uid);
  if(item?.level===level&&(!baseId||item.baseId===baseId))return;
  await delay(100);
 }
 throw Error(uid+' did not reach level '+level);
};
async function check(browser,label,viewport,name,seed,run){
 const context=await browser.newContext({viewport});await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await context.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 try{await page.goto(origin,{waitUntil:'domcontentloaded'});await forge(page);await run(page);assert.deepEqual(errors,[]);results.push({browser:label,test:name,ok:true});console.log('PASS '+label+' '+name);}
 catch(error){results.push({browser:label,test:name,ok:false,error:String(error)});fs.writeFileSync(new URL(label+'-forge-'+name+'-error.txt',evidence),String(error.stack)+'\n'+(await page.locator('body').innerText()).slice(0,24000));await page.screenshot({path:new URL(label+'-forge-'+name+'-failure.png',evidence).pathname,fullPage:true});throw error;}
 finally{await context.close();}
}
try{
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await delay(100);}assert.ok(ready,log);
 for(const [label,type,viewport] of [['desktop',chromium,{width:1440,height:1000}],['mobile',process.env.W64_CHROMIUM_ONLY?chromium:webkit,{width:390,height:844}],['narrow-mobile',process.env.W64_CHROMIUM_ONLY?chromium:webkit,{width:320,height:720}]]){
  const browser=await type.launch(process.env.PW_CHROMIUM_PATH?{executablePath:process.env.PW_CHROMIUM_PATH,args:['--no-sandbox']}:{ });
  try{
   await check(browser,label,viewport,'upgrade-preview-cancel-reload',fixture(),async page=>{
    const before=await read(page);await page.getByLabel('Forge equipment',{exact:true}).selectOption('starter-weapon');await page.getByLabel('Forge target level',{exact:true}).selectOption('5');
    await page.getByRole('button',{name:'Review forge changes',exact:true}).click();const review=page.getByRole('region',{name:'Forge review',exact:true});assert.match(await review.innerText(),/Cost: 1,200 Bones · 30 Stone/);
    assert.match(await review.innerText(),/8 Attack · 0 Health → 14 Attack · 0 Health/);
    assert.deepEqual((await read(page)).inventory,before.inventory);assert.equal((await read(page)).bones,before.bones);
    const panel=page.getByRole('region',{name:'Gear Forge',exact:true}),box=await panel.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=viewport.width+1,'Forge overflows viewport');
    await panel.screenshot({path:new URL(label+'-gear-forge.png',evidence).pathname});
    await page.getByRole('button',{name:'Cancel forge review',exact:true}).click();assert.equal(await review.count(),0);
    await page.getByRole('button',{name:'Review forge changes',exact:true}).click();await confirm(page);await waitItem(page,'starter-weapon',5);
    const after=await read(page);assert.equal(after.bones,before.bones-1200);assert.equal(after.idle.stones,before.idle.stones-30);assert.deepEqual(protectedFields(after),protectedFields(before));
    await page.reload({waitUntil:'domcontentloaded'});await forge(page);await page.getByLabel('Forge equipment',{exact:true}).selectOption('starter-weapon');assert.equal(await page.getByLabel('Forge target level',{exact:true}).inputValue(),'6');
   });
   await check(browser,label,viewport,'duplicate-upgrade',fixture(),async page=>{
    const before=await read(page);await page.getByRole('button',{name:'Use duplicate',exact:true}).click();await page.getByLabel('Forge equipment',{exact:true}).selectOption('target');await page.getByLabel('Forge duplicate',{exact:true}).selectOption('spare');await page.getByRole('button',{name:'Review forge changes',exact:true}).click();
    const review=page.getByRole('region',{name:'Forge review',exact:true});assert.match(await review.innerText(),/Cost: 240 Bones · 0 Stone/);assert.match(await review.innerText(),/Permanently consumed/);assert.equal(await page.getByRole('button',{name:'Confirm forge changes',exact:true}).isEnabled(),false);
    await confirm(page,true);await waitItem(page,'target',3);const after=await read(page);assert.equal(after.inventory.items.some(i=>i.uid==='spare'),false);assert.equal(after.bones,before.bones-240);assert.equal(after.idle.stones,before.idle.stones);
   });
   await check(browser,label,viewport,'deterministic-reforge',fixture(),async page=>{
    const before=await read(page);await page.getByRole('button',{name:'Reforge set slot',exact:true}).click();await page.getByLabel('Forge equipment',{exact:true}).selectOption('reforge');await page.getByLabel('Reforge slot',{exact:true}).selectOption('hide');await page.getByRole('button',{name:'Review forge changes',exact:true}).click();
    assert.match(await page.getByRole('region',{name:'Forge review',exact:true}).innerText(),/Ironhide Carapace/);await confirm(page,true);await waitItem(page,'reforge',1,'set-ironhide-2-hide');const after=await read(page);assert.equal(after.inventory.items.length,before.inventory.items.length);assert.equal(after.bones,before.bones-1200);assert.equal(after.idle.stones,before.idle.stones-30);
    await page.reload({waitUntil:'domcontentloaded'});await forge(page);await waitItem(page,'reforge',1,'set-ironhide-2-hide');
   });
   await check(browser,label,viewport,'protected-salvage',fixture(),async page=>{
    const before=await read(page);await page.getByRole('button',{name:'Salvage spares',exact:true}).click();
    for(const id of ['starter-weapon','reserved','locked'])assert.equal(await page.getByLabel('Salvage '+id,{exact:true}).isEnabled(),false);
    await page.getByRole('button',{name:'Select safe Common spares',exact:true}).click();assert.equal(await page.getByLabel('Salvage common',{exact:true}).isChecked(),true);assert.equal(await page.getByLabel('Salvage reserved',{exact:true}).isChecked(),false);
    await page.getByRole('button',{name:'Review forge changes',exact:true}).click();assert.match(await page.getByRole('region',{name:'Forge review',exact:true}).innerText(),/Receive: 45 Bones · 2 Stone/);await confirm(page,true);
    const salvageStart=Date.now();while((await read(page)).inventory.items.some(i=>i.uid==='common')){if(Date.now()-salvageStart>15000)throw Error('The common spare was not salvaged.');await delay(100);}const after=await read(page);assert.equal(after.bones,before.bones+45);assert.equal(after.idle.stones,before.idle.stones+2);assert.deepEqual(after.equipmentBuilds,before.equipmentBuilds);
   });
   await check(browser,label,viewport,'insufficient-resources',{...fixture(),bones:0},async page=>{
    const before=await read(page);await page.getByLabel('Forge equipment',{exact:true}).selectOption('starter-weapon');await page.getByLabel('Forge target level',{exact:true}).selectOption('5');await page.getByRole('button',{name:'Review forge changes',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Confirm forge changes',exact:true}).isEnabled(),false);assert.match(await page.getByRole('alert').innerText(),/Requires 1200 Bones/);assert.deepEqual((await read(page)).inventory,before.inventory);
   });
   const s=fixture();s.autoAdvance=true;const armed=armOfflineJourney(s,Date.now());assert.equal(armed.ok,true,armed.reason);
   await check(browser,label,viewport,'offline-lock',armed.save,async page=>{assert.equal(await page.getByRole('button',{name:'Review forge changes',exact:true}).isEnabled(),false);assert.equal(await page.getByLabel('Forge equipment',{exact:true}).isEnabled(),false);assert.ok((await read(page)).offlineJourney);});
  }finally{await browser.close();}
 }
 console.log('W64 Gear Forge browser acceptance passed: '+results.length+' cases.');
}finally{server.kill('SIGTERM');fs.writeFileSync(new URL('w64-browser-results.json',evidence),JSON.stringify(results,null,2));fs.writeFileSync(new URL('w64-preview.log',evidence),log);}
