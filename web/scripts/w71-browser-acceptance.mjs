// Local disposable guest saves only; all remote requests are blocked.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave,biomes} from '../src/game.js';
import {compareExpeditionRoutes} from '../src/expeditionRouteChoices.js';
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin='http://127.0.0.1:4181',key='primalbound-independent-v2',out=new URL('../../evidence/',import.meta.url);
fs.mkdirSync(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4181','--strictPort'],{stdio:['ignore','pipe','pipe']});
let log='';server.stdout.on('data',b=>log+=b);server.stderr.on('data',b=>log+=b);const results=[];
const FROZEN=Date.parse('2026-06-07T12:00:00.000Z');
const read=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const protectedFields=s=>Object.fromEntries(['stage','wins','bones','essence','shards','inventory','dinos','active','formation','hatchery','progressionPerks','operations'].map(k=>[k,s[k]]));
const seed=()=>{const s=newSave(FROZEN);s.stage=51;s.idle.herbs=10;s.idle.stones=10;return s;};
const recovery=async(page,supply)=>{const current=await read(page);return {save:current,row:compareExpeditionRoutes(current,{biomeId:biomes[0].id,crew:current.formation,supply},FROZEN).find(r=>r.id==='recovery-trail')};};
async function operations(page){const menu=page.getByRole('button',{name:'Open navigation',exact:true});await menu.click();await page.getByRole('button',{name:'Expedition Operations',exact:true}).click();await page.getByRole('heading',{name:'Plan your expedition',exact:true}).waitFor();}
async function comparison(page){await page.getByRole('button',{name:'Compare generated routes',exact:true}).click();return page.getByRole('region',{name:'Expedition route comparison',exact:true});}
async function check(browser,label,viewport,name,s,run){
 const context=await browser.newContext({viewport});await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await context.addInitScript(({key,s,frozen})=>{Date.now=()=>frozen;if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(s));},{key,s,frozen:FROZEN});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 try{await page.goto(origin,{waitUntil:'domcontentloaded'});await operations(page);await run(page);assert.deepEqual(errors,[]);results.push({browser:label,test:name,ok:true});console.log('PASS '+label+' '+name);}
 catch(error){results.push({browser:label,test:name,ok:false,error:String(error)});fs.writeFileSync(new URL(label+'-w71-'+name+'-failure.txt',out),String(error.stack)+'\n'+await page.locator('body').innerText());await page.screenshot({path:new URL(label+'-w71-'+name+'-failure.png',out).pathname,fullPage:true});throw error;}
 finally{await context.close();}
}
try{
 let ready=false;for(let n=0;n<100;n++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await delay(100);}assert.ok(ready,log);
 for(const [label,type,viewport] of [['desktop',chromium,{width:1440,height:1000}],['mobile',webkit,{width:390,height:844}],['narrow-mobile',webkit,{width:320,height:720}]]){
  const browser=await type.launch();try{
   await check(browser,label,viewport,'compare-and-prepare',seed(),async page=>{
    const before=await read(page),panel=await comparison(page);
    assert.equal(await panel.getByRole('button',{name:'Prepare Deep Hunt',exact:true}).isDisabled(),true);assert.match(await panel.innerText(),/Logistics research level 1/);
    await panel.getByText('Inspect Recovery Trail encounters',{exact:true}).click();
    let shown=false;
    for(let attempt=0;attempt<8&&!shown;attempt++){
     const row=(await recovery(page,'none')).row;
     shown=(await panel.innerText()).includes(row.nodes[0].enemy);
     if(!shown) await delay(400);
    }
    assert.equal(shown,true);
    await panel.getByRole('button',{name:'Prepare Recovery Trail',exact:true}).click();
    assert.equal(await page.getByRole('combobox',{name:/^Operation type/}).inputValue(),'recover');
    assert.deepEqual(protectedFields(await read(page)),protectedFields(before));
    const box=await panel.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=viewport.width+1,'Comparison exceeds viewport');assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Comparison content overflows');
    await panel.scrollIntoViewIfNeeded();await page.screenshot({path:new URL(label+'-w71-itineraries.png',out).pathname,fullPage:false});
   });
   await check(browser,label,viewport,'dispatch-reload-and-retreat',seed(),async page=>{
    await page.getByRole('combobox',{name:/^Field supplies/}).selectOption('survey');const panel=await comparison(page);
    await panel.getByText('Inspect Recovery Trail encounters',{exact:true}).click();
    await panel.getByRole('button',{name:'Prepare Recovery Trail',exact:true}).click();
    let matched=null;
    for(let attempt=0;attempt<8&&!matched;attempt++){
     const latest=await recovery(page,'survey');
     if((await panel.innerText()).includes(latest.row.nodes[0].enemy)) matched=latest;
     else await delay(400);
    }
    assert.ok(matched,'The prepared route did not match the live preview.');
    const before=matched.save,expected=matched.row;
    await page.getByRole('button',{name:'DISPATCH CREW',exact:true}).click();await page.waitForFunction(k=>Boolean(JSON.parse(localStorage.getItem(k)).operations.active),key);
    const dispatched=await read(page);assert.equal(dispatched.operations.active.typeId,'recover');assert.equal(dispatched.idle.stones,before.idle.stones-expected.costs.stones);assert.equal(dispatched.bones,before.bones);
    assert.deepEqual(dispatched.operations.active.nodes.map(({index,cleared,...n})=>n),expected.review.review.nodes);
    await page.reload({waitUntil:'domcontentloaded'});await operations(page);assert.deepEqual((await read(page)).operations.active,dispatched.operations.active);
    await page.getByRole('button',{name:'RETREAT · NO CARGO',exact:true}).click();await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).operations.active===null,key);
    const after=await read(page);assert.equal(after.bones,before.bones);assert.deepEqual(after.inventory,before.inventory);assert.equal(after.operations.history.at(-1).bones,0);
   });
   const advanced=seed();advanced.researchArchive.projects={logistics:1};advanced.journey.earned=['mastery-first-tracker'];advanced.speciesMastery={rex:10};advanced.progressionPerks={version:1,legacy:[1,0,0],species:{rex:1},habitats:[0,0,0,0,0]};
   await check(browser,label,viewport,'deep-route-with-w70-perks',advanced,async page=>{
    const before=await read(page),panel=await comparison(page);await panel.getByRole('button',{name:'Prepare Deep Hunt',exact:true}).click();
    await page.getByRole('button',{name:'DISPATCH CREW',exact:true}).click();await page.waitForFunction(k=>Boolean(JSON.parse(localStorage.getItem(k)).operations.active),key);
    const active=(await read(page)).operations.active;assert.equal(active.nodes.length,5);assert.equal(active.typeId,'deep-route');assert.equal(active.modifierId,'predator-density');assert.deepEqual(active.snapshot.save.progressionPerks,before.progressionPerks);assert.equal((await read(page)).bones,before.bones);
   });
  }finally{await browser.close();}
 }
}finally{server.kill('SIGTERM');fs.writeFileSync(new URL('w71-browser-results.json',out),JSON.stringify(results,null,2));fs.writeFileSync(new URL('w71-preview.log',out),log);}
