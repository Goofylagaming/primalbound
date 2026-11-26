// Local disposable guest saves only; all remote requests are blocked.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {operationReview,dispatchOperation,startOperationNode,resolveOperationNode} from '../src/expeditionOperations.js';
import {newSave,biomes,encounters} from '../src/game.js';
import {compareExpeditionRoutes} from '../src/expeditionRouteChoices.js';
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin='http://127.0.0.1:4182',key='primalbound-independent-v2',out=new URL('../../evidence/',import.meta.url);
fs.mkdirSync(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4182','--strictPort'],{stdio:['ignore','pipe','pipe']});
let log='';server.stdout.on('data',b=>log+=b);server.stderr.on('data',b=>log+=b);const results=[];
const read=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const protectedFields=s=>Object.fromEntries(['stage','wins','bones','essence','shards','inventory','dinos','active','formation','hatchery','progressionPerks','operations'].map(k=>[k,s[k]]));
const seed=()=>{const s=newSave(Date.now());s.stage=51;s.idle.herbs=10;s.idle.stones=10;return s;};
async function operations(page){const menu=page.getByRole('button',{name:'Open navigation',exact:true});await menu.click();await page.getByRole('button',{name:'Expedition Operations',exact:true}).click();await page.getByRole('heading',{name:'Plan your expedition',exact:true}).waitFor();}
async function comparison(page){await page.getByRole('button',{name:'Compare generated routes',exact:true}).click();return page.getByRole('region',{name:'Expedition route comparison',exact:true});}
async function check(browser,label,viewport,name,s,run){
 const context=await browser.newContext({viewport});await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await context.addInitScript(({key,s})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(s));},{key,s});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 await page.clock.install({time:new Date('2026-06-07T12:00:00.000Z')});
 try{await page.goto(origin,{waitUntil:'domcontentloaded'});await operations(page);await run(page);assert.deepEqual(errors,[]);results.push({browser:label,test:name,ok:true});console.log('PASS '+label+' '+name);}
 catch(error){results.push({browser:label,test:name,ok:false,error:String(error)});fs.writeFileSync(new URL(label+'-w72-'+name+'-failure.txt',out),String(error.stack)+'\n'+await page.locator('body').innerText());await page.screenshot({path:new URL(label+'-w72-'+name+'-failure.png',out).pathname,fullPage:true});throw error;}
 finally{await context.close();}
}
const adaptedSeed=()=>{const s=seed();s.stage=10001;for(const id of ['ptera','spino','tri'])s.dinos.find(d=>d.id===id).owned=true;s.active=['ptera','spino','tri'];s.formation=[...s.active];s.researchArchive.projects={craftsmanship:2};return s;};
const configure=async(page,biomeId,supply='survey')=>{await page.getByRole('combobox',{name:/^Route condition/}).selectOption('biome-adaptation');await page.getByRole('combobox',{name:/^Region/}).selectOption(biomeId);await page.getByRole('combobox',{name:/^Field supplies/}).selectOption(supply);};
try{
 let ready=false;for(let n=0;n<100;n++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await delay(100);}assert.ok(ready,log);
 for(const [label,type,viewport] of [['desktop',chromium,{width:1440,height:1000}],['mobile',webkit,{width:390,height:844}],['narrow-mobile',webkit,{width:320,height:720}]]){
  const browser=await type.launch();try{
   await check(browser,label,viewport,'live-counter-preview',adaptedSeed(),async page=>{
    const before=await read(page);await configure(page,biomes[0].id);
    const panel=page.getByRole('region',{name:'Biome adaptation preview',exact:true});
    assert.match(await panel.innerText(),/Applied biome threat: \+8%/);
    await page.getByRole('combobox',{name:/^Region/}).selectOption('ashen-badlands');
    assert.match(await panel.innerText(),/Scorching Ground/);assert.match(await panel.innerText(),/Applied biome threat: \+16%/);
    await page.getByRole('combobox',{name:/^Field supplies/}).selectOption('ration');
    assert.match(await panel.innerText(),/Applied biome threat: \+12%/);
    assert.deepEqual(protectedFields(await read(page)),protectedFields(before));
    const box=await panel.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=viewport.width+1);assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await panel.scrollIntoViewIfNeeded();await page.screenshot({path:new URL(label+'-w72-biome-preview.png',out).pathname,fullPage:false});
   });
   await check(browser,label,viewport,'frozen-dispatch-and-reload',adaptedSeed(),async page=>{
    await configure(page,biomes[0].id);const before=await read(page);
    const expected=operationReview(before,{typeId:'survey',biomeId:biomes[0].id,modifierId:'biome-adaptation',crew:before.formation,supply:'survey'},{biomes,encounters,now:await page.evaluate(()=>Date.now())});assert.equal(expected.ok,true);
    await page.getByRole('button',{name:'DISPATCH CREW',exact:true}).click();await page.waitForFunction(k=>Boolean(JSON.parse(localStorage.getItem(k)).operations.active),key);
    const deployed=await read(page),op=deployed.operations.active;
    assert.deepEqual(op.nodes.map(({index,cleared,...n})=>n),expected.review.nodes);assert.equal(op.biomeAdaptation.threatPercent,8);
    assert.equal(deployed.idle.herbs,before.idle.herbs-expected.review.costs.herbs);assert.equal(deployed.idle.stones,before.idle.stones-expected.review.costs.stones);
    await page.reload({waitUntil:'domcontentloaded'});await operations(page);
    const panel=page.getByRole('region',{name:'Frozen biome adaptation',exact:true});assert.match(await panel.innerText(),/Applied biome threat: \+8%/);
    assert.deepEqual((await read(page)).operations.active,op);
    await page.getByRole('button',{name:'RETREAT · NO CARGO',exact:true}).click();await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).operations.active===null,key);
    assert.equal((await read(page)).bones,before.bones);assert.deepEqual((await read(page)).inventory,before.inventory);
   });
   const starting=adaptedSeed(),r=operationReview(starting,{typeId:'survey',biomeId:biomes[0].id,modifierId:'biome-adaptation',crew:starting.formation,supply:'survey'},{biomes,encounters,now:Date.now()});
   let held=dispatchOperation(starting,r,Date.now()).save;const op=held.operations.active;held=startOperationNode(held,op.id).save;held=resolveOperationNode(held,op.id,true,0,op.token).save;held.operations.active.nodeStarted=true;
   await check(browser,label,viewport,'interrupted-cargo-extracts-once',held,async page=>{
    const before=await read(page);assert.equal(before.operations.active.status,'interrupted');await page.getByRole('region',{name:'Frozen biome adaptation',exact:true}).waitFor();
    await page.getByRole('button',{name:'EXTRACT CARGO',exact:true}).click();await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).operations.active===null,key);
    const extracted=await read(page);assert.equal(extracted.bones,before.bones+op.nodes[0].bones);
    await page.reload({waitUntil:'domcontentloaded'});await operations(page);assert.equal((await read(page)).bones,extracted.bones);assert.equal((await read(page)).operations.history.length,1);
   });
  }finally{await browser.close();}
 }
}finally{server.kill('SIGTERM');fs.writeFileSync(new URL('w72-browser-results.json',out),JSON.stringify(results,null,2));fs.writeFileSync(new URL('w72-preview.log',out),log);}
