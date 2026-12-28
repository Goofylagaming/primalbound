/** Check every deployed split asset. Never signs in or reads/writes player saves. */
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {reviewedWebManifest,reviewedWebRelease} from './lib/reviewed-web-manifest.mjs';
const notes=JSON.parse(await readFile(new URL('../web/update-notes.json',import.meta.url),'utf8'));
const portraitManifest=JSON.parse(await readFile(new URL('../web/public/art/stone-wild/roster-manifest.json',import.meta.url),'utf8'));
const addresses=['https://primalbound-web-preview.onrender.com/','https://primalbound-cloud-preview.onrender.com/','https://primalboundgame.com/web/'];
// The old address is no longer a copy of the game. It must keep sending players to the main one.
const mainAddress='https://primalboundgame.com/web/',oldAddress='https://hollowvalleyisle.com/primalbound/';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const release=process.env.GITHUB_SHA||String(Date.now());
async function getText(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}});
 if(!response.ok)throw new Error(`HTTP ${response.status} for ${new URL(url).pathname}`);
 const text=await response.text();
 if(/\.(js|css)$/.test(new URL(url).pathname)&&/^\s*<!doctype html/i.test(text))throw new Error('An asset returned an HTML fallback.');
 return text;
}
async function checkPortraits(address,js){
 const published=JSON.parse(await getText(new URL('art/stone-wild/roster-manifest.json?release='+release,address)));
 if(JSON.stringify(published)!==JSON.stringify(portraitManifest))throw new Error('The published creature portrait manifest does not match the reviewed source.');
 if(published.catalogSize!==180||published.completedCount!==127||published.retainedCount!==53||published.portraits.length!==180)throw new Error('The complete 180-creature portrait set is missing.');
 if(!js.includes(published.revision))throw new Error('Runtime assets do not reference the reviewed artwork revision.');
 // Read every actual image in bounded batches. HTML fallbacks, stale cached bytes,
 // and images missing from either deploy are caught by exact byte/hash receipts.
 for(let offset=0;offset<published.portraits.length;offset+=8){
  await Promise.all(published.portraits.slice(offset,offset+8).map(async portrait=>{
   const path=portrait.src+(portrait.batch==='roster-completion'?'?v='+published.revision:'');
   const response=await fetch(new URL(path,address),{signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}});
   if(!response.ok)throw new Error('Creature portrait '+portrait.id+' returned HTTP '+response.status);
   const bytes=Buffer.from(await response.arrayBuffer());
   if(bytes.length!==portrait.bytes||createHash('sha256').update(bytes).digest('hex')!==portrait.sha256)throw new Error('Creature portrait bytes differ from reviewed artwork: '+portrait.id);
  }));
 }
 return {individualCreaturePortraits:published.portraits.length,newCreaturePortraits:published.completedCount,artworkRevision:published.revision};
}
async function check(address){
 const html=await getText(new URL('?release='+release,address));
 const script=html.match(/<script\b[^>]*src=["']([^"']+\.js)["']/i)?.[1];
 if(!script)throw new Error('Entry script missing.');
 const rawManifest=await getText(new URL('build-manifest.json?release='+release,address));
 const {entries,paths}=reviewedWebManifest(rawManifest,notes);
 const releaseVersion=reviewedWebRelease(JSON.parse(await getText(new URL('release-info.json?release='+release,address))),notes);
 const main=entries.find(x=>x.isEntry);
 if(!main||new URL(script,address).pathname!==new URL(main.file,address).pathname)throw new Error('HTML and manifest releases do not match.');
 const loaded=await Promise.all(paths.map(async p=>({path:p,text:await getText(new URL(p,address))})));
 const js=loaded.filter(x=>x.path.endsWith('.js')).map(x=>x.text).join('\n');
 const css=loaded.filter(x=>x.path.endsWith('.css')).map(x=>x.text).join('\n');
 const features=['The story so far','outpost-content','INVEST IN YOUR HOME','Recipe book','PROTECT ITEM','Moonmoss Grove','Choose a set. Plan your hunt.','TARGETED SET LOOT','REPLACE · SET LOSS','Make this week count.','Before you breed','Confirm breeding','Claim ready rewards','Every journey leaves a mark.','YOUR PERMANENT JOURNEY','Claim ready journey rewards','DEVICE SAVE','Pack power ','Save current pack','Confirm switch','This screen could not be opened.','Scout the fight. Shape your pack.','Run 20 practice fights','Compare current + saved packs','PRACTISE THIS ENCOUNTER · NO COST','Let your Sanctuary explore.','Review assignment','Confirm dispatch','Confirm recall','Collect supplies','Materials planner','TRACKED CRAFTING GOAL','Confirm crafting order','Largest ready batch','Prime Crown','Track crafting goal','A camp worth coming back to.','Armoury Storehouse','Artisan Workbench','Nursery Shelter','Confirm facility upgrade','Grand Repository','ARMOURY LOADOUT VIEW','AUTO EQUIP DISPLAYED PACK','OTHER DINOSAURS','Crafting queue','CREATURE CODEX','Know every creature in the wilds.','DEDICATED PORTRAITS','Amber Trail Survey','Prime Frontier Expedition','Route mastery · Rank','FAVORITE BREEDER','VIEW LINEAGE','View family record'];
 const classes=['.op-sidebar','.cs-workspace','.es-guide','.fieldwork-page','.breeding-plan','.jj-goals','.pp-panel','.sc-pagination','.activity-error','.training-page','.tg-replay','.sm-planning','.sm-crew-row','.wp-materials','.wp-recipes','.wp-review','.of-blueprint','.of-materials','.of-roadmap','.gear-pack-cards','.gear-reserve-list','.cq-slots','.codex-grid','.sm-mastery','.lineage-panel'];
 // W82.1 retains the old activities with a new Sanctuary heading and a dossier family action.
 // Require the new interface as well as every retained feature and stylesheet marker above.
 features.push('All activities','Browse all activities','Your creature gallery','Individual companion record','View companion record','View artwork','Encounter field notes');
 classes.push('.sw-primary-rail','.sw-activity-drawer','.stone-wild-sanctuary','.sw-creature-gallery','.sw-companion-dossier','.sw-research','.sw-expedition');
 // W82.2 extends the same reviewed UI to fieldwork, gear, Journey and habitats.
 features.push('Field operation status','Operation dispatch review','Deployed crew at dispatch','Your expedition trail','Selected companion equipment','Individual record','Armoury sections','Current Journey goal','Journey chapter','Fights allowed by elapsed time','Search habitat residents','Habitat resident pages','Decorations unlocked');
 classes.push('.sw-operations','.sw-field-status','.sw-crew-card','.sw-dispatch-terms','.sw-deployed-cards','.stone-wild-equipment','.sw-gear-dossier','.sw-armoury-jumps','.sw-journey','.sw-journey-controls','.sw-journey-offline-allowance','.sw-habitats','.sw-habitat-residents','.sw-habitat-portrait');
 // World look: trail map, town, story guide and hubs replaced the old home and Sanctuary headings.
 classes.push('.tm-map','.wp-head');
 features.push('What is this?','Help for every screen','What each screen does','What to do next');
 const missingFeatures=features.filter(text=>!js.includes(text)),missingClasses=classes.filter(name=>!css.includes(name));
 if(missingFeatures.length||missingClasses.length)throw new Error('Expected feature assets are not deployed yet: '+JSON.stringify({features:missingFeatures,classes:missingClasses}));
 for(const portrait of ['comps','minmi','deinonychus','sucho','argent','styraco','alberto','deinocheirus','pachyrhino','protoceratops']){const svg=await getText(new URL('portraits/batch4/'+portrait+'.svg?release='+release,address));if(!svg.includes('<svg')||!svg.includes('PRIMALBOUND'))throw new Error('Portrait batch 4 missing '+portrait);}
 for(const portrait of ['monolopho','duneback-ceratops','pegomastax','dodo','moschops','titanoboa','megalania','carbonemys','sarcosuchus','kaprosuchus']){const svg=await getText(new URL('portraits/batch5/'+portrait+'.svg?release='+release,address));if(!svg.includes('<svg')||!svg.includes('PRIMALBOUND'))throw new Error('Portrait batch 5 missing '+portrait);}
 const artwork=await checkPortraits(address,js);
 const lazy=entries.filter(x=>x.isDynamicEntry);
 if(lazy.length<11)throw new Error('Activity code splitting is missing.');
 return {address,releaseVersion,script,assets:paths.length,lazyActivities:lazy.length,...artwork,packPresets:true,sanctuaryPagination:true,trainingGrounds:true,sanctuaryMissions:true,workshopExpansion:true,materialPlanner:true,outpostFacilities:true,armouryLoadoutView:true,craftingQueue:true,creatureCodex:true,portraitBatch4:true,portraitBatch5:true,missionsV2:true,lineageTools:true,guardianBalance:true,stoneWildInterface:true,priorFeatures:true};
}
const remaining=new Set(addresses),errors=new Map(),versions=new Map();
for(let attempt=1;attempt<=24&&remaining.size;attempt++){
 await Promise.all([...remaining].map(async address=>{
  try{const result=await check(address);console.log('UPDATE VERIFIED',JSON.stringify(result));versions.set(address,result.releaseVersion);remaining.delete(address);errors.delete(address);}
  catch(error){errors.set(address,error.message);console.log(`Waiting for deployment (${attempt}/24): ${address} — ${error.message}`);}
 }));
 if(!remaining.size&&new Set(versions.values()).size!==1){for(const address of addresses)remaining.add(address);console.log('Waiting for deployment: published release IDs do not yet match.');}
 if(remaining.size&&attempt<24)await delay(15000);
}
if(remaining.size)throw new Error('Reviewed Web release not verified: '+JSON.stringify({errors:Object.fromEntries(errors),versions:Object.fromEntries(versions)}));
for(const address of addresses.slice(1)){
 const result=JSON.parse(await getText(new URL('api/capabilities',address)));
 if(result.accounts!==true||result.cloudSaves!==true)throw new Error('Account/cloud-save capabilities unavailable at '+address);
 console.log('ACCOUNT CAPABILITIES',JSON.stringify({address,accounts:true,cloudSaves:true}));
}
const moved=await fetch(oldAddress,{redirect:'manual',signal:AbortSignal.timeout(15000)});
if(![301,308].includes(moved.status)||moved.headers.get('location')!==mainAddress)throw new Error('The old address does not send players to the main one: HTTP '+moved.status+' '+moved.headers.get('location'));
console.log('OLD ADDRESS REDIRECTS',JSON.stringify({from:oldAddress,to:mainAddress}));
console.log('Reviewed release, all 180 creature portraits, all activity assets, prior features and account capabilities verified on all game addresses.');
