// Disposable local guest saves. No account requests, production data or paid actions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave} from '../src/game.js';
import {readStoredSave} from './lib/storedSave.mjs';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {PROGRESSION_GOALS} from '../src/progressionMilestones.js';
import {HABITATS} from '../src/sanctuaryHabitats.js';
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin='http://127.0.0.1:4178',key='primalbound-independent-v2',evidence=new URL('../../evidence/',import.meta.url);
fs.mkdirSync(evidence,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4178','--strictPort'],{stdio:['ignore','pipe','pipe']});
let log='';server.stdout.on('data',b=>log+=b);server.stderr.on('data',b=>log+=b);const results=[];
const read=page=>readStoredSave(page,key);
const protect=s=>Object.fromEntries(['stage','wins','dinos','inventory','active','formation','bones','essence','shards','hatchery','sanctuaryHabitats','speciesMastery'].map(k=>[k,s[k]]));
async function hub(page){
 const menu=page.getByRole('button',{name:'Open navigation',exact:true});
 await menu.waitFor({state:'visible'});
 if(await menu.isVisible())await menu.click();
 await page.getByRole('button',{name:'Expedition Journal',exact:true}).click();
 const section=page.getByLabel('Journal section',{exact:true});
 // isVisible returns immediately. Wait for this lazy screen to mount before
 // selecting its mobile dropdown or the desktop-only navigation button.
 await section.waitFor({state:'attached'});
 if(await section.isVisible())await section.selectOption('progression');
 else await page.getByRole('button',{name:'Legacy & Collections',exact:true}).click();
 const panel=page.getByRole('region',{name:'Legacy & Collections',exact:true});
 await panel.waitFor();return panel;
}
async function check(browser,label,viewport,name,seed,run){
 const context=await browser.newContext({viewport});let delayedJournalLoads=0;
 await context.route('**/*',async r=>{
  const url=new URL(r.request().url());
  if(url.origin!==origin)return r.abort();
  if(name==='old-save-and-planning'&&/\/assets\/ExpeditionJournal-[^/]+\.js$/.test(url.pathname)){
   delayedJournalLoads++;await delay(250);
  }
  return r.continue();
 });
 await context.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 try{await page.goto(origin,{waitUntil:'domcontentloaded'});const panel=await hub(page);await run(page,panel);assert.deepEqual(errors,[]);if(name==='old-save-and-planning')assert.ok(delayedJournalLoads>0,'The lazy Journal chunk must be delayed to exercise navigation readiness.');results.push({browser:label,test:name,ok:true,...(delayedJournalLoads?{delayedJournalLoads}:{})});console.log('PASS '+label+' '+name);}
 catch(error){results.push({browser:label,test:name,ok:false,error:String(error)});fs.writeFileSync(new URL(label+'-progression-'+name+'-failure.txt',evidence),String(error.stack)+'\n'+(await page.locator('body').innerText()).slice(0,20000));await page.screenshot({path:new URL(label+'-progression-'+name+'-failure.png',evidence).pathname,fullPage:true});throw error;}
 finally{await context.close();}
}
try{
 let ready=false;for(let n=0;n<100;n++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await delay(100);}assert.ok(ready,log);
 for(const [label,type,viewport] of [['desktop',chromium,{width:1440,height:1000}],['mobile',webkit,{width:390,height:844}],['narrow-mobile',webkit,{width:320,height:720}]]){
  const browser=await type.launch();try{
   const old=newSave(Date.now());old.version=30;
   await check(browser,label,viewport,'old-save-and-planning',old,async(page,panel)=>{
    const before=await read(page);assert.equal(before.version,SAVE_FORMAT_VERSION);assert.equal(await panel.getByRole('button',{name:'Claim ready progression rewards',exact:true}).isDisabled(),true);
    for(const name of ['Species Mastery','Habitats','Genetics','Collection','Legacy']){
     await panel.getByRole('button',{name,exact:true}).click();await panel.scrollIntoViewIfNeeded();const box=await panel.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=viewport.width+1,'Progression panel overflows viewport');assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Planning content overflows panel');
    }
    assert.deepEqual(protect(await read(page)),protect(before));await page.screenshot({path:new URL(label+'-progression-foundations.png',evidence).pathname,fullPage:false});
   });
   const rich=newSave(Date.now());rich.stage=2001;rich.wins=1000;rich.dinos.forEach(d=>d.owned=true);rich.speciesMastery={rex:250,tri:50,raptor:50};rich.habitatDecorations=[...HABITATS];rich.hatchery.totalHatched=20;rich.ancientRift={next:1,active:null,bestDepth:10};rich.dinos.push({...rich.dinos[0],id:'bred-browser',speciesId:'rex',generation:3,genes:['apex','apex'],parents:['rex','raptor'],hatchedAt:Date.now()});
   await check(browser,label,viewport,'claim-once-and-reload',rich,async(page,panel)=>{
    const before=await read(page),reward=PROGRESSION_GOALS.reduce((r,g)=>({bones:r.bones+g.reward.bones,essence:r.essence+g.reward.essence,shards:r.shards+g.reward.shards}),{bones:0,essence:0,shards:0});
    await panel.getByRole('button',{name:'Claim ready progression rewards',exact:true}).click();await page.waitForFunction(({key,ids})=>ids.every(id=>JSON.parse(localStorage.getItem(key)).journey.claimed.includes(id)),{key,ids:PROGRESSION_GOALS.map(g=>g.id)});
    const after=await read(page);for(const k of Object.keys(reward))assert.equal(after[k],before[k]+reward[k]);assert.deepEqual(after.inventory,before.inventory);assert.deepEqual(after.dinos,before.dinos);
    assert.equal(after.journey.claimed.filter(id=>PROGRESSION_GOALS.some(g=>g.id===id)).length,15);assert.equal(await panel.getByRole('button',{name:'Claim ready progression rewards',exact:true}).isDisabled(),true);
    await page.reload({waitUntil:'domcontentloaded'});const again=await hub(page);assert.equal(await again.getByRole('button',{name:'Claim ready progression rewards',exact:true}).isDisabled(),true);assert.equal((await read(page)).bones,after.bones);
   });
   const breeding=newSave(Date.now());breeding.bones=10000;breeding.idle.herbs=10;breeding.dinos.filter(d=>d.owned).forEach(d=>d.level=25);
   await check(browser,label,viewport,'exact-breeding-forecast',breeding,async(page,panel)=>{
    const before=await read(page);await panel.getByRole('button',{name:'Genetics',exact:true}).click();await panel.getByLabel('Adviser first parent',{exact:true}).selectOption('rex');await panel.getByLabel('Target offspring species',{exact:true}).selectOption('rex');await panel.getByLabel('Target inherited gene',{exact:true}).selectOption('apex');await panel.getByLabel('Target gene copies',{exact:true}).selectOption('2');await panel.getByText('50.00%',{exact:true}).waitFor();assert.match(await panel.innerText(),/Ready to breed under the current Hatchery rules/);assert.deepEqual(protect(await read(page)),protect(before));
   });
   await check(browser,label,viewport,'search-and-track',newSave(Date.now()),async(page,panel)=>{
    await panel.getByRole('button',{name:'Collection',exact:true}).click();await panel.getByLabel('Search progression species',{exact:true}).fill('Tyrannosaurus');assert.match(await panel.innerText(),/1 matching species/);await panel.getByLabel('Progression collection status',{exact:true}).selectOption('missing');assert.match(await panel.innerText(),/No species match/);
    await panel.getByRole('button',{name:'Legacy',exact:true}).click();await panel.getByRole('button',{name:'Track goal',exact:true}).first().click();await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).journey.pinned==='legacy-two-expeditions',key);
    await page.reload({waitUntil:'domcontentloaded'});const again=await hub(page);assert.equal(await again.getByRole('button',{name:'Unpin goal',exact:true}).count(),1);
   });
  }finally{await browser.close();}
 }
 console.log('W66–W70 browser acceptance passed: '+results.length+' cases.');
}finally{server.kill('SIGTERM');fs.writeFileSync(new URL('w66-w70-browser-results.json',evidence),JSON.stringify(results,null,2));fs.writeFileSync(new URL('w66-w70-preview.log',evidence),log);}
