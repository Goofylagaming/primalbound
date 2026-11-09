// Actual built-game interactions using isolated, disposable guest saves only.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave} from '../src/game.js';
import {OUTPOST_NAV} from '../src/outpostView.js';
import {freshJourneyAutomation} from '../src/journeyAutomationState.js';
import {armOfflineJourney} from '../src/offlineJourney.js';
if(!process.env.PLAYWRIGHT_MODULE)throw Error('PLAYWRIGHT_MODULE is required.');
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin='http://127.0.0.1:4175',key='primalbound-independent-v2';
const worldLabel=OUTPOST_NAV.flatMap(group=>group.items).find(item=>item[0]==='world')[1];
const evidence=new URL('../../evidence/',import.meta.url);fs.mkdirSync(evidence,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4175','--strictPort'],{stdio:['ignore','pipe','pipe']});
let serverLog='';server.stdout.on('data',b=>serverLog+=b);server.stderr.on('data',b=>serverLog+=b);
const results=[];
function fixture(kind){
 const save={...newSave(Date.now()),autoAdvance:kind!=='profiles',autoMode:'continuous',journeyAutomation:freshJourneyAutomation()};
 save.journeyAutomation.limits.maxBattles=kind==='stop'?20:2;
 for(const d of save.dinos)if(d.owned){d.atk=1e8;d.hp=1e8;}
 if(kind==='offline'){const r=armOfflineJourney(save,Date.now());assert.ok(r.ok,r.reason);return r.save;}
 return save;
}
const readSave=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const protectedFields=save=>Object.fromEntries(['active','formation','inventory','dinos','bones','essence','shards','wins','stage'].map(k=>[k,save[k]]));
async function navigate(page,settings=true){
 const menu=page.getByRole('button',{name:'Open navigation',exact:true});if(await menu.isVisible())await menu.click();
 await page.getByRole('button',{name:worldLabel,exact:true}).click();
 if(settings)await page.getByRole('button',{name:'Journey settings',exact:true}).click();
}
async function scenario(browser,label,viewport,kind){
 const context=await browser.newContext({viewport});
 await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 await context.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));},{key,save:fixture(kind)});
 const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(20000);
 const name=label+'-'+kind;
 try{
  await page.goto(origin,{waitUntil:'domcontentloaded'});await navigate(page,kind==='profiles'||kind==='offline');
  if(kind==='profiles'){
   const panel=page.getByRole('region',{name:'Auto Journey profiles',exact:true});await panel.waitFor();
   const before=protectedFields(await readSave(page));
   await panel.getByRole('button',{name:'Apply starter profile',exact:true}).click();
   await panel.getByTestId('journey-profile-message').getByText(/Safe rules applied/).waitFor();
   assert.equal((await readSave(page)).autoAdvance,false);
   assert.deepEqual(protectedFields(await readSave(page)),before);
   await panel.getByLabel('Maximum victories per session',{exact:true}).fill('0');
   assert.equal(await panel.getByRole('button',{name:'Apply session limits',exact:true}).isDisabled(),true);
   assert.equal((await readSave(page)).journeyAutomation.limits.maxBattles,10);
   await panel.getByLabel('Maximum victories per session',{exact:true}).fill('2');
   await panel.getByRole('button',{name:'Apply session limits',exact:true}).click();
   await panel.getByTestId('journey-profile-message').getByText(/limits applied/).waitFor();
   await panel.locator('summary').click();
   await panel.getByLabel('Profile name',{exact:true}).fill('My two victories');
   await panel.getByRole('button',{name:'Save current Journey profile',exact:true}).click();
   await panel.getByRole('button',{name:'Apply profile My two victories',exact:true}).waitFor();
   await panel.getByLabel('Starter profile',{exact:true}).selectOption('aggressive');
   await panel.getByRole('button',{name:'Apply starter profile',exact:true}).click();
   await panel.getByTestId('journey-profile-message').getByText(/Aggressive rules applied/).waitFor();
   assert.equal((await readSave(page)).journeyAutomation.limits.maxBattles,20);
   await panel.getByRole('button',{name:'Apply profile My two victories',exact:true}).click();
   await panel.getByTestId('journey-profile-message').getByText(/My two victories rules applied/).waitFor();
   assert.equal((await readSave(page)).journeyAutomation.limits.maxBattles,2);
   assert.deepEqual(protectedFields(await readSave(page)),before);
   const bounds=await panel.boundingBox();assert.ok(bounds.x>=-1&&bounds.x+bounds.width<=viewport.width+1,'Profile panel must fit viewport');
   assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'No internal profile overflow');
   await panel.screenshot({path:new URL(name+'.png',evidence).pathname});
   await page.reload({waitUntil:'domcontentloaded'});await navigate(page);
   await page.getByRole('region',{name:'Auto Journey profiles',exact:true}).waitFor();
   const restored=await readSave(page);assert.equal(restored.journeyAutomation.profiles.length,1);assert.equal(restored.journeyAutomation.limits.maxBattles,2);assert.equal(restored.autoAdvance,false);
   assert.deepEqual(protectedFields(restored),before);
  }else if(kind==='offline'){
   const panel=page.getByRole('region',{name:'Auto Journey profiles',exact:true});await panel.waitFor();
   assert.equal(await panel.getByRole('button',{name:'Apply starter profile',exact:true}).isDisabled(),true);
   assert.equal(await panel.getByRole('button',{name:'Apply session limits',exact:true}).isDisabled(),true);
   assert.match(await panel.innerText(),/Resolve or cancel the prepared Offline Journey/);
   assert.equal((await readSave(page)).stage,1);
  }else{
   await page.getByRole('button',{name:'ENTER AUTO BATTLE',exact:true}).click();
   if(kind==='stop'){
    await page.getByRole('button',{name:'STOP AUTO-ADVANCE',exact:true}).click();
    await delay(3000);const stopped=await readSave(page);assert.equal(stopped.stage,2);assert.equal(stopped.wins,1);
   }else{
    await page.getByTestId('journey-battle-stop').getByText(/Battle limit reached: 2 \/ 2/).waitFor();
    const stopped=await readSave(page);assert.equal(stopped.stage,3);assert.equal(stopped.wins,2);
    await delay(3000);assert.equal((await readSave(page)).stage,3,'No third queued fight');
    await page.reload({waitUntil:'domcontentloaded'});await delay(3000);assert.equal((await readSave(page)).stage,3,'Reload must not auto-resume a session');
   }
  }
  assert.deepEqual(errors,[]);results.push({name,ok:true});console.log('PASS '+name);
 }catch(error){
  results.push({name,ok:false,error:String(error)});
  fs.writeFileSync(new URL(name+'-failure.txt',evidence),String(error.stack)+'\n'+(await page.locator('body').innerText()).slice(0,20000));
  await page.screenshot({path:new URL(name+'-failure.png',evidence).pathname,fullPage:true});throw error;
 }finally{await context.close();}
}
try{
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await delay(100);}assert.ok(ready,'Preview failed: '+serverLog);
 for(const [label,type,viewport] of [['desktop',chromium,{width:1440,height:1000}],['mobile',webkit,{width:390,height:844}],['narrow-mobile',webkit,{width:320,height:720}]]){
  const browser=await type.launch();try{for(const kind of ['profiles','budget','stop','offline'])await scenario(browser,label,viewport,kind);}finally{await browser.close();}
 }
 console.log('W62 browser acceptance passed: '+results.length+' cases.');
}finally{server.kill('SIGTERM');fs.writeFileSync(new URL('w62-browser-results.json',evidence),JSON.stringify(results,null,2)+'\n');fs.writeFileSync(new URL('w62-preview.log',evidence),serverLog);}
