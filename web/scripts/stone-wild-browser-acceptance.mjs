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
import {newSave,restore,encounters,biomes,species,art,money} from '../src/game.js';
import {operationReview,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
import {gearUpgradeCost} from '../src/equipment.js';
import {journeyView} from '../src/journey.js';
import {encodeSave,decodeSave} from '../src/saveEncoding.js';
import {HYBRID_SPECIES,hybridCost} from '../src/genetics.js';
import {forgeHybrid} from '../src/geneticsTransactions.js';
import {applySpeciesPortraits,STONE_WILD_PORTRAITS} from '../src/speciesPortraits.js';
import {ROSTER_ART_REVISION} from '../src/rosterPortraits.generated.js';
import {creatureArtworkSources,encounterArtworkId} from '../src/creatureArtwork.js';
import {PORTRAIT_MANIFEST_URL,requireCompletePortraitAssets} from './lib/portrait-catalog.mjs';
import {OUTPOST_NAV} from '../src/outpostNavigation.js';
import {sanctuaryView} from '../src/sanctuaryView.js';

const SAVE_KEY='primalbound-independent-v2';
const out=new URL('../../evidence/',import.meta.url);
const results=[];
const painted={raptor:'raptor.webp',tri:'trike.webp',anky:'anky.webp',
 'hybrid-apex-chimera':'veilstalker.webp','hybrid-abyss-splicer':'tidefang.webp',
 'hybrid-ironjaw':'ironhide.webp','hybrid-twin-rex':'bicephalon.webp'};
const twinIds=['bred-stone-wild-one','bred-stone-wild-two'];
const rosterTwinIds=['bred-roster-art-one','bred-roster-art-two'];
const representativeIds=['comps','ark-argentavis','ark-mosasaurus','ark-direwolf','ark-arthropluera',
 'ark-basilisk','ark-wyvern','hybrid-void-stalker','hybrid-frosthowl'];
let portraitManifest;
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
// Device persistence may compact fossil and chronicle records. Compare gameplay
// state after the same strict decoder used by the real application's restore.
const read=async page=>decodeSave(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),SAVE_KEY));
const protect=save=>Object.fromEntries(['stage','bones','shards','essence','dinos','inventory','active','formation','genetics'].map(key=>[key,save[key]]));
const escapeRegExp=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const drawerChunk=url=>/\/assets\/ActivityNavigationDrawer-[^/]+\.js(?:\?|$)/.test(url);
const sourcesFor=hybrid=>[art.creature[hybrid.id]];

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
function rosterArtSave(){
 const save=sanctuarySave(),parent=save.dinos.find(dino=>dino.id==='ark-direwolf');
 for(const [index,id] of rosterTwinIds.entries())save.dinos.push({...parent,id,speciesId:parent.id,name:'Willow Twin',
  level:12+index*20,genes:['adapt'],generation:1,parents:[parent.id,'raptor'],hatchedAt:Date.now()});
 return save;
}
function encounterSave(bossId='apex-chimera'){
 const save=baseSave();save.stage=encounters.find(encounter=>encounter.mutation?.id===bossId).global;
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
  assert.equal(sourcesFor(hybrid).length,1);assert.ok(sourcesFor(hybrid)[0]);
 }
 const restored=restore(sanctuarySave()),twins=restored.dinos.filter(d=>twinIds.includes(d.id));
 assert.equal(twins.length,2);assert.equal(twins[0].name,twins[1].name);
 assert.ok(twins.every(d=>d.speciesId==='raptor'&&d.owned));
 assert.equal(sanctuaryView(restored).items.length,24);assert.equal(sanctuaryView(restored,{page:2}).items.length,24);
 assert.equal(sanctuaryView(restored,{query:'Moss Twin'}).items.length,2);
 portraitManifest=requireCompletePortraitAssets();
 assert.deepEqual(JSON.parse(fs.readFileSync(PORTRAIT_MANIFEST_URL,'utf8')),portraitManifest);
 assert.equal(ROSTER_ART_REVISION,portraitManifest.revision);
 const artworkSave=restore(rosterArtSave()),artTwins=artworkSave.dinos.filter(dino=>rosterTwinIds.includes(dino.id));
 assert.equal(artTwins.length,2);assert.ok(artTwins.every(dino=>dino.speciesId==='ark-direwolf'&&dino.owned));
 assert.equal(new Set(representativeIds.map(id=>species.find(row=>row.id===id)?.group)).size,8);
 for(const id of representativeIds)assert.ok(artworkSave.dinos.some(dino=>dino.id===id&&dino.owned));
 for(const id of ['void-stalker','frosthowl'])assert.equal(encounters[restore(encounterSave(id)).stage-1].mutation.id,id);
 checkFieldworkFixtures();
 const encounter=encounters[restore(encounterSave()).stage-1];
 assert.equal(encounter.mutation.id,'apex-chimera');assert.ok(encounter.mutation.parts.length);
 console.log('PASS Stone & Wild fixtures: 172 exact raster assets, six real evolution transactions, stable offspring IDs, eight creature groups, 24-card pages and mutant encounters');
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
async function runCase(browser,label,viewport,name,server,seed,run,{failDrawer=false,failRaptor=false,failPortrait=null}={}){
 const context=await browser.newContext({viewport}),errors=[],requests=[],observed=new Map();
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==server.origin||failDrawer&&drawerChunk(url.href)||failRaptor&&url.pathname.endsWith('/art/stone-wild/raptor.webp')||failPortrait&&url.pathname.endsWith(failPortrait))return route.abort();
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
async function allArtworkCase({page},label,server){
 const decoded=await page.evaluate(async({manifest,base})=>{
  const check=(condition,message)=>{if(!condition)throw new Error(message);};
  const receipt=await fetch(new URL('art/stone-wild/roster-manifest.json?v='+manifest.revision,base));
  check(receipt.ok,'Public portrait manifest failed to load');
  check(JSON.stringify(await receipt.json())===JSON.stringify(manifest),'Served portrait receipts do not match the reviewed source');
  const queue=[...manifest.portraits],decoded=[];
  async function worker(){
   while(queue.length){
    const row=queue.shift(),src=row.src+(row.batch==='roster-completion'?'?v='+manifest.revision:''),response=await fetch(new URL(src,base));
    check(response.ok,row.id+': portrait request failed');
    check((response.headers.get('content-type')||'').split(';')[0]==='image/'+row.format,row.id+': incorrect image MIME type');
    const bytes=await response.arrayBuffer();check(bytes.byteLength===row.bytes,row.id+': image byte length changed');
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),byte=>byte.toString(16).padStart(2,'0')).join('');
    check(hash===row.sha256,row.id+': wrong image bytes were served');
    // Decode the same-origin URL used by the game. The production CSP correctly
    // disallows blob: images; the response bytes above remain hash-verified.
    const image=new Image();
    try{
     image.src=new URL(src,base).href;
     try{await image.decode();}catch(error){throw new Error(row.id+': portrait failed native decoding: '+String(error));}
     check(image.naturalWidth===row.width&&image.naturalHeight===row.height,row.id+': decoded image dimensions differ');
     let alpha=null;
     if(row.batch==='roster-completion'){
      const canvas=document.createElement('canvas');canvas.width=row.width;canvas.height=row.height;
      const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
      const pixels=context.getImageData(0,0,row.width,row.height).data,total=row.width*row.height;
      let transparent=0,visible=0,maxAlpha=0,left=row.width,top=row.height,right=-1,bottom=-1;
      for(let pixel=0;pixel<total;pixel++){
       const value=pixels[pixel*4+3];maxAlpha=Math.max(maxAlpha,value);if(value<8)transparent++;
       // Near-zero encoder specks do not define the visible subject's boundary.
       if(value>32){visible++;const x=pixel%row.width,y=Math.floor(pixel/row.width);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
      }
      check(maxAlpha>=128&&visible/total>0.02,row.id+': image is blank or its subject is too faint/small');
      check(transparent/total>=0.08,row.id+': image lacks a real transparent cutout background');
      check(left>=2&&top>=2&&right<=row.width-3&&bottom<=row.height-3,row.id+': visible subject touches a canvas edge');
      alpha={max:maxAlpha,transparentFraction:transparent/total,visibleFraction:visible/total,bounds:{left,top,right,bottom}};
      canvas.width=0;canvas.height=0;
     }
     decoded.push({id:row.id,src,bytes:row.bytes,sha256:hash,width:image.naturalWidth,height:image.naturalHeight,alpha});
    }finally{image.src='';}
   }
  }
  await Promise.all(Array.from({length:6},worker));return decoded.sort((a,b)=>a.id.localeCompare(b.id));
 },{manifest:portraitManifest,base:server.base});
 assert.equal(decoded.length,172);assert.equal(decoded.filter(row=>row.alpha).length,119);
 fs.writeFileSync(new URL('roster-image-receipts-'+label+'.json',out),JSON.stringify({revision:portraitManifest.revision,decoded},null,2));
}

async function rosterArtworkCase({page,requests,observed},label,viewport,server){
 const before=protect(await read(page));
 const startupPictures=new Set(requests.filter(url=>new URL(url).pathname.includes('/art/stone-wild/roster/')));
 assert.ok(startupPictures.size<=24,'Startup must not eagerly request the full 119-image completion batch');
 await navigate(page,'roster');
 assert.equal(await page.locator('[data-gallery-companion-id]').count(),24);
 assert.equal(await page.locator('[data-gallery-companion-id] img').evaluateAll(images=>images.length>0&&images.every(image=>image.loading==='lazy')),true,'Gallery portraits must remain lazy');
 const search=page.getByRole('textbox',{name:'Search dinosaurs',exact:true});
 for(const id of representativeIds){
  const creature=species.find(row=>row.id===id);await search.fill(creature.species);
  await page.locator('[data-gallery-companion-id="'+id+'"]').click();
  const record=page.locator('article[data-companion-id="'+id+'"]');await record.waitFor();
  const portrait=record.getByRole('img',{name:creature.species,exact:true});
  await decodedArtwork(portrait,[art.creature[id]],server,observed);
  assert.equal(await portrait.getAttribute('loading'),'lazy');
  assert.equal(await record.locator('.silhouette,.pb-species-art--hybrid').count(),0,'Healthy species must never show a glyph/composite');
  await layout(page,viewport,[record]);await screenshot(page,label,'roster-'+id,viewport,{target:record});
 }
 await search.fill('Willow Twin');assert.equal(await page.locator('[data-gallery-companion-id]').count(),2);
 for(const id of rosterTwinIds){
  await page.locator('[data-gallery-companion-id="'+id+'"]').click();
  const selected=page.locator('article[data-companion-id="'+id+'"]');await selected.waitFor();
  const opener=selected.getByRole('button',{name:'View Willow Twin companion record',exact:true});await opener.click();
  const dossier=page.getByRole('region',{name:'Individual companion record',exact:true});await dossier.waitFor();
  assert.equal(await dossier.getAttribute('data-record-id'),id);await dossier.getByText('Individual ID: '+id,{exact:true}).waitFor();
  await decodedArtwork(dossier.getByRole('img',{name:'Direwolf',exact:true}),[art.creature['ark-direwolf']],server,observed);
  await layout(page,viewport,[dossier]);await screenshot(page,label,id,viewport,{target:dossier});
  await dossier.focus();await page.keyboard.press('Escape');await dossier.waitFor({state:'detached'});
  assert.equal(await opener.evaluate(element=>document.activeElement===element),true);
 }
 await navigate(page,'codex');
 const codexSearch=page.getByRole('textbox',{name:'Search Creature Codex',exact:true});
 for(const id of representativeIds){
  const creature=species.find(row=>row.id===id);await codexSearch.fill(creature.species);
  await page.getByRole('button',{name:'Inspect '+creature.species,exact:true}).click();
  const record=page.getByRole('article',{name:creature.species+' species record',exact:true});await record.waitFor();
  await decodedArtwork(record.getByRole('img',{name:creature.species,exact:true}),[art.creature[id]],server,observed);
  assert.equal(await record.getByText('Portrait pending',{exact:true}).count(),0);
  assert.equal(await record.locator('.silhouette,.pb-species-art--hybrid').count(),0);
  await layout(page,viewport,[record]);
  if(['ark-argentavis','ark-mosasaurus','hybrid-void-stalker'].includes(id))await screenshot(page,label,'codex-'+id,viewport,{target:record});
 }
 assert.deepEqual(protect(await read(page)),before,'Inspecting art must preserve individual companions, resources and formation');
}

async function rosterArtworkFailureCase({page,observed},viewport,server){
 await navigate(page,'roster');const before=protect(await read(page)),search=page.getByRole('textbox',{name:'Search dinosaurs',exact:true});
 await search.fill('Direwolf');await page.locator('[data-gallery-companion-id="ark-direwolf"]').click();
 const record=page.locator('article[data-companion-id="ark-direwolf"]');await record.waitFor();await record.scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>document.querySelector('article[data-companion-id="ark-direwolf"] .silhouette')?.textContent?.trim().length>0);
 assert.equal(await record.getByRole('img',{name:'Direwolf',exact:true}).count(),0);
 assert.equal(await record.getByRole('button',{name:'View Direwolf companion record',exact:true}).isEnabled(),true);
 await layout(page,viewport,[record]);
 await search.fill('Compsognathus');await page.locator('[data-gallery-companion-id="comps"]').click();
 const recovered=page.locator('article[data-companion-id="comps"]');await recovered.waitFor();
 await decodedArtwork(recovered.getByRole('img',{name:'Compsognathus',exact:true}),[art.creature.comps],server,observed);
 assert.deepEqual(protect(await read(page)),before,'Image failure and recovery must not alter the save');
}

async function encounterCase({page,observed},label,viewport,server){
 const seed=await read(page),encounter=encounters[seed.stage-1];await navigate(page,'world');
 const expected=creatureArtworkSources(encounterArtworkId(encounter),art);assert.equal(expected.length,1);
 const panel=page.getByRole('region',{name:'Selected expedition encounter',exact:true});
 assert.equal(await panel.getAttribute('data-stage'),String(encounter.global));
 await panel.getByRole('heading',{name:encounter.name,exact:true}).waitFor();
 await decodedArtwork(panel.getByRole('img',{name:encounter.enemy,exact:true}),expected,server,observed);
 assert.deepEqual(await panel.locator('[data-companion-id]').evaluateAll(nodes=>nodes.map(node=>node.dataset.companionId)),seed.formation);
 assert.ok((await panel.textContent()).includes(money(encounter.reward)+' Bones'));
 await layout(page,viewport,[panel]);await screenshot(page,label,'encounter-'+encounter.mutation.id,viewport,{target:panel});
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
 await decodedArtwork(battle.getByRole('img',{name:encounter.enemy,exact:true}),expected,server,observed,{animated:true});
 await screenshot(page,label,'mutant-battle-'+encounter.mutation.id,viewport,{clearFocus:false});
}


function checkFieldworkFixtures(){
 const planning=restore(fieldworkSave());
 assert.deepEqual(planning.active,['raptor']);
 const fossilSave={...planning,researchArchive:{fossilCount:3,insight:2,projects:{},fossils:{raptor:{skull:1,vertebra:1,limb:1,'rare-specimen':0}}}};
 const encoded=encodeSave(fossilSave);
 assert.equal(Array.isArray(encoded.researchArchive.fossils.raptor),true,'Fixture must exercise compact fossil persistence');
 assert.deepEqual(decodeSave(JSON.parse(JSON.stringify(encoded))).researchArchive,fossilSave.researchArchive);
 for(const status of ['ready','interrupted']){
  const save=restore(heldOperationSave(status)),active=save.operations.active;
  assert.equal(active.status,status);assert.ok(active.cargo.length>0);
  assert.deepEqual(active.snapshot.party.map(dino=>dino.id),twinIds);
  const result=extractOperation(save,active.id);assert.equal(result.ok,true,result.reason);
  assert.equal(result.save.bones-save.bones,active.cargo.reduce((total,item)=>total+item.bones,0));
  assert.equal(extractOperation(result.save,active.id).ok,false);
 }
 const gear=restore(equipmentSave());assert.equal(gear.inventory.items.filter(item=>item.uid.startsWith('ui2-gear-')).length,27);
 assert.equal(gear.inventory.equipped[twinIds[1]],undefined);
 const habitat=restore(habitatSave());assert.deepEqual(habitat.active,['rex']);
 assert.equal(habitat.sanctuaryHabitats,undefined);assert.equal(journeyView(planning).goals.find(goal=>goal.id==='first-trail').reward.bones,150);
 console.log('PASS Fieldwork UI fixtures: authentic frozen ready/interrupted cargo, distinct crew, 27 spare items, available family and one-time milestones');
}
function fieldworkSave(){
 const save=sanctuarySave();save.stage=151;save.active=['raptor'];save.formation=['raptor'];
 save.idle={...save.idle,herbs:100,stones:100};return save;
}
function heldOperationSave(status='ready'){
 let save=restore(fieldworkSave());const now=Date.now();
 const review=operationReview(save,{typeId:'survey',biomeId:biomes[0].id,modifierId:'none',supply:'ration',crew:[...twinIds]},{biomes,encounters,now});
 assert.equal(review.ok,true,review.reason);
 const dispatched=dispatchOperation(save,review,now);assert.equal(dispatched.ok,true,dispatched.reason);save=dispatched.save;
 const count=status==='ready'?save.operations.active.nodes.length:2;
 for(let i=0;i<count;i++){
  const started=startOperationNode(save,save.operations.active.id);assert.equal(started.ok,true,started.reason);
  const resolved=resolveOperationNode(started.save,save.operations.active.id,status==='ready'||i===0);
  assert.equal(resolved.ok,true,resolved.reason);save=resolved.save;
 }
 assert.equal(save.operations.active.status,status);return save;
}
function equipmentSave(){
 const save=fieldworkSave();
 for(let i=0;i<27;i++)save.inventory.items.push({uid:'ui2-gear-'+String(i).padStart(2,'0'),baseId:'bone-claws',level:1,obtainedAt:Date.now()+i});
 return save;
}
function habitatSave(){
 const save=sanctuarySave();save.active=['rex'];save.formation=['rex'];return save;
}
async function savedValue(page,path,value){
 await page.waitForFunction(({key,path,value})=>{
  const save=JSON.parse(localStorage.getItem(key));
  return JSON.stringify(path.split('.').reduce((current,key)=>current?.[key],save))===JSON.stringify(value);
 },{key:SAVE_KEY,path,value});
}
async function operationSection(page,id){
 const select=page.getByRole('combobox',{name:'Operations section',exact:true});
 if(await select.isVisible())await select.selectOption(id);
 else {
  const labels={discoveries:'Discoveries & Relics',outlooks:'Regional Outlooks',ancients:'Ancient Hunts',operations:'Operations',challenges:'Challenge Board',archive:'Fossil Archive',research:'Outpost Research',history:'Field log'};
  await page.getByRole('navigation',{name:'Operations records',exact:true}).getByRole('button',{name:labels[id],exact:true}).click();
 }
}
async function operationsPlanningCase({page,observed},label,viewport,server){
 await navigate(page,'operations');const before=await read(page);
 const crew=page.getByLabel('Operation crew browser',{exact:true});
 assert.equal(await crew.locator('button').count(),24);
 const originalIds=await crew.locator('button').evaluateAll(nodes=>nodes.map(node=>node.dataset.companionId));
 await page.getByRole('button',{name:'Next crew page',exact:true}).click();
 const nextIds=await crew.locator('button').evaluateAll(nodes=>nodes.map(node=>node.dataset.companionId));
 assert.equal(nextIds.some(id=>originalIds.includes(id)),false);
 await page.getByRole('textbox',{name:'Search operation crew',exact:true}).fill('raptor');
 await crew.locator('[data-companion-id="raptor"]').click();
 await page.getByRole('textbox',{name:'Search operation crew',exact:true}).fill('Moss Twin');
 await page.waitForFunction(()=>document.querySelectorAll('.crew-cards button').length===2);
 for(const id of twinIds)await crew.locator('[data-companion-id="'+id+'"]').click();
 await page.getByRole('combobox',{name:/^Field supplies/}).selectOption('ration');
 await decodedArtwork(crew.locator('[data-companion-id="'+twinIds[1]+'"] .portrait'),['./art/stone-wild/raptor.webp'],server,observed);
 assert.deepEqual(protect(await read(page)),protect(before),'Planning must not spend or change companions');
 assert.equal((await read(page)).idle.herbs,before.idle.herbs);
 const review=page.locator('.op-review'),dispatch=page.getByRole('button',{name:'DISPATCH CREW',exact:true});
 await layout(page,viewport,[page.locator('.sw-dispatch-terms'),review]);
 const reviewGeometry=await review.evaluate(element=>{
  const card=element.getBoundingClientRect(),copy=element.firstElementChild.getBoundingClientRect(),button=element.querySelector('button').getBoundingClientRect();
  return {card:{left:card.left,right:card.right,top:card.top,bottom:card.bottom},copyWidth:copy.width,button:{left:button.left,right:button.right,top:button.top,bottom:button.bottom,height:button.height}};
 });
 const {card,button}=reviewGeometry;
 assert.ok(button.left>=card.left&&button.right<=card.right+1&&button.top>=card.top&&button.bottom<=card.bottom+1,'Dispatch control must fit inside its review card: '+JSON.stringify(reviewGeometry));
 if(viewport.width>1200){
  assert.ok(button.height>=44&&button.height<=72,'Desktop dispatch control must retain a normal button height');
  assert.ok(reviewGeometry.copyWidth>=200,'Dispatch reward preview must retain readable space');
 }
 await screenshot(page,label,'operation-planning',viewport,{target:page.locator('.sw-dispatch-terms')});
 await screenshot(page,label,'operation-dispatch',viewport,{target:dispatch});
 if(viewport.width<768){
  const dispatchBox=await dispatch.boundingBox(),railBox=await page.getByRole('complementary',{name:'Primary activities',exact:true}).boundingBox();
  assert.ok(dispatchBox&&railBox&&dispatchBox.y>=0&&dispatchBox.y+dispatchBox.height<=railBox.y,'Dispatch control must be visible above phone navigation');
 }
 await dispatch.click();
 await page.getByRole('heading',{name:'Field team deployed',exact:true}).waitFor();
 await savedValue(page,'operations.active.crew',twinIds);
 const deployed=await read(page);
 assert.equal(deployed.idle.herbs,before.idle.herbs-2);assert.equal(deployed.idle.stones,before.idle.stones);
 assert.deepEqual(protect(deployed),protect(before));
 assert.equal(deployed.operations.active.cargo.length,0);assert.equal(deployed.operations.active.nodes.length,3);
 assert.deepEqual(deployed.operations.active.snapshot.party.map(d=>d.id),twinIds);
 assert.equal(await page.getByLabel('Deployed crew at dispatch',{exact:true}).locator('.sw-crew-portrait').count(),2);
 await operationSection(page,'history');
 await page.getByRole('button',{name:'Return to active operation',exact:true}).click();
 await page.getByRole('button',{name:'RETREAT · NO CARGO',exact:true}).waitFor();
 await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'operations');
 assert.deepEqual((await read(page)).operations.active.snapshot,deployed.operations.active.snapshot,'Frozen crew survives reload');
 await page.getByRole('button',{name:'RETREAT · NO CARGO',exact:true}).click();
 await savedValue(page,'operations.active',null);
 const ended=await read(page);
 assert.equal(ended.operations.history.length,1);assert.equal(ended.operations.history[0].bones,0);
 assert.equal(ended.idle.herbs,before.idle.herbs-2,'Retreat does not refund spent supplies');assert.equal(ended.bones,before.bones);
}
async function operationsCargoCase({page},label,viewport,status){
 await navigate(page,'operations');const before=await read(page),active=before.operations.active;
 assert.equal(active.status,status);const cargo=active.cargo.reduce((total,item)=>total+item.bones,0);
 const expected=extractOperation(before,active.id);assert.equal(expected.ok,true,expected.reason);
 await page.getByRole('heading',{name:status==='ready'?'Route complete':'Operation interrupted',exact:true}).waitFor();
 assert.match(await page.locator('.sw-field-status').innerText(),new RegExp(money(cargo)+' Bones held'));
 await layout(page,viewport,[page.locator('.op-active')]);
 await screenshot(page,label,'operation-'+status,viewport,{target:page.locator('.op-active')});
 assert.equal((await read(page)).bones,before.bones,'Opening held cargo must not award it');
 await page.getByRole('button',{name:'EXTRACT CARGO',exact:true}).click();await savedValue(page,'operations.active',null);
 const after=await read(page);
 assert.equal(after.bones,before.bones+cargo);assert.deepEqual(after.researchArchive,expected.save.researchArchive);
 assert.equal(after.operations.history.length,before.operations.history.length+1);
 assert.equal(after.operations.history.at(-1).cleared,active.cleared);
 assert.deepEqual(after.inventory,before.inventory);assert.deepEqual(after.dinos,before.dinos);
 await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'operations');
 assert.equal((await read(page)).bones,after.bones);assert.equal(await page.getByRole('button',{name:'EXTRACT CARGO',exact:true}).count(),0);
}
async function equipmentBenchCase({page,observed},label,viewport,server){
 await navigate(page,'equipment');const before=await read(page);
 const search=page.getByRole('textbox',{name:'Search other dinosaurs',exact:true});await search.fill('Moss Twin');
 const reserves=page.locator('.gear-reserve-list');assert.equal(await reserves.getByRole('button').count(),2);
 await reserves.locator('[data-companion-id="'+twinIds[1]+'"]').click();
 const dossier=page.getByRole('region',{name:'Selected companion equipment',exact:true});
 assert.equal(await dossier.getAttribute('data-companion-id'),twinIds[1]);assert.match(await dossier.innerText(),new RegExp(twinIds[1]));
 await decodedArtwork(dossier.locator('.gear-dino-portrait'),['./art/stone-wild/raptor.webp'],server,observed);
 const portraitFits=await dossier.locator('.gear-dino-portrait').evaluate(element=>{
  const frame=element.getBoundingClientRect(),image=element.querySelector('img').getBoundingClientRect();
  return image.width>0&&image.height>0&&image.left>=frame.left-1&&image.right<=frame.right+1&&image.top>=frame.top-1&&image.bottom<=frame.bottom+1;
 });
 assert.equal(portraitFits,true,'Selected companion artwork must fit completely inside its portrait frame');
 await page.getByRole('textbox',{name:'Search equipment',exact:true}).fill('Bone Claws');
 const browser=page.getByLabel('Equipment browser',{exact:true});
 assert.equal(await browser.locator('button').count(),24);
 const first=await browser.locator('button').evaluateAll(nodes=>nodes.map(node=>node.dataset.itemUid));
 await page.getByRole('navigation',{name:'Equipment pages',exact:true}).getByRole('button',{name:'Next',exact:true}).click();
 assert.equal(await browser.locator('button').count(),3);
 assert.equal((await browser.locator('button').evaluateAll(nodes=>nodes.map(node=>node.dataset.itemUid))).some(id=>first.includes(id)),false);
 await page.getByRole('navigation',{name:'Equipment pages',exact:true}).getByRole('button',{name:'Previous',exact:true}).click();
 await browser.locator('[data-item-uid="ui2-gear-00"]').click();
 const detail=page.getByRole('region',{name:'Selected equipment item',exact:true});
 await layout(page,viewport,[detail,dossier]);await screenshot(page,label,'armoury-bench',viewport,{target:dossier});
 assert.deepEqual(protect(await read(page)),protect(before),'Reading the bench must not equip or pay');
 await detail.getByRole('button',{name:'Lock Bone Claws',exact:true}).click();
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).inventory.items.find(i=>i.uid==='ui2-gear-00').locked===true,SAVE_KEY);
 await detail.getByRole('button',{name:'EQUIP',exact:true}).click();
 await savedValue(page,'inventory.equipped.'+twinIds[1]+'.fang','ui2-gear-00');
 let after=await read(page);assert.equal(after.inventory.equipped[twinIds[0]]?.fang,undefined);
 assert.deepEqual(after.active,before.active);assert.deepEqual(after.formation,before.formation);
 const cost=gearUpgradeCost(1);await detail.getByRole('button',{name:'UPGRADE',exact:true}).click();
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).inventory.items.find(i=>i.uid==='ui2-gear-00').level===2,SAVE_KEY);
 after=await read(page);assert.equal(after.bones,before.bones-cost.bones);assert.equal(after.idle.stones,before.idle.stones-cost.stones);
 assert.equal(after.inventory.items.find(i=>i.uid==='ui2-gear-00').locked,true);
 assert.equal(await detail.getByRole('button',{name:'BREAK DOWN',exact:true}).isEnabled(),false);
 await page.locator('.gear-equipped-slot').filter({hasText:'Bone Claws'}).getByRole('button',{name:'REMOVE',exact:true}).click();
 await savedValue(page,'inventory.equipped.'+twinIds[1]+'.fang',undefined);
 assert.equal(await detail.getByRole('button',{name:'BREAK DOWN',exact:true}).isEnabled(),false,'Unequipped protected gear remains safe');
 await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'equipment');
 const persisted=await read(page);assert.equal(persisted.inventory.items.find(i=>i.uid==='ui2-gear-00').level,2);
 assert.equal(persisted.inventory.items.find(i=>i.uid==='ui2-gear-00').locked,true);assert.deepEqual(persisted.dinos,before.dinos);
}
async function openMilestones(page){
 await navigate(page,'journal');
 const select=page.getByRole('combobox',{name:'Journal section',exact:true});
 if(await select.isVisible())await select.selectOption('milestones');
 else await page.getByRole('navigation',{name:'Expedition Journal sections',exact:true}).getByRole('button',{name:/^Journey milestones/}).click();
 await page.locator('.sw-journey').waitFor();
}
async function journeyMilestonesCase({page},label,viewport){
 await openMilestones(page);const before=await read(page);
 await page.getByRole('textbox',{name:'Search journey milestones',exact:true}).fill('First Trail');
 const goal=page.locator('[data-goal-id="first-trail"]');await goal.waitFor();
 await goal.getByRole('button',{name:'Pin First Trail',exact:true}).click();await savedValue(page,'journey.pinned','first-trail');
 await page.getByRole('button',{name:'Show this milestone',exact:true}).click();
 assert.equal(await page.locator('.jj-goal').count(),1);
 assert.equal(await goal.evaluate(element=>element===document.activeElement),true,'Showing a milestone focuses its revealed card');
 assert.deepEqual(protect(await read(page)),protect(before));
 await layout(page,viewport,[page.locator('.sw-journey')]);await screenshot(page,label,'journey-milestones',viewport,{target:page.locator('.sw-journey')});
 await goal.getByRole('button',{name:'Claim First Trail',exact:true}).click();
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).journey.claimed.includes('first-trail'),SAVE_KEY);
 assert.equal((await read(page)).bones,before.bones+150);assert.equal((await read(page)).journey.pinned,null);
 assert.equal(await goal.getByRole('button',{name:'Claim First Trail',exact:true}).isEnabled(),false);
 await page.getByRole('button',{name:'Clear milestone filters',exact:true}).click();
 const waiting=await read(page),reward=journeyView(waiting).reward;assert.ok(journeyView(waiting).ready.length>0);
 await page.getByRole('button',{name:'Claim ready journey rewards',exact:true}).click();
 await page.waitForFunction(key=>{
  const save=JSON.parse(localStorage.getItem(key));return save.journey.earned.every(id=>save.journey.claimed.includes(id));
 },SAVE_KEY);
 const claimed=await read(page);
 for(const key of ['bones','essence','shards'])assert.equal(claimed[key],waiting[key]+reward[key]);
 assert.equal(new Set(claimed.journey.claimed).size,claimed.journey.claimed.length);
 assert.deepEqual(claimed.dinos,before.dinos);assert.deepEqual(claimed.inventory,before.inventory);
 await page.reload({waitUntil:'domcontentloaded'});await openMilestones(page);
 assert.equal(await page.getByRole('button',{name:'Claim ready journey rewards',exact:true}).isEnabled(),false);
 assert.equal((await read(page)).bones,claimed.bones);
}
async function journeyRulesCase({page},label,viewport){
 await navigate(page,'world');await page.getByRole('button',{name:'Journey settings',exact:true}).click();
 const panel=page.getByRole('region',{name:'Auto Journey profiles and rules',exact:true});await panel.waitFor();
 const before=await read(page);
 await panel.getByRole('combobox',{name:'Journey profile',exact:true}).selectOption('safe');
 assert.deepEqual(protect(await read(page)),protect(before));assert.equal((await read(page)).journeyPowerMargin,before.journeyPowerMargin);
 await panel.getByRole('button',{name:'Apply Journey profile',exact:true}).click();await savedValue(page,'journeyPowerMargin',25);
 assert.equal((await read(page)).autoAdvance,false);assert.equal((await read(page)).journeyRunLimit,10);
 await panel.getByRole('button',{name:'Save Journey loadout',exact:true}).click();
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).journeyLoadout?.members?.length===1,SAVE_KEY);
 assert.match(await panel.getByRole('region',{name:'Saved Journey setup',exact:true}).innerText(),/1 companion in your saved formation/);
 await layout(page,viewport,[panel]);await screenshot(page,label,'journey-rules',viewport,{target:panel});
 await panel.getByRole('checkbox',{name:'Enable Auto Advance',exact:true}).check();
 await panel.getByRole('button',{name:'Prepare offline Journey',exact:true}).click();
 await page.waitForFunction(key=>Boolean(JSON.parse(localStorage.getItem(key)).offlineJourney),SAVE_KEY);
 assert.equal(await panel.getByRole('button',{name:'Apply Journey profile',exact:true}).isEnabled(),false);
 assert.equal(await panel.getByLabel('Maximum fights per Journey',{exact:true}).isEnabled(),false);
 assert.equal(await panel.getByRole('button',{name:'Apply Journey loadout',exact:true}).isEnabled(),false);
 assert.equal(await panel.getByRole('button',{name:'Resolve offline fights',exact:true}).isEnabled(),false);
 assert.match(await panel.locator('.sw-journey-offline-allowance').innerText(),/0\s*\/\s*20/);
 await panel.getByRole('button',{name:'Cancel offline Journey',exact:true}).click();await savedValue(page,'offlineJourney',undefined);
 assert.equal(await panel.getByRole('button',{name:'Apply Journey profile',exact:true}).isEnabled(),true);
 assert.deepEqual(protect(await read(page)),protect(before),'Profiles and prepare/cancel do not run battles or spend resources');
}
async function habitatsCase({page,observed},label,viewport,server){
 await navigate(page,'roster');
 await page.getByRole('navigation',{name:'Sanctuary workspaces',exact:true}).getByRole('button',{name:'Habitats',exact:true}).click();
 const panel=page.getByRole('region',{name:'Sanctuary Habitats',exact:true});await panel.waitFor();
 const before=await read(page),residents=panel.locator('[data-habitat-resident-id]');
 assert.equal(await residents.count(),24);
 const first=await residents.evaluateAll(nodes=>nodes.map(node=>node.dataset.habitatResidentId));
 await panel.getByRole('button',{name:'Next residents',exact:true}).click();
 assert.equal((await residents.evaluateAll(nodes=>nodes.map(node=>node.dataset.habitatResidentId))).some(id=>first.includes(id)),false);
 await panel.getByRole('textbox',{name:'Search habitat residents',exact:true}).fill('Moss Twin');
 assert.equal(await residents.count(),2);
 const second=panel.locator('[data-habitat-resident-id="'+twinIds[1]+'"]');
 await decodedArtwork(second.locator('.portrait'),['./art/stone-wild/raptor.webp'],server,observed);
 await second.getByRole('combobox').selectOption('Wetlands');await savedValue(page,'sanctuaryHabitats.'+twinIds[1],'Wetlands');
 assert.equal((await read(page)).sanctuaryHabitats?.[twinIds[0]],undefined);
 await panel.getByText('Habitat updated for Moss Twin.',{exact:true}).waitFor();
 assert.equal(await panel.getByLabel('Habitat residents',{exact:true}).evaluate(element=>element===document.activeElement),true,'Moving a resident restores focus to the remaining list');
 for(const id of [twinIds[0],'raptor']){
  await panel.getByRole('navigation',{name:'Habitat groups',exact:true}).getByRole('button',{name:/^Unassigned ·/}).click();
  await panel.getByRole('textbox',{name:'Search habitat residents',exact:true}).fill(id);
  await panel.locator('[data-habitat-resident-id="'+id+'"]').getByRole('combobox').selectOption('Wetlands');
  await savedValue(page,'sanctuaryHabitats.'+id,'Wetlands');
 }
 await panel.getByRole('navigation',{name:'Habitat groups',exact:true}).getByRole('button',{name:/^Wetlands ·/}).click();
 assert.equal(await residents.count(),3);assert.equal(await panel.getByRole('region',{name:'Family group',exact:true}).count(),1);
 assert.equal(await panel.locator('.habitat-decoration').getAttribute('data-unlocked'),'true');
 await layout(page,viewport,[panel]);await screenshot(page,label,'habitat-family',viewport,{target:panel.locator('.sw-habitat-location')});
 await screenshot(page,label,'habitat-resident',viewport,{target:panel.locator('[data-habitat-resident-id="raptor"]')});
 await panel.locator('[data-habitat-resident-id="'+twinIds[1]+'"]').getByRole('combobox').selectOption('Forest');
 await savedValue(page,'sanctuaryHabitats.'+twinIds[1],'Forest');
 assert.equal(await panel.locator('.habitat-decoration').getAttribute('data-unlocked'),'true','Decoration survives a resident leaving');
 const after=await read(page);assert.deepEqual(protect(after),protect(before));assert.deepEqual(after.habitatDecorations,['Wetlands']);
 await page.reload({waitUntil:'domcontentloaded'});await navigate(page,'roster');
 await page.getByRole('navigation',{name:'Sanctuary workspaces',exact:true}).getByRole('button',{name:'Habitats',exact:true}).click();
 const persisted=await read(page);assert.equal(persisted.sanctuaryHabitats[twinIds[1]],'Forest');assert.equal(persisted.sanctuaryHabitats[twinIds[0]],'Wetlands');
 assert.deepEqual(persisted.habitatDecorations,['Wetlands']);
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
    await runCase(browser,label,viewport,'operation-plan-dispatch-retreat',server,fieldworkSave(),context=>operationsPlanningCase(context,label,viewport,server));
    for(const status of ['ready','interrupted'])await runCase(browser,label,viewport,'operation-'+status+'-cargo',server,heldOperationSave(status),context=>operationsCargoCase(context,label,viewport,status));
    await runCase(browser,label,viewport,'armoury-identity-and-transactions',server,equipmentSave(),context=>equipmentBenchCase(context,label,viewport,server));
    await runCase(browser,label,viewport,'journey-milestones-once',server,fieldworkSave(),context=>journeyMilestonesCase(context,label,viewport));
    await runCase(browser,label,viewport,'journey-rules-offline-locks',server,fieldworkSave(),context=>journeyRulesCase(context,label,viewport));
    await runCase(browser,label,viewport,'habitat-family-assignment',server,habitatSave(),context=>habitatsCase(context,label,viewport,server));
    await runCase(browser,label,viewport,'six-hybrid-evolutions',server,dnaSave(),context=>dnaCase(context,label,viewport,server));
    await runCase(browser,label,viewport,'dna-materials-locked',server,dnaSave({funded:false}),context=>lockedDnaCase(context,viewport));
    await runCase(browser,label,viewport,'dna-frontier-locked',server,dnaSave({stage:1}),context=>lockedDnaCase(context,viewport,{stageLocked:true}));
    await runCase(browser,label,viewport,'sanctuary-identity-pagination',server,sanctuarySave(),context=>sanctuaryCase(context,label,viewport,server));
    await runCase(browser,label,viewport,'complete-roster-portraits',server,rosterArtSave(),context=>rosterArtworkCase(context,label,viewport,server));
    await runCase(browser,label,viewport,'roster-image-failure-recovery',server,rosterArtSave(),context=>rosterArtworkFailureCase(context,viewport,server),{failPortrait:'/art/stone-wild/roster/ark-direwolf.webp'});
    if(label!=='webkit-mobile320')await runCase(browser,label,viewport,'all-172-raster-decodes',server,baseSave(),context=>allArtworkCase(context,label,server));
    await runCase(browser,label,viewport,'selected-mutant-and-battle',server,encounterSave(),context=>encounterCase(context,label,viewport,server));
    for(const id of ['void-stalker','frosthowl'])await runCase(browser,label,viewport,id+'-dedicated-battle',server,encounterSave(id),context=>encounterCase(context,label,viewport,server));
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
