// Disposable local guest saves only. No accounts, remote writes or paid actions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave} from '../src/game.js';
import {readStoredSave} from './lib/storedSave.mjs';
import {armOfflineJourney} from '../src/offlineJourney.js';
import {reviewDifficultyBattle} from '../src/difficultyLadder.js';
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin='http://127.0.0.1:4177',key='primalbound-independent-v2',evidence=new URL('../../evidence/',import.meta.url);
fs.mkdirSync(evidence,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4177','--strictPort'],{stdio:['ignore','pipe','pipe']});
let log='';server.stdout.on('data',b=>log+=b);server.stderr.on('data',b=>log+=b);const results=[];
const read=page=>readStoredSave(page,key);
const protect=s=>Object.fromEntries(['stage','wins','dinos','inventory','active','formation','shards','equipmentBuilds','daily','weekly','journeyRunLimit'].map(k=>[k,s[k]]));
function strong(){const s=newSave(Date.now());s.stage=11;s.autoMode='continuous';s.journeyRunLimit=2;s.dinos.forEach(d=>{if(d.owned){d.atk=1e6;d.hp=1e6;}});return s;}
async function ladder(page){const menu=page.getByRole('button',{name:'Open navigation',exact:true});await menu.waitFor({state:'visible'});if(await menu.isVisible())await menu.click();await page.getByRole('button',{name:'Expedition',exact:true}).click();await page.getByRole('button',{name:'Difficulty Ladder',exact:true}).click();await page.getByRole('region',{name:'Difficulty Ladder',exact:true}).waitFor();}
const mode=(page,id)=>page.getByRole('group',{name:'Choose ladder difficulty',exact:true}).getByRole('button',{name:new RegExp('^'+id)}).click();
async function fight(page,id){await page.getByRole('button',{name:'Review '+id+' battle',exact:true}).click();await page.getByRole('button',{name:'Confirm '+id+' battle',exact:true}).click();await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'RETURN TO DIFFICULTY LADDER',exact:false}).waitFor({timeout:20000});}
async function check(browser,label,viewport,name,seed,run){
 const context=await browser.newContext({viewport});await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await context.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 try{await page.goto(origin,{waitUntil:'domcontentloaded'});await ladder(page);await run(page);assert.deepEqual(errors,[]);results.push({browser:label,test:name,ok:true});console.log('PASS '+label+' '+name);}
 catch(error){results.push({browser:label,test:name,ok:false,error:String(error)});fs.writeFileSync(new URL(label+'-ladder-'+name+'-failure.txt',evidence),String(error.stack)+'\n'+(await page.locator('body').innerText()).slice(0,20000));await page.screenshot({path:new URL(label+'-ladder-'+name+'-failure.png',evidence).pathname,fullPage:true});throw error;}
 finally{await context.close();}
}
try{
 let ready=false;for(let n=0;n<100;n++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await delay(100);}assert.ok(ready,log);
 for(const [label,type,viewport] of [['desktop',chromium,{width:1440,height:1000}],['mobile',process.env.W65_CHROMIUM_ONLY?chromium:webkit,{width:390,height:844}],['narrow-mobile',process.env.W65_CHROMIUM_ONLY?chromium:webkit,{width:320,height:720}]]){
  const browser=await type.launch(process.env.PW_CHROMIUM_PATH?{executablePath:process.env.PW_CHROMIUM_PATH,args:['--no-sandbox']}:{ });
  try{
   await check(browser,label,viewport,'old-save-and-unlocks',newSave(Date.now()),async page=>{
    const before=await read(page);assert.match(await page.getByRole('region',{name:'Difficulty Ladder',exact:true}).innerText(),/Clear Normal stage 1 first/);
    await mode(page,'Apex');assert.match(await page.getByRole('region',{name:'Difficulty Ladder',exact:true}).innerText(),/Clear Veteran stage 1 first/);
    await mode(page,'Normal');assert.deepEqual(protect(await read(page)),protect(before));assert.equal((await read(page)).difficultyLadder,undefined);
    await page.getByRole('button',{name:'Open Normal campaign',exact:true}).click();assert.equal(await page.getByRole('button',{name:/ENTER AUTO BATTLE/}).isVisible(),true);
   });
   await check(browser,label,viewport,'preview-and-cancel',strong(),async page=>{
    const before=await read(page),p=reviewDifficultyBattle(before,{id:'veteran',stage:1});assert.equal(p.ok,true,p.reason);
    await page.getByRole('button',{name:'Review Veteran battle',exact:true}).click();const review=page.getByRole('region',{name:'Difficulty battle review',exact:true});
    assert.match(await review.innerText(),new RegExp(p.review.reward.bones+' Bones and '+p.review.reward.essence+' Prime'));
    const panel=page.getByRole('region',{name:'Difficulty Ladder',exact:true}),box=await panel.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=viewport.width+1,'Ladder panel overflows viewport');
    // Viewport screenshot avoids moving a sticky HUD over an element capture.
    await review.scrollIntoViewIfNeeded();await page.screenshot({path:new URL(label+'-difficulty-ladder.png',evidence).pathname,fullPage:false});
    await page.getByRole('button',{name:'Cancel ladder review',exact:true}).click();assert.equal(await review.count(),0);
    assert.equal((await read(page)).bones,before.bones);assert.deepEqual(protect(await read(page)),protect(before));
    await page.getByLabel('Ladder stage',{exact:true}).fill('2');assert.match(await panel.innerText(),/Clear the previous Veteran stage first/);
   });
   await check(browser,label,viewport,'first-clears-replay-reload',strong(),async page=>{
    const before=await read(page),vr=reviewDifficultyBattle(before,{id:'veteran',stage:1}).review.reward;
    await fight(page,'Veteran');await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).difficultyLadder?.veteran===1,key);
    await page.waitForTimeout(2100);let s=await read(page);assert.equal(s.stage,before.stage);assert.equal(s.wins,before.wins);assert.equal(s.bones,before.bones+vr.bones);assert.deepEqual(protect(s),protect(before));
    await page.getByRole('button',{name:/RETURN TO DIFFICULTY LADDER/}).click();await mode(page,'Apex');const ar=reviewDifficultyBattle(s,{id:'apex',stage:1}).review.reward;
    await fight(page,'Apex');await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).difficultyLadder?.apex===1,key);
    s=await read(page);assert.equal(s.bones,before.bones+vr.bones+ar.bones);assert.deepEqual(protect(s),protect(before));
    await page.getByRole('button',{name:/RETURN TO DIFFICULTY LADDER/}).click();await page.getByLabel('Ladder stage',{exact:true}).fill('1');
    await fight(page,'Apex');await page.getByText('LADDER PRACTICE COMPLETE',{exact:true}).waitFor();assert.equal((await read(page)).bones,s.bones);
    await page.getByRole('button',{name:/RETURN TO DIFFICULTY LADDER/}).click();await page.reload({waitUntil:'domcontentloaded'});await ladder(page);
    assert.deepEqual((await read(page)).difficultyLadder,{version:1,veteran:1,apex:1});assert.deepEqual(protect(await read(page)),protect(before));
   });
   const weak=newSave(Date.now());weak.stage=11;weak.difficultyLadder={version:1,veteran:10,apex:9};
   await check(browser,label,viewport,'defeat-preserves-progress',weak,async page=>{await mode(page,'Apex');const before=await read(page);await fight(page,'Apex');await page.getByText('LADDER ATTEMPT ENDED',{exact:true}).waitFor();assert.deepEqual((await read(page)).difficultyLadder,before.difficultyLadder);assert.equal((await read(page)).bones,before.bones);assert.deepEqual(protect(await read(page)),protect(before));});
   const pending=armOfflineJourney(strong(),Date.now());assert.equal(pending.ok,true,pending.reason);
   await check(browser,label,viewport,'prepared-offline-lock',pending.save,async page=>{const before=await read(page);assert.match(await page.getByRole('region',{name:'Difficulty Ladder',exact:true}).innerText(),/Resolve or cancel the prepared Offline Journey/);assert.equal(await page.getByRole('button',{name:'Review Veteran battle',exact:true}).count(),0);assert.deepEqual((await read(page)).offlineJourney,before.offlineJourney);assert.deepEqual(protect(await read(page)),protect(before));});
   const complete=strong();complete.stage=10001;complete.difficultyLadder={version:1,veteran:10000,apex:10000};
   await check(browser,label,viewport,'complete-ladder-boundary',complete,async page=>{assert.match(await page.getByRole('region',{name:'Difficulty Ladder',exact:true}).innerText(),/Ladder complete/);assert.equal(await page.getByLabel('Ladder stage',{exact:true}).inputValue(),'10000');await mode(page,'Apex');assert.match(await page.getByRole('region',{name:'Ladder stage preview',exact:true}).innerText(),/Practice replay/);assert.equal((await read(page)).bones,complete.bones);});
  }finally{await browser.close();}
 }
 console.log('W65 Difficulty Ladder browser acceptance passed: '+results.length+' cases.');
}finally{server.kill('SIGTERM');fs.writeFileSync(new URL('w65-browser-results.json',evidence),JSON.stringify(results,null,2));fs.writeFileSync(new URL('w65-preview.log',evidence),log);}
