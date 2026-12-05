// Built-game acceptance. All interaction uses disposable local guest saves.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave} from '../src/game.js';
import {readStoredSave,waitForStoredSave} from './lib/storedSave.mjs';
import {reviewEquipmentBuild,applyEquipmentBuild} from '../src/equipmentBuilds.js';
import {equipmentBuildComparison} from '../src/equipmentBuildComparison.js';
if(!process.env.PLAYWRIGHT_MODULE)throw Error('PLAYWRIGHT_MODULE is required.');
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin='http://127.0.0.1:4174',key='primalbound-independent-v2',crew=['tri','raptor','rex'];
const evidence=new URL('../../evidence/',import.meta.url);fs.mkdirSync(evidence,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4174','--strictPort'],{stdio:['ignore','pipe','pipe']});
let serverLog='';server.stdout.on('data',b=>serverLog+=b);server.stderr.on('data',b=>serverLog+=b);
const results=[],fmt=value=>new Intl.NumberFormat('en-AU',{maximumFractionDigits:0}).format(value);
function fixture(){
 const s=newSave(Date.now()),r=applyEquipmentBuild(s,reviewEquipmentBuild(s,{kind:'save',slot:0,name:'Comparison build',crew}));assert.equal(r.ok,true,r.reason);
 return {...r.save,active:['rex'],formation:['rex'],inventory:{...r.save.inventory,equipped:{rex:{},tri:{},raptor:{}}}};
}
const readSave=page=>readStoredSave(page,key);
const protectedFields=s=>Object.fromEntries(['active','formation','inventory','equipmentBuilds','dinos','bones','essence'].map(k=>[k,s[k]]));
async function navigate(page){
 const menu=page.getByRole('button',{name:'Open navigation',exact:true});await menu.waitFor({state:'visible'});if(await menu.isVisible())await menu.click();
 await page.getByRole('button',{name:'Armoury',exact:true}).click();
 await page.getByRole('button',{name:'Saved equipment builds',exact:true}).click();
 await page.getByRole('button',{name:'Manage equipment loadouts',exact:true}).click();
}
async function scenario(browser,label,viewport,unavailable){
 const context=await browser.newContext({viewport});let blocked=0;
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  if(unavailable&&/\/assets\/equipmentBuildComparison-[^/]+\.js$/.test(url.pathname)){blocked++;return route.abort();}
  return route.continue();
 });
 await context.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key,seed:fixture()});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 const name=label+'-'+(unavailable?'loading-failure':'comparison');
 try{
  await page.goto(origin,{waitUntil:'domcontentloaded'});await navigate(page);
  await page.getByRole('button',{name:'Review applying loadout',exact:true}).click();
  assert.equal(await page.getByRole('region',{name:'Combat build comparison',exact:true}).count(),0,'Gear-only review must not imply a battle-party switch');
  await page.getByRole('button',{name:'Cancel equipment review',exact:true}).click();
  const before=await readSave(page);
  await page.getByRole('button',{name:'Review gear + battle party',exact:true}).click();
  const panel=page.getByRole('region',{name:'Combat build comparison',exact:true});await panel.waitFor();
  if(unavailable){
   await panel.getByText(/Combat comparison could not load/).waitFor();assert.ok(blocked>0,'The real dynamic comparison chunk must be blocked');
   assert.equal(await page.getByTestId('combat-after-attack').count(),0,'No fabricated fallback stats');
   await page.getByRole('button',{name:'Cancel equipment review',exact:true}).click();
   assert.deepEqual(protectedFields(await readSave(page)),protectedFields(before));
  }else{
   await page.getByTestId('combat-after-attack').waitFor();
   const current=await readSave(page),expected=equipmentBuildComparison(current,reviewEquipmentBuild(current,{kind:'activate',slot:0}));assert.equal(expected.ok,true,expected.reason);
   for(const [stat,property] of [['attack','startingAttack'],['health','startingHealth']]){
    assert.equal(await page.getByTestId('combat-before-'+stat).innerText(),fmt(expected.before[property]));
    assert.equal(await page.getByTestId('combat-after-'+stat).innerText(),fmt(expected.after[property]));
    const d=expected.delta[property];assert.equal(await page.getByTestId('combat-delta-'+stat).innerText(),'Change: '+(d>0?'+':'')+fmt(d));
   }
   assert.deepEqual(protectedFields(current),protectedFields(before),'Opening comparison must not apply the proposed save');
   assert.match(await panel.innerText(),/not predicted damage or a win chance/);
   const bounds=await panel.boundingBox();assert.ok(bounds.x>=-1&&bounds.x+bounds.width<=viewport.width+1,'Comparison must fit viewport');
   assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'No internal horizontal overflow');
   await panel.screenshot({path:new URL(name+'.png',evidence).pathname});
   for(const summary of await panel.locator('summary').all())await summary.click();
   assert.match(await panel.innerText(),/Ability:/);assert.match(await panel.innerText(),/Position:/);
   await page.getByRole('button',{name:'Confirm gear and battle-party switch',exact:true}).click();
   await page.getByText(/Battle build activated\. Saved equipment, crew and formation were applied together/).waitFor();
   await waitForStoredSave(page,key,save=>JSON.stringify(save.active)===JSON.stringify(crew)&&JSON.stringify(save.formation)===JSON.stringify(crew));
   const after=await readSave(page);assert.deepEqual(after.active,crew);assert.deepEqual(after.formation,crew);assert.deepEqual(after.inventory.items,before.inventory.items);assert.equal(after.bones,before.bones);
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
  const browser=await type.launch();try{await scenario(browser,label,viewport,false);await scenario(browser,label,viewport,true);}finally{await browser.close();}
 }
 console.log('W61.2 browser acceptance passed: '+results.length+' cases.');
}finally{server.kill('SIGTERM');fs.writeFileSync(new URL('comparison-browser-results.json',evidence),JSON.stringify(results,null,2)+'\n');fs.writeFileSync(new URL('comparison-preview.log',evidence),serverLog);}
