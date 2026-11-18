// Stone & Wild acceptance against the exact built application and mounted local server.
// Native Chromium/WebKit only. Every context uses a disposable guest save; remote
// requests are blocked. Failure cases abort a local chunk/image, never mock success.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave,restore,encounters,species,art,money} from '../src/game.js';
import {HYBRID_SPECIES,hybridCost} from '../src/genetics.js';
import {forgeHybrid} from '../src/geneticsTransactions.js';
import {MUTANT_BOSSES} from '../src/mutantBosses.js';
import {applySpeciesPortraits,STONE_WILD_PORTRAITS} from '../src/speciesPortraits.js';
import {OUTPOST_NAV} from '../src/outpostNavigation.js';
import {sanctuaryView} from '../src/sanctuaryView.js';

const SAVE_KEY='primalbound-independent-v2';
const out=new URL('../../evidence/',import.meta.url);
const results=[];
const painted={raptor:'raptor.webp',tri:'trike.webp',anky:'anky.webp',
 'hybrid-apex-chimera':'veilstalker.webp','hybrid-abyss-splicer':'tidefang.webp',
 'hybrid-ironjaw':'ironhide.webp','hybrid-twin-rex':'bicephalon.webp'};
const twinIds=['bred-stone-wild-one','bred-stone-wild-two'];
const routes=OUTPOST_NAV.flatMap(group=>group.items);
const headings={
 overview:'The wilds are calling.',operations:'Plan your expedition',rift:'Ancient Rift',
 training:'Scout the fight. Shape your pack.',camp:'Build a stronger homestead.',
 contracts:'Make this week count.',resources:'Resource Guide',dungeons:'FIVE FLOORS. ONE EXPEDITION.',
 hunts:'TITAN HUNTS & BIOME MASTERY',roster:'Every creature has a story.',
 codex:'Know every creature in the wilds.',growth:'DINOSAUR GROWTH',equipment:'EQUIPMENT & INVENTORY',
 hatchery:'HATCHERY & BREEDING',talents:'TALENT TREES',community:'Explore together',
 profile:'Expedition Profile',journal:'Your expedition, connected.',mutations:'DINOSAUR MUTATIONS',
 genetics:'THE GENETIC LABORATORY',forge:'PRIME FORGE',legacy:'YOUR LEGACY',
};
applySpeciesPortraits(art);
const read=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),SAVE_KEY);
const protect=save=>Object.fromEntries(['stage','bones','shards','essence','dinos','inventory','active','formation','genetics'].map(key=>[key,save[key]]));
const escapeRegExp=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const drawerChunk=url=>/\/assets\/ActivityNavigationDrawer-[^/]+\.js(?:\?|$)/.test(url);
const sourcesFor=hybrid=>painted[hybrid.id]?['./art/stone-wild/'+painted[hybrid.id]]:
 MUTANT_BOSSES.find(boss=>boss.id===hybrid.bossId).parts.map(id=>art.creature[id]);

function baseSave(){
 const save=newSave(Date.now());save.stage=5001;save.bones=1e8;save.shards=1000;
 save.stamina={value:60,updatedAt:Date.now()};save.autoAdvance=false;
 return save;
}
function dnaSave({funded=true,stage=5001}={}){
 const save=baseSave();save.stage=stage;
 for(const hybrid of HYBRID_SPECIES)save.genetics.dna[hybrid.bossId]=funded?hybridCost(hybrid).dna:0;
 return save;
}
function sanctuarySave(){
 const save=baseSave();save.dinos=save.dinos.map(dino=>({...dino,owned:true}));
 const parent=save.dinos.find(dino=>dino.id==='raptor');
 for(const [index,id] of twinIds.entries())save.dinos.push({...parent,id,speciesId:'raptor',name:'Moss Twin',
  level:14+index*23,genes:['apex','adapt'],generation:1,parents:['raptor','tri'],hatchedAt:Date.now()});
 return save;
}
function encounterSave(){
 const save=baseSave();save.stage=encounters.find(encounter=>encounter.mutation?.id==='apex-chimera').global;
 return save;
}
function checkFixtures(){
 assert.equal(routes.length,23);assert.equal(new Set(routes.map(([id])=>id)).size,23);
 for(const [id] of routes)assert.ok(id==='world'||headings[id],'Missing actual screen readiness check: '+id);
 assert.deepEqual(Object.keys(painted).sort(),Object.keys(STONE_WILD_PORTRAITS).sort());
 for(const [id,file] of Object.entries(painted)){
  assert.equal(STONE_WILD_PORTRAITS[id],'./art/stone-wild/'+file);
  assert.ok(fs.existsSync(new URL('../public/art/stone-wild/'+file,import.meta.url)),'Missing approved portrait '+file);
 }
 let save=restore(dnaSave());
 assert.equal(HYBRID_SPECIES.length,6);
 for(const hybrid of HYBRID_SPECIES){
  const cost=hybridCost(hybrid),before=save,result=forgeHybrid(save,hybrid.id);
  assert.equal(result.ok,true,result.reason);save=result.save;
  assert.equal(save.bones,before.bones-cost.bones);assert.equal(save.shards,before.shards-cost.shards);
  assert.equal(save.genetics.dna[hybrid.bossId],0);assert.equal(save.dinos.find(d=>d.id===hybrid.id).owned,true);
  assert.equal(forgeHybrid(save,hybrid.id).ok,false,'Owned hybrid must not charge twice');
  assert.equal(forgeHybrid(restore(dnaSave({funded:false})),hybrid.id).ok,false);
  assert.equal(forgeHybrid(restore(dnaSave({stage:1})),hybrid.id).ok,false);
  assert.equal(sourcesFor(hybrid).length,painted[hybrid.id]?1:2);
 }
 const restored=restore(sanctuarySave()),twins=restored.dinos.filter(d=>twinIds.includes(d.id));
 assert.equal(twins.length,2);assert.equal(twins[0].name,twins[1].name);
 assert.ok(twins.every(d=>d.speciesId==='raptor'&&d.owned));
 assert.equal(sanctuaryView(restored).items.length,24);assert.equal(sanctuaryView(restored,{page:2}).items.length,24);
 assert.equal(sanctuaryView(restored,{query:'Moss Twin'}).items.length,2);
 const encounter=encounters[restore(encounterSave()).stage-1];
 assert.equal(encounter.mutation.id,'apex-chimera');assert.ok(encounter.mutation.parts.length);
 console.log('PASS Stone & Wild fixtures: seven exact assets, six real evolution transactions, stable offspring IDs, 24-card pages and mutant encounter');
}

async function startServer(){
 assert.ok(fs.existsSync(new URL('../dist/index.html',import.meta.url)),'Build the exact candidate before native UI acceptance');
 const socket=net.createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');
 const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 const child=spawn(process.execPath,['index.mjs'],{cwd:new URL('../../server/',import.meta.url),
  env:{...process.env,PORT:String(port),GAME_BASE_PATH:'/web',DATABASE_URL:'',PRIMALBOUND_DB_ENGINE:'',
   STAGING_TEST_ONLY:'false',PRIMALBOUND_COMMUNITY_ENABLED:'false',PRIMALBOUND_SEASON_ZERO_START:'',PRIMALBOUND_SEASON_CONFIG:''},
  stdio:['ignore','pipe','pipe']});
 let log='',spawnError=null;
 child.stdout.on('data',value=>log+=value);child.stderr.on('data',value=>log+=value);child.on('error',error=>{spawnError=error;});
 const origin='http://127.0.0.1:'+port;
 async function close(){
  if(child.exitCode===null&&child.signalCode===null){
   const exited=once(child,'exit').catch(()=>{});child.kill('SIGTERM');
   const timer=setTimeout(()=>child.kill('SIGKILL'),5000);timer.unref();await exited;clearTimeout(timer);
  }
  fs.writeFileSync(new URL('stone-wild-server.log',out),log);
 }
 try{
  let ready=false;
  for(let attempt=0;attempt<100;attempt++){
   if(spawnError)throw spawnError;if(child.exitCode!==null)break;
   try{if((await fetch(origin+'/web/api/capabilities')).ok){ready=true;break;}}catch{}
   await delay(100);
  }
  assert.ok(ready,'Mounted server did not start: '+log);
  const capabilities=await(await fetch(origin+'/web/api/capabilities')).json();
  assert.equal(capabilities.accounts,false,'Acceptance must use a disposable guest server');
  assert.ok((await fetch(origin+'/web/')).ok,'Mounted candidate is unavailable');
  return {origin,base:origin+'/web/',close};
 }catch(error){await close();throw error;}
}

async function screenReady(page,id){
 const content=page.locator('#outpost-content');
 if(id==='world')await content.getByRole('region',{name:'Selected expedition encounter',exact:true}).waitFor();
 else await content.getByRole('heading',{name:headings[id],exact:true}).waitFor();
 assert.equal(await content.getByRole('heading',{name:'This screen could not be opened.',exact:true}).count(),0);
}
async function navigate(page,id){
 const [,label]=routes.find(([route])=>route===id);
 await page.getByRole('button',{name:'Open navigation',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'All activities',exact:true});await dialog.waitFor();
 await dialog.getByRole('navigation',{name:'Game activities',exact:true}).getByRole('button',{name:label,exact:true}).click();
 await dialog.waitFor({state:'detached'});await screenReady(page,id);
}
async function layout(page,viewport,panels=[]){
 const measure=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth,
  main:document.getElementById('outpost-content').scrollWidth,client:document.getElementById('outpost-content').clientWidth}));
 assert.ok(measure.document<=measure.viewport+1,'Document overflows: '+JSON.stringify(measure));
 assert.ok(measure.main<=measure.client+1,'Game content overflows: '+JSON.stringify(measure));
 for(const panel of panels){
  const box=await panel.boundingBox();assert.ok(box&&box.x>=-1&&box.x+box.width<=viewport.width+1,'Panel exceeds viewport');
  assert.equal(await panel.evaluate(element=>element.scrollWidth<=element.clientWidth+1),true,'Panel content has horizontal overflow');
 }
}
async function screenshot(page,label,name,viewport,{target=null,clearFocus=true}={}){
 if(target)await target.evaluate(element=>{
  const clearance=document.querySelector('.op-top')?.getBoundingClientRect().height||0;
  window.scrollBy({top:element.getBoundingClientRect().top-clearance-16,behavior:'instant'});
 });
 if(clearFocus)await page.evaluate(()=>document.activeElement?.blur?.());
 await page.mouse.move(viewport.width-2,viewport.height-2);
 await page.screenshot({path:new URL('stone-wild-'+label+'-'+name+'.png',out).pathname,fullPage:false});
}
async function decodedArtwork(locator,expected,server,observed,{animated=false}={}){
 if(animated){
  // Living battle art keeps moving. Scroll without Playwright's stability wait,
  // then verify actual CSS visibility and viewport intersection independently.
  await locator.waitFor({state:'visible'});
  await locator.evaluate(element=>element.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'}));
  assert.equal(await locator.isVisible(),true,'Battle artwork must be visible');
  assert.equal(await locator.evaluate(element=>new Promise(resolve=>{
   const observer=new IntersectionObserver(([entry])=>{observer.disconnect();resolve(entry.isIntersecting&&entry.intersectionRatio>0);});
   observer.observe(element);
  })),true,'Battle artwork must intersect the visible viewport');
 }else await locator.scrollIntoViewIfNeeded();
 const actual=await locator.evaluate(async element=>{
  const images=element.tagName==='IMG'?[element]:Array.from(element.querySelectorAll('img'));
  if(!images.length)throw Error('Artwork contains no image');
  await Promise.all(images.map(image=>image.decode()));
  return images.map(image=>({src:image.currentSrc||image.src,width:image.naturalWidth,height:image.naturalHeight}));
 });
 assert.deepEqual(actual.map(image=>image.src),expected.map(source=>new URL(source,server.base).href),'Incorrect creature identity artwork');
 for(const image of actual){
  assert.ok(image.width>0&&image.height>0,'Artwork did not decode');
  const response=observed.get(image.src);assert.ok(response&&response.status>=200&&response.status<400,'Artwork did not load from mounted server: '+image.src);
  assert.match(response.type,/^image\//);
 }
 return actual;
}
async function selectedHybrid(page,hybrid){
 await page.locator('[aria-label="Hybrid blueprint browser"]').getByRole('button',{name:new RegExp('^'+escapeRegExp(hybrid.name)+'\\b')}).click();
 const record=page.locator('[data-hybrid-id="'+hybrid.id+'"]');await record.waitFor();
 await record.getByRole('heading',{name:hybrid.name,exact:true}).waitFor();return record;
}
async function runCase(browser,label,viewport,name,server,seed,run,{failDrawer=false,failRaptor=false}={}){
 const context=await browser.newContext({viewport}),errors=[],requests=[],observed=new Map();
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==server.origin||failDrawer&&drawerChunk(url.href)||failRaptor&&url.pathname.endsWith('/art/stone-wild/raptor.webp'))return route.abort();
  return route.continue();
 });
 await context.addInitScript(({key,seed})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));
  localStorage.setItem('primalbound-migration-hint-dismissed','yes');
 },{key:SAVE_KEY,seed});
 const page=await context.newPage();page.setDefaultTimeout(20000);
 page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>requests.push(request.url()));
 page.on('response',response=>observed.set(response.url(),{status:response.status(),type:response.headers()['content-type']||''}));
 try{
  await page.goto(server.base,{waitUntil:'domcontentloaded'});await screenReady(page,'overview');
  await run({page,context,requests,observed});assert.deepEqual(errors,[],'Unhandled browser errors');
  const art=Array.from(observed.entries()).filter(([url])=>url.includes('/art/stone-wild/')).map(([url,response])=>({path:new URL(url).pathname,...response}));
  results.push({browser:label,test:name,ok:true,art});console.log('PASS '+label+' '+name);
 }catch(error){
  results.push({browser:label,test:name,ok:false,error:String(error)});
  fs.writeFileSync(new URL('stone-wild-'+label+'-'+name+'-failure.txt',out),String(error.stack)+'\n'+await page.locator('body').innerText().catch(()=>''));
  await page.screenshot({path:new URL('stone-wild-'+label+'-'+name+'-failure.png',out).pathname,fullPage:true}).catch(()=>{});
  console.error('FAIL '+label+' '+name+': '+String(error.message||error));
 }finally{await context.close();}
}

async function navigationCase({page,requests},label,viewport){
 const before=protect(await read(page)),open=page.getByRole('button',{name:'Open navigation',exact:true});
 assert.equal(await open.count(),1);assert.equal(requests.some(drawerChunk),false,'Full navigation must not download before opening');
 await layout(page,viewport);await screenshot(page,label,'outpost',viewport);
 await open.focus();await page.keyboard.press('Enter');
 const dialog=page.getByRole('dialog',{name:'All activities',exact:true}),nav=dialog.getByRole('navigation',{name:'Game activities',exact:true});
 await nav.waitFor();assert.equal(requests.some(drawerChunk),true,'Opening all activities must download its lazy chunk');
 assert.deepEqual(await nav.getByRole('button').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label'))),routes.map(([,name])=>name));
 const close=dialog.getByRole('button',{name:'Close navigation',exact:true});
 assert.equal(await close.evaluate(element=>document.activeElement===element),true);
 await page.keyboard.press('Shift+Tab');
 assert.equal(await dialog.getByRole('button').last().evaluate(element=>document.activeElement===element),true,'Reverse tab must stay inside drawer');
 await page.keyboard.press('Tab');assert.equal(await close.evaluate(element=>document.activeElement===element),true,'Forward tab must wrap inside drawer');
 const focused=nav.getByRole('button',{name:'DNA Lab',exact:true});await focused.focus();
 const staminaLabel=await page.locator('[aria-label^="Stamina:"]').getAttribute('aria-label');
 await page.waitForFunction(previous=>document.querySelector('[aria-label^="Stamina:"]').getAttribute('aria-label')!==previous,staminaLabel,{timeout:12000});
 assert.equal(await focused.evaluate(element=>document.activeElement===element),true,'Normal clock tick must not restart navigation focus trap');
 await layout(page,viewport,[dialog]);await screenshot(page,label,'all-activities',viewport,{clearFocus:false});
 await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
 assert.equal(await open.evaluate(element=>document.activeElement===element),true,'Escape returns focus to navigation trigger');
 for(const [id] of routes){await navigate(page,id);await layout(page,viewport);}
 assert.deepEqual(protect(await read(page)),before,'Reading all 23 screens must preserve gameplay state');
}
async function dnaCase({page,observed},label,viewport,server){
 await navigate(page,'genetics');
 assert.equal(await page.locator('[aria-label="Hybrid blueprint browser"]').getByRole('button').count(),6);
 for(const hybrid of HYBRID_SPECIES){
  const record=await selectedHybrid(page,hybrid),cost=hybridCost(hybrid),before=await read(page);
  // Compare canonical content; visual uppercase tags must not change game-data checks.
  assert.equal(await record.getByText(hybrid.role,{exact:true}).textContent(),hybrid.role);
  const text=await record.textContent();assert.ok(text.includes(hybrid.ability));
  assert.ok(text.includes(money(cost.bones)+' Bones'));assert.ok(text.includes(cost.shards+' Shards'));
  const progress=record.getByRole('progressbar',{name:hybrid.name+' DNA: '+cost.dna+' of '+cost.dna,exact:true});
  assert.equal(await progress.getAttribute('value'),String(cost.dna));assert.equal(await progress.getAttribute('max'),String(cost.dna));
  await decodedArtwork(record.getByRole('img',{name:hybrid.name+' · '+hybrid.species,exact:true}),sourcesFor(hybrid),server,observed);
  if(hybrid.bossId==='apex-chimera'){
   await layout(page,viewport,[record]);await screenshot(page,label,'dna-dossier',viewport,{target:page.locator('#hybrid-selected')});
   const opener=record.getByRole('button',{name:'View artwork',exact:true});await opener.click();
   const dialog=page.getByRole('dialog',{name:hybrid.name,exact:true}),close=dialog.getByRole('button',{name:'Close artwork',exact:true});
   await dialog.waitFor();assert.equal(await close.evaluate(element=>document.activeElement===element),true);
   await decodedArtwork(dialog.getByRole('img',{name:hybrid.name+' · '+hybrid.species,exact:true}),sourcesFor(hybrid),server,observed);
   await page.keyboard.press('Tab');assert.equal(await close.evaluate(element=>document.activeElement===element),true,'Artwork tab stays in modal');
   await page.keyboard.press('Shift+Tab');assert.equal(await close.evaluate(element=>document.activeElement===element),true);
   await layout(page,viewport,[dialog]);await screenshot(page,label,'dna-artwork',viewport,{clearFocus:false});
   await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
   assert.equal(await opener.evaluate(element=>document.activeElement===element),true,'Artwork Escape must restore trigger focus');
   assert.deepEqual(protect(await read(page)),protect(before),'Viewing art must not spend evolution materials');
  }
  const evolve=record.getByRole('button',{name:'EVOLVE HYBRID',exact:true});assert.equal(await evolve.isEnabled(),true);
  // Exercise the real action through the button; no direct save mutation or resolver call.
  await evolve.click();
  await page.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)).dinos.find(d=>d.id===id)?.owned,{key:SAVE_KEY,id:hybrid.id});
  if(viewport.width<=760){
   const notice=page.locator('.outpost-shell > .toast');await notice.waitFor();
   const messageBox=await notice.boundingBox(),navigationBox=await page.getByRole('complementary',{name:'Primary activities',exact:true}).boundingBox();
   assert.ok(messageBox&&navigationBox&&messageBox.y+messageBox.height<=navigationBox.y,'Evolution feedback must not cover phone navigation');
  }
  const after=await read(page);assert.equal(after.bones,before.bones-cost.bones);assert.equal(after.shards,before.shards-cost.shards);
  assert.equal(after.genetics.dna[hybrid.bossId],before.genetics.dna[hybrid.bossId]-cost.dna);
  assert.deepEqual(after.dinos,before.dinos.map(dino=>dino.id===hybrid.id?{...dino,owned:true}:dino));
  assert.deepEqual(after.active,before.active);assert.deepEqual(after.formation,before.formation);assert.equal(after.stage,before.stage);
  const evolved=record.getByRole('button',{name:'✓ EVOLVED',exact:true});assert.equal(await evolved.isDisabled(),true);
  // A disabled repeat cannot invoke a second purchase, even via an element click.
  await evolved.evaluate(button=>button.click());assert.deepEqual(protect(await read(page)),protect(after));
 }
 const before=protect(await read(page));await page.reload({waitUntil:'domcontentloaded'});await screenReady(page,'overview');await navigate(page,'genetics');
 for(const hybrid of HYBRID_SPECIES){const record=await selectedHybrid(page,hybrid);assert.equal(await record.getByRole('button',{name:'✓ EVOLVED',exact:true}).isDisabled(),true);}
 assert.deepEqual(protect(await read(page)),before,'Evolved companions and deductions must persist after reload');
}
async function lockedDnaCase({page},viewport,{stageLocked=false}={}){
 await navigate(page,'genetics');const before=protect(await read(page));
 for(const hybrid of HYBRID_SPECIES){
  const record=await selectedHybrid(page,hybrid),label=stageLocked?'REACH STAGE '+money(hybrid.unlock):'COLLECT GENETIC MATERIALS';
  const button=record.getByRole('button',{name:label,exact:true});assert.equal(await button.isDisabled(),true);
  await button.evaluate(element=>element.click());assert.deepEqual(protect(await read(page)),before);
 }
 await page.getByRole('textbox',{name:'Search hybrid blueprints',exact:true}).fill('no such specimen');
 await page.getByText('No blueprints match this search.',{exact:true}).waitFor();assert.equal(await page.locator('[data-hybrid-id]').count(),0);
 await layout(page,viewport);assert.deepEqual(protect(await read(page)),before);
}
async function sanctuaryCase({page,observed},label,viewport,server){
 await navigate(page,'roster');const before=protect(await read(page));
 const cards=page.locator('[data-gallery-companion-id]'),pages=page.getByRole('navigation',{name:'Collection pages',exact:true});
 assert.equal(await cards.count(),24);const first=await cards.evaluateAll(nodes=>nodes.map(node=>node.dataset.galleryCompanionId));
 await pages.getByRole('button',{name:'Next',exact:true}).click();assert.equal(await cards.count(),24);
 const second=await cards.evaluateAll(nodes=>nodes.map(node=>node.dataset.galleryCompanionId));assert.ok(second.every(id=>!first.includes(id)));
 await pages.getByRole('button',{name:'Previous',exact:true}).click();assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(node=>node.dataset.galleryCompanionId)),first);
 const search=page.getByRole('textbox',{name:'Search dinosaurs',exact:true});
 for(const id of ['raptor','tri','anky']){
  const definition=species.find(entry=>entry.id===id);await search.fill(definition.species);
  await page.locator('[data-gallery-companion-id="'+id+'"]').click();
  const record=page.locator('article[data-companion-id="'+id+'"]');await record.waitFor();
  await decodedArtwork(record.getByRole('img',{name:definition.species,exact:true}),['./art/stone-wild/'+painted[id]],server,observed);
 }
 await search.fill('');await layout(page,viewport,[page.getByRole('region',{name:'Dinosaur collection',exact:true})]);
 await screenshot(page,label,'sanctuary',viewport,{target:page.getByRole('region',{name:'Dinosaur collection',exact:true})});
 assert.deepEqual(protect(await read(page)),before,'Gallery filters and pages must not alter companions');
 await search.fill('Moss Twin');assert.equal(await cards.count(),2);
 for(const id of twinIds){
  await page.locator('[data-gallery-companion-id="'+id+'"]').click();
  const selected=page.locator('article[data-companion-id="'+id+'"]');await selected.waitFor();
  const opener=selected.getByRole('button',{name:'View Moss Twin companion record',exact:true});await opener.click();
  const dossier=page.getByRole('region',{name:'Individual companion record',exact:true});await dossier.waitFor();
  assert.equal(await dossier.getAttribute('data-record-id'),id);await dossier.getByText('Individual ID: '+id,{exact:true}).waitFor();
  await decodedArtwork(dossier.getByRole('img',{name:'Velociraptor',exact:true}),['./art/stone-wild/raptor.webp'],server,observed);
  await layout(page,viewport,[dossier]);await screenshot(page,label,'companion-'+id,viewport,{target:dossier});
  await dossier.focus();await page.keyboard.press('Escape');await dossier.waitFor({state:'detached'});
  assert.equal(await opener.evaluate(element=>document.activeElement===element),true,'Dossier Escape must restore the specific companion trigger');
 }
 const secondRecord=page.locator('article[data-companion-id="'+twinIds[1]+'"]');
 await secondRecord.getByRole('button',{name:'View Moss Twin companion record',exact:true}).click();
 const dossier=page.getByRole('region',{name:'Individual companion record',exact:true});
 await dossier.getByRole('textbox',{name:'Companion name',exact:true}).fill('Moss Two');
 await dossier.getByRole('button',{name:'Save companion name',exact:true}).click();
 await page.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)).dinos.find(d=>d.id===id)?.name==='Moss Two',{key:SAVE_KEY,id:twinIds[1]});
 const after=await read(page);assert.equal(after.dinos.find(d=>d.id===twinIds[0]).name,'Moss Twin');
 assert.deepEqual(after.dinos,before.dinos.map(dino=>dino.id===twinIds[1]?{...dino,name:'Moss Two'}:dino));
 assert.equal(after.bones,before.bones);assert.deepEqual(after.active,before.active);assert.deepEqual(after.formation,before.formation);
}
async function encounterCase({page,observed},label,viewport,server){
 const seed=await read(page),encounter=encounters[seed.stage-1];await navigate(page,'world');
 const panel=page.getByRole('region',{name:'Selected expedition encounter',exact:true});
 assert.equal(await panel.getAttribute('data-stage'),String(encounter.global));
 await panel.getByRole('heading',{name:encounter.name,exact:true}).waitFor();
 await decodedArtwork(panel.getByRole('img',{name:encounter.enemy,exact:true}),['./art/stone-wild/veilstalker.webp'],server,observed);
 assert.deepEqual(await panel.locator('[data-companion-id]').evaluateAll(nodes=>nodes.map(node=>node.dataset.companionId)),seed.formation);
 assert.ok((await panel.textContent()).includes(money(encounter.reward)+' Bones'));
 await layout(page,viewport,[panel]);await screenshot(page,label,'encounter',viewport,{target:panel});
 assert.deepEqual(protect(await read(page)),protect(seed),'Inspecting encounter must not start combat or spend resources');
 await panel.getByRole('button',{name:'ENTER AUTO BATTLE',exact:true}).click();
 const battle=page.getByRole('dialog');await battle.waitFor();
 const pause=battle.getByRole('button',{name:'Pause battle',exact:true});
 if(await pause.isVisible()){
  await pause.press('Enter');
  await battle.getByRole('button',{name:'Resume battle',exact:true}).waitFor();
 }else{
  // A completed real fight retains its artwork behind the Battle details view.
  await battle.getByRole('navigation',{name:'Battle result views',exact:true}).getByRole('button',{name:'Battle details',exact:true}).click();
 }
 await decodedArtwork(battle.getByRole('img',{name:encounter.enemy,exact:true}),['./art/stone-wild/veilstalker.webp'],server,observed,{animated:true});
 await screenshot(page,label,'mutant-battle',viewport,{clearFocus:false});
}

async function main(){
 checkFixtures();fs.mkdirSync(out,{recursive:true});
 assert.ok(process.env.PLAYWRIGHT_MODULE,'PLAYWRIGHT_MODULE must point to the pinned native Playwright package');
 const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
 const server=await startServer();
 try{
  for(const [label,engine,viewport] of [
   ['chromium-desktop',chromium,{width:1440,height:1000}],
   ['webkit-mobile390',webkit,{width:390,height:844}],
   ['webkit-mobile320',webkit,{width:320,height:720}],
  ]){
   const browser=await engine.launch();
   try{
    await runCase(browser,label,viewport,'navigation-all-23',server,baseSave(),context=>navigationCase(context,label,viewport));
    await runCase(browser,label,viewport,'six-hybrid-evolutions',server,dnaSave(),context=>dnaCase(context,label,viewport,server));
    await runCase(browser,label,viewport,'dna-materials-locked',server,dnaSave({funded:false}),context=>lockedDnaCase(context,viewport));
    await runCase(browser,label,viewport,'dna-frontier-locked',server,dnaSave({stage:1}),context=>lockedDnaCase(context,viewport,{stageLocked:true}));
    await runCase(browser,label,viewport,'sanctuary-identity-pagination',server,sanctuarySave(),context=>sanctuaryCase(context,label,viewport,server));
    await runCase(browser,label,viewport,'selected-mutant-and-battle',server,encounterSave(),context=>encounterCase(context,label,viewport,server));
    await runCase(browser,label,viewport,'drawer-download-failure',server,baseSave(),async({page})=>{
     const before=protect(await read(page)),open=page.getByRole('button',{name:'Open navigation',exact:true});await open.click();
     const dialog=page.getByRole('dialog',{name:'All activities',exact:true});
     await dialog.getByRole('alert').getByRole('heading',{name:'Activities could not be loaded.',exact:true}).waitFor();
     await layout(page,viewport,[dialog]);await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
     assert.equal(await open.evaluate(element=>document.activeElement===element),true);
     assert.deepEqual(protect(await read(page)),before);
    },{failDrawer:true});
    await runCase(browser,label,viewport,'portrait-failure-fallback',server,sanctuarySave(),async({page})=>{
     await navigate(page,'roster');const before=protect(await read(page));
     await page.getByRole('textbox',{name:'Search dinosaurs',exact:true}).fill('Velociraptor');
     // Raptor is also in the unfiltered page. Wait for this query's three exact
     // results and its scroll reset before the real pointer interaction.
     await page.waitForFunction(expected=>{
      const browser=document.querySelector('[aria-label="Companion browser"]');
      const ids=Array.from(browser?.querySelectorAll('[data-gallery-companion-id]')||[],node=>node.dataset.galleryCompanionId);
      return JSON.stringify(ids)===JSON.stringify(expected)&&browser.scrollTop===0;
     },[...twinIds,'raptor']);
     const card=page.locator('[data-gallery-companion-id="raptor"]');await card.click();
     await page.waitForFunction(()=>document.querySelector('[data-gallery-companion-id="raptor"]')?.getAttribute('aria-pressed')==='true');
     const record=page.locator('article[data-companion-id="raptor"]');await record.waitFor();await record.scrollIntoViewIfNeeded();
     await page.waitForFunction(()=>document.querySelector('article[data-companion-id="raptor"] .silhouette')?.textContent?.trim().length>0);
     assert.equal(await record.getByRole('img',{name:'Velociraptor',exact:true}).count(),0);
     assert.equal(await record.getByRole('button',{name:'View Swift companion record',exact:true}).isEnabled(),true);
     await layout(page,viewport,[record]);assert.deepEqual(protect(await read(page)),before);
    },{failRaptor:true});
   }finally{await browser.close();}
  }
 }finally{
  fs.writeFileSync(new URL('stone-wild-browser-results.json',out),JSON.stringify(results,null,2));await server.close();
 }
 const failures=results.filter(result=>!result.ok);
 assert.equal(failures.length,0,'Stone & Wild native browser acceptance failed: '+failures.map(result=>result.browser+'/'+result.test).join(', '));
 console.log('PASS Stone & Wild native browser acceptance: '+results.length+' cases');
}
if(process.argv.includes('--check-fixtures'))checkFixtures();else await main();
