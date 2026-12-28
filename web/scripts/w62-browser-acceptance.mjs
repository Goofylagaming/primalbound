// Production assets, disposable local guest saves only; no real accounts or writes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave} from '../src/game.js';
import {readStoredSave} from './lib/storedSave.mjs';
import {armOfflineJourney} from '../src/offlineJourney.js';
if(!process.env.PLAYWRIGHT_MODULE)throw Error('PLAYWRIGHT_MODULE is required.');
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin='http://127.0.0.1:4175',key='primalbound-independent-v2',evidence=new URL('../../evidence/',import.meta.url);
fs.mkdirSync(evidence,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4175','--strictPort'],{stdio:['ignore','pipe','pipe']});
let serverLog='';server.stdout.on('data',x=>serverLog+=x);server.stderr.on('data',x=>serverLog+=x);
const results=[];
const read=page=>readStoredSave(page,key);
// Device saves serialize through the Web Locks API; state commit is not disk completion.
const waitSaved=(page,expected)=>page.waitForFunction(({key,expected})=>{const s=JSON.parse(localStorage.getItem(key));return Object.entries(expected).every(([k,v])=>s?.[k]===v);},{key,expected});
const protectedFields=s=>Object.fromEntries(['stage','dinos','inventory','active','formation','bones','essence','shards','wins'].map(k=>[k,s[k]]));
const strong=()=>{const s=newSave(Date.now());s.dinos=s.dinos.map(d=>d.owned?{...d,atk:1e6,hp:1e6}:d);return s;};
async function expedition(page,settings=true){const menu=page.getByRole('button',{name:'Open navigation',exact:true});await menu.waitFor({state:'visible'});if(await menu.isVisible())await menu.click();await page.getByRole('button',{name:'Expedition',exact:true}).click();if(settings)await page.getByRole('button',{name:'Journey settings',exact:true}).click();}
async function check(browser,label,viewport,name,seed,run){
 const context=await browser.newContext({viewport});
 await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 if(seed)await context.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
 const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(15000);
 try{await page.goto(origin,{waitUntil:'domcontentloaded'});await run(page);assert.deepEqual(errors,[]);results.push({browser:label,test:name,ok:true});console.log('PASS '+label+' '+name);}
 catch(error){results.push({browser:label,test:name,ok:false,error:String(error)});const diagnostic=await page.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));return {inputs:[...document.querySelectorAll('input[aria-label]')].map(x=>[x.getAttribute('aria-label'),x.value]),limit:s?.journeyRunLimit,target:s?.journeyStopStage,loadout:s?.journeyLoadout};},key);fs.writeFileSync(new URL(label+'-'+name+'-error.txt',evidence),String(error.stack)+'\n'+JSON.stringify(diagnostic,null,2)+'\n'+(await page.locator('body').innerText()).slice(0,20000));await page.screenshot({path:new URL(label+'-'+name+'-failure.png',evidence).pathname,fullPage:true});throw error;}
 finally{await context.close();}
}
try{
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await delay(100);}assert.ok(ready,serverLog);
 for(const [label,type,viewport] of [['desktop',chromium,{width:1440,height:1000}],['mobile',webkit,{width:390,height:844}],['narrow-mobile',webkit,{width:320,height:720}]]){
  const browser=await type.launch();try{
   await check(browser,label,viewport,'profiles-and-save', {...newSave(Date.now()),autoAdvance:false,journeyStopStage:50},async page=>{
    await expedition(page);const before=await read(page);
    await page.getByLabel('Journey profile',{exact:true}).selectOption('safe');assert.deepEqual(protectedFields(await read(page)),protectedFields(before));
    await page.getByRole('button',{name:'Apply Journey profile',exact:true}).click();
    await page.getByText('Profile applied. Auto Advance, target stage, pack, Auto Equip and paid Growth settings were kept.',{exact:true}).waitFor();
    await waitSaved(page,{journeyPowerMargin:25,journeyRunLimit:10});
    let s=await read(page);assert.equal(s.autoAdvance,false);assert.equal(s.journeyPowerMargin,25);assert.equal(s.journeyRunLimit,10);assert.equal(s.journeyStopStage,50);assert.deepEqual(protectedFields(s),protectedFields(before));
    await page.getByLabel('Maximum fights per Journey',{exact:true}).fill('3');
    await page.getByLabel('Stop after clearing stage',{exact:true}).fill('20');
    assert.equal(await page.getByLabel('Maximum fights per Journey',{exact:true}).inputValue(),'3');
    await page.getByRole('button',{name:'Save Journey loadout',exact:true}).click();
    await page.getByText('Journey loadout saved without changing your pack.',{exact:true}).waitFor();
    await page.waitForFunction(k=>{const s=JSON.parse(localStorage.getItem(k));return s?.journeyLoadout?.journeyRunLimit===3&&s.journeyLoadout.journeyStopStage===20;},key);
    await page.getByLabel('Maximum fights per Journey',{exact:true}).fill('1');
    await waitSaved(page,{journeyRunLimit:1});
    await page.getByRole('button',{name:'Apply Journey loadout',exact:true}).click();
    await page.getByText('Journey loadout applied.',{exact:true}).waitFor();
    assert.equal(await page.getByLabel('Maximum fights per Journey',{exact:true}).inputValue(),'3');
    await waitSaved(page,{journeyRunLimit:3,journeyStopStage:20});
    assert.equal((await read(page)).journeyRunLimit,3);assert.deepEqual(protectedFields(await read(page)),protectedFields(before));
    const panel=page.getByRole('region',{name:'Auto Journey profiles and rules'}),box=await panel.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=viewport.width+1,'Journey panel overflows viewport');
    await panel.screenshot({path:new URL(label+'-journey-profiles.png',evidence).pathname});
    await page.reload({waitUntil:'domcontentloaded'});await expedition(page);assert.equal(await page.getByLabel('Maximum fights per Journey',{exact:true}).inputValue(),'3');assert.equal(await page.getByLabel('Stop after clearing stage',{exact:true}).inputValue(),'20');
   });
   const offline={...strong(),autoMode:'continuous',journeyRunLimit:1};const armed=armOfflineJourney(offline,Date.now()-120000);assert.equal(armed.ok,true,armed.reason);
   await check(browser,label,viewport,'offline-limit',armed.save,async page=>{
    await expedition(page);assert.equal(await page.getByRole('button',{name:'Apply Journey profile',exact:true}).isEnabled(),false);assert.equal(await page.getByLabel('Maximum fights per Journey',{exact:true}).isEnabled(),false);
    await page.getByRole('button',{name:'Resolve offline fights',exact:true}).click();
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).stage===2,key);
    const s=await read(page);assert.equal(s.wins,1);assert.equal(s.offlineJourney,undefined);
    assert.equal(await page.getByLabel('Maximum fights per Journey',{exact:true}).isEnabled(),true);
   });
   await check(browser,label,viewport,'online-limit',{...strong(),autoMode:'continuous',journeyRunLimit:2},async page=>{
    await expedition(page,false);await page.getByRole('button',{name:/ENTER AUTO BATTLE/}).click();
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).stage===3,key,{timeout:20000});
    await page.getByText('Auto Journey: Journey limit of 2 fights reached.',{exact:true}).waitFor();
    await page.waitForTimeout(2100);const s=await read(page);assert.equal(s.stage,3);assert.equal(s.wins,2);
   });
   await check(browser,label,viewport,'boss-briefing',{...newSave(Date.now()),stage:1000,autoAdvance:false},async page=>{
    await expedition(page,false);const before=protectedFields(await read(page));
    const panel=page.locator('details[aria-label="Boss tactics"]');await panel.locator('summary').click();
    assert.match(await panel.innerText(),/60% enemy Health down/);assert.match(await panel.innerText(),/25% enemy Health down/);assert.match(await panel.innerText(),/every 4 rounds/);
    const box=await panel.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=viewport.width+1,'Boss briefing overflows viewport');
    await panel.screenshot({path:new URL(label+'-boss-tactics.png',evidence).pathname});assert.deepEqual(protectedFields(await read(page)),before);
   });
  }finally{await browser.close();}
 }
 console.log('W62 / W63.1 browser acceptance passed: '+results.length+' cases.');
}finally{server.kill('SIGTERM');fs.writeFileSync(new URL('w62-browser-results.json',evidence),JSON.stringify(results,null,2));fs.writeFileSync(new URL('w62-preview.log',evidence),serverLog);}
