import {SAVE_FORMAT_VERSION as CURRENT_FORMAT} from '../src/saveVersion.js';
// Isolated disposable guest state only. No accounts, production writes or publication.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave} from '../src/game.js';
import {readStoredSave} from './lib/storedSave.mjs';
import {PROGRESSION_GOAL_IDS} from '../src/progressionPerkState.js';
import {sequenceGenome} from '../src/recessiveGenetics.js';
import {armOfflineJourney} from '../src/offlineJourney.js';
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin='http://127.0.0.1:4179',key='primalbound-independent-v2',evidence=new URL('../../evidence/',import.meta.url);
fs.mkdirSync(evidence,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4179','--strictPort'],{stdio:['ignore','pipe','pipe']});
let log='';server.stdout.on('data',b=>log+=b);server.stderr.on('data',b=>log+=b);const results=[];
const read=page=>readStoredSave(page,key);
const funds=s=>({bones:s.bones,essence:s.essence,shards:s.shards,idle:s.idle});
const owned=s=>s.dinos.filter(d=>d.owned);
function funded(){const s=newSave(Date.now());s.journey.earned=[...PROGRESSION_GOAL_IDS];s.speciesMastery={rex:250,tri:250,raptor:250};s.bones=100000;s.idle.herbs=100;s.idle.stones=1000;owned(s).forEach(d=>d.level=25);return s;}
async function navigate(page,name){const menu=page.getByRole('button',{name:'Open navigation',exact:true});await menu.waitFor({state:'visible'});if(await menu.isVisible())await menu.click();await page.getByRole('button',{name,exact:true}).click();}
async function hub(page){await navigate(page,'Expedition Journal');const select=page.getByLabel('Journal section',{exact:true});await select.waitFor({state:'attached'});if(await select.isVisible())await select.selectOption('progression');else await page.getByRole('button',{name:'Legacy & Collections',exact:true}).click();const panel=page.getByRole('region',{name:'Legacy & Collections',exact:true});await panel.waitFor();await panel.getByRole('region',{name:'Progression investments',exact:true}).waitFor();return panel;}
const section=async(panel,name)=>{await panel.getByRole('button',{name,exact:true}).click();await panel.getByRole('region',{name:'Progression investments',exact:true}).waitFor();};
const confirm=panel=>panel.getByRole('button',{name:'Confirm progression change',exact:true}).click();
async function changed(page,check){await page.waitForFunction(({key,source})=>Function('s','return ('+source+')(s)')(JSON.parse(localStorage.getItem(key))),{key,source:check.toString()});}
async function check(browser,label,viewport,name,seed,run){
 const context=await browser.newContext({viewport});await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await context.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 try{await page.goto(origin,{waitUntil:'domcontentloaded'});const panel=await hub(page);await run(page,panel);assert.deepEqual(errors,[]);results.push({browser:label,test:name,ok:true});console.log('PASS '+label+' '+name);}
 catch(error){results.push({browser:label,test:name,ok:false,error:String(error)});fs.writeFileSync(new URL(label+'-completion-'+name+'-failure.txt',evidence),String(error.stack)+'\n'+(await page.locator('body').innerText()).slice(0,25000));await page.screenshot({path:new URL(label+'-completion-'+name+'-failure.png',evidence).pathname,fullPage:true});throw error;}
 finally{await context.close();}
}
try{
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await delay(100);}assert.ok(ready,log);
 const mobileType=process.env.PB_LOCAL_CHROMIUM_ONLY?chromium:webkit;
 for(const [name,type,viewport] of [['desktop',chromium,{width:1440,height:1000}],['mobile',mobileType,{width:390,height:844}],['narrow-mobile',mobileType,{width:320,height:720}]]){
  const label=name+(process.env.PB_LOCAL_CHROMIUM_ONLY?'-chromium-local':'');
  const browser=await type.launch(process.env.PW_CHROMIUM_PATH?{executablePath:process.env.PW_CHROMIUM_PATH,args:['--no-sandbox']}:{});
  try{
   const old=newSave(Date.now());old.version=31;
   await check(browser,label,viewport,'old-save-and-no-free-investment',old,async(page,panel)=>{
    const s=await read(page);assert.equal(s.version,CURRENT_FORMAT);assert.equal(s.progressionPerks,undefined);assert.equal(await panel.getByRole('button',{name:'Invest in Expedition Ferocity',exact:true}).isDisabled(),true);assert.equal(s.bones,old.bones);
    for(const tab of ['Species Mastery','Habitats','Genetics','Legacy']){await section(panel,tab);const box=await panel.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=viewport.width+1,'Investments overflow viewport');assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Investment content overflows panel');}
    assert.ok((await read(page)).dinos.every(d=>d.recessiveGenome===undefined));
   });
   await check(browser,label,viewport,'legacy-cancel-spend-respec',funded(),async(page,panel)=>{
    const before=await read(page);await panel.getByRole('button',{name:'Invest in Expedition Ferocity',exact:true}).click();await panel.getByRole('region',{name:'Progression change review',exact:true}).waitFor();await panel.getByRole('button',{name:'Cancel progression change',exact:true}).click();assert.equal((await read(page)).progressionPerks,undefined);
    await panel.getByRole('button',{name:'Invest in Expedition Ferocity',exact:true}).click();await confirm(panel);await changed(page,s=>s.progressionPerks?.legacy?.[0]===1);assert.deepEqual(funds(await read(page)),funds(before));
    await page.reload({waitUntil:'domcontentloaded'});const again=await hub(page);await again.getByRole('button',{name:'Review Legacy respec',exact:true}).click();await confirm(again);await changed(page,s=>s.progressionPerks?.legacy?.every(n=>n===0));assert.equal((await read(page)).journey.earned.filter(id=>PROGRESSION_GOAL_IDS.includes(id)).length,15);
   });
   await check(browser,label,viewport,'mastery-prerequisites-and-persistence',funded(),async(page,panel)=>{
    await section(panel,'Species Mastery');await panel.getByLabel('Mastery tree species',{exact:true}).selectOption('rex');assert.equal(await panel.getByRole('button',{name:'Learn Pursuit',exact:true}).isDisabled(),true);
    for(const node of ['Predator','Pursuit','Apex Focus']){await panel.getByRole('button',{name:'Learn '+node,exact:true}).click();await confirm(panel);await panel.getByRole('button',{name:'Learn '+node,exact:true}).isDisabled();}
    await changed(page,s=>s.progressionPerks?.species?.rex===7);await page.reload({waitUntil:'domcontentloaded'});const again=await hub(page);await section(again,'Species Mastery');assert.match(await again.innerText(),/\+9% Attack/);await again.getByRole('button',{name:'Review species mastery respec',exact:true}).click();await confirm(again);await changed(page,s=>s.progressionPerks?.species?.rex===undefined);assert.equal((await read(page)).speciesMastery.rex,250);
   });
   const sanctuary=funded();sanctuary.active=['tri'];sanctuary.formation=['tri'];sanctuary.dinos.find(d=>d.id==='stego').owned=true;sanctuary.sanctuaryHabitats={rex:'Forest',raptor:'Forest',stego:'Forest'};
   await check(browser,label,viewport,'habitat-quote-and-single-purchase',sanctuary,async(page,panel)=>{
    const before=await read(page);await section(panel,'Habitats');await panel.getByRole('button',{name:'Upgrade Forest',exact:true}).click();assert.match(await panel.getByRole('region',{name:'Progression change review'}).innerText(),/2,000 Bones/);
    await confirm(panel);await changed(page,s=>s.progressionPerks?.habitats?.[0]===1);const s=await read(page);assert.equal(s.bones,before.bones-2000);assert.equal(s.idle.stones,before.idle.stones-10);assert.deepEqual(s.dinos,before.dinos);assert.match(await panel.innerText(),/1% shorter new-egg incubation/);
    await page.screenshot({path:new URL(label+'-habitat-upgrades.png',evidence).pathname,fullPage:false});
   });
   await check(browser,label,viewport,'sequencing-without-reroll',funded(),async(page,panel)=>{
    const before=await read(page),expected=sequenceGenome(before.dinos.find(d=>d.id==='rex'));await section(panel,'Genetics');await panel.getByLabel('Genome companion',{exact:true}).selectOption('rex');await panel.getByRole('button',{name:'Review genome sequencing',exact:true}).click();await confirm(panel);await changed(page,s=>Array.isArray(s.dinos.find(d=>d.id==='rex').recessiveGenome));const s=await read(page);assert.deepEqual(s.dinos.find(d=>d.id==='rex').recessiveGenome,expected);assert.deepEqual(funds(s),funds(before));assert.equal(await panel.getByRole('button',{name:'Review genome sequencing',exact:true}).isDisabled(),true);
    await page.reload({waitUntil:'domcontentloaded'});const again=await hub(page);await section(again,'Genetics');assert.equal(await again.getByRole('button',{name:'Review genome sequencing',exact:true}).isDisabled(),true);assert.deepEqual((await read(page)).dinos.find(d=>d.id==='rex').recessiveGenome,expected);
   });
   const carriers=funded();carriers.dinos.find(d=>d.id==='rex').recessiveGenome=[1,1];carriers.dinos.find(d=>d.id==='raptor').recessiveGenome=[1,1];
   await check(browser,label,viewport,'recessive-target-adviser',carriers,async(page,panel)=>{
    await section(panel,'Genetics');const before=await read(page);await panel.getByLabel('Adviser first parent',{exact:true}).selectOption('rex');await panel.getByLabel('Target offspring species',{exact:true}).selectOption('rex');await panel.getByLabel('Target inherited gene',{exact:true}).selectOption('apex');await panel.getByLabel('Target gene copies',{exact:true}).selectOption('2');await panel.getByLabel('Target recessive trait',{exact:true}).selectOption('keen');await panel.getByText('12.50%',{exact:true}).waitFor();assert.deepEqual(funds(await read(page)),funds(before));assert.deepEqual((await read(page)).hatchery,before.hatchery);
   });
   const pending=armOfflineJourney(funded(),Date.now());assert.equal(pending.ok,true,pending.reason);
   await check(browser,label,viewport,'prepared-offline-blocks-investments',pending.save,async(page,panel)=>{
    const before=await read(page);assert.match(await panel.innerText(),/Resolve or cancel the prepared Offline Journey/);assert.equal(await panel.getByRole('button',{name:'Invest in Expedition Ferocity',exact:true}).isDisabled(),true);await section(panel,'Species Mastery');assert.equal(await panel.getByRole('button',{name:'Learn Predator',exact:true}).isDisabled(),true);await section(panel,'Genetics');assert.equal(await panel.getByRole('button',{name:'Review genome sequencing',exact:true}).isDisabled(),true);assert.deepEqual((await read(page)).offlineJourney,before.offlineJourney);assert.equal((await read(page)).progressionPerks,undefined);
   });
  }finally{await browser.close();}
 }
 console.log('W66–W70 completion browser acceptance passed: '+results.length+' cases.');
}finally{server.kill('SIGTERM');fs.writeFileSync(new URL('w66-completion-browser-results.json',evidence),JSON.stringify(results,null,2));fs.writeFileSync(new URL('w66-completion-preview.log',evidence),log);}
