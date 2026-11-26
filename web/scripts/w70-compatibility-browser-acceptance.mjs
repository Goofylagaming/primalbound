// Local disposable guest saves only. Verifies existing actions moved behind lazy imports.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave} from '../src/game.js';
import {readStoredSave} from './lib/storedSave.mjs';
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin='http://127.0.0.1:4180',key='primalbound-independent-v2',out=new URL('../../evidence/',import.meta.url);
fs.mkdirSync(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4180','--strictPort'],{stdio:['ignore','pipe','pipe']});
let log='';server.stdout.on('data',b=>log+=b);server.stderr.on('data',b=>log+=b);const results=[];
const read=page=>readStoredSave(page,key);
async function navigate(page,name){const menu=page.getByRole('button',{name:'Open navigation',exact:true});await menu.click();await page.getByRole('button',{name,exact:true}).click();}
async function navigate(page,name){const menu=page.getByRole('button',{name:'Open navigation',exact:true});if(await menu.isVisible())await menu.click();await page.getByRole('button',{name,exact:true}).click();}
async function persisted(page,field){await page.waitForFunction(({key,field})=>Boolean(JSON.parse(localStorage.getItem(key))[field]),{key,field});}
try{
 let ready=false;for(let n=0;n<100;n++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await delay(100);}assert.ok(ready,log);
 for(const [label,type,viewport] of [['desktop',chromium,{width:1440,height:1000}],['mobile',webkit,{width:390,height:844}],['narrow-mobile',webkit,{width:320,height:720}]]){
  const browser=await type.launch(),context=await browser.newContext({viewport}),seed=newSave(Date.now());seed.dinos.find(d=>d.id==='stego').owned=true;
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await context.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
  try{
   await page.goto(origin,{waitUntil:'domcontentloaded'});await navigate(page,'Sanctuary');
   await page.getByRole('button',{name:'Inspect Ragnar',exact:true}).click();
   await page.getByRole('button',{name:'View Ragnar companion record',exact:true}).click();
   const project=page.getByRole('region',{name:'Sanctuary training project',exact:true});
   await project.getByLabel('Natural Growth target (%)',{exact:true}).fill('75');
   await project.getByLabel('Equipped gear slots target',{exact:true}).fill('2');
   await project.getByRole('button',{name:'Save training project',exact:true}).click();await persisted(page,'trainingProject');
   assert.deepEqual((await read(page)).trainingProject,{id:'rex',growth:75,gear:2});
   await page.getByRole('button',{name:'Close companion record',exact:true}).click();
   await page.getByRole('navigation',{name:'Sanctuary workspaces',exact:true}).getByRole('button',{name:'Habitats',exact:true}).click();
   const habitats=page.getByRole('region',{name:'Sanctuary Habitats',exact:true});
   // Label text includes its nested select's option text. Use the labelled role,
   // then verify the exact saved individual and success message below.
   await habitats.getByRole('combobox',{name:/Habitat for Bastion/}).selectOption('Forest');
   await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).sanctuaryHabitats?.stego==='Forest',key);
   await habitats.getByText('Habitat updated for Bastion.',{exact:true}).waitFor();
   await navigate(page,'Hatchery');await page.getByRole('button',{name:'Breeding Project',exact:true}).click();
   const breeding=page.getByRole('region',{name:'Breeding project',exact:true});
   await breeding.getByRole('combobox',{name:/Target species/}).selectOption('rex');
   await breeding.getByRole('combobox',{name:/Target gene 1/}).selectOption('apex');await breeding.getByRole('combobox',{name:/Target gene 2/}).selectOption('apex');
   await breeding.getByRole('button',{name:'Save breeding project',exact:true}).click();await persisted(page,'breedingProject');
   assert.deepEqual((await read(page)).breedingProject,{speciesId:'rex',genes:['apex','apex']});
   await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'Hatchery');await page.getByRole('button',{name:'Breeding Project',exact:true}).click();
   const saved=await read(page);assert.deepEqual(saved.trainingProject,{id:'rex',growth:75,gear:2});assert.equal(saved.sanctuaryHabitats.stego,'Forest');assert.deepEqual(saved.breedingProject,{speciesId:'rex',genes:['apex','apex']});
   assert.equal(saved.bones,seed.bones);assert.deepEqual(saved.inventory,seed.inventory);assert.deepEqual(saved.dinos,seed.dinos);assert.deepEqual(saved.hatchery,seed.hatchery);
   await page.getByRole('region',{name:'Breeding project',exact:true}).getByRole('button',{name:'Clear project',exact:true}).click();
   await page.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).breedingProject,key);assert.deepEqual(errors,[]);
   results.push({browser:label,test:'legacy-projects-and-async-habitat-actions',ok:true});console.log('PASS '+label+' legacy projects and async habitat actions');
  }catch(error){results.push({browser:label,ok:false,error:String(error)});await page.screenshot({path:new URL(label+'-compatibility-failure.png',out).pathname,fullPage:true});fs.writeFileSync(new URL(label+'-compatibility-failure.txt',out),String(error.stack)+'\n'+await page.locator('body').innerText());throw error;}
  finally{await context.close();await browser.close();}
 }
}finally{server.kill('SIGTERM');fs.writeFileSync(new URL('w70-compatibility-browser-results.json',out),JSON.stringify(results,null,2));fs.writeFileSync(new URL('w70-compatibility-preview.log',out),log);}
