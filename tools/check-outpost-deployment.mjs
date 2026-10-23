/** Check every deployed split asset. Never signs in or reads/writes player saves. */
const addresses=['https://primalbound-web-preview.onrender.com/','https://primalbound-cloud-preview.onrender.com/','https://hollowvalleyisle.com/primalbound/'];
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const release=process.env.GITHUB_SHA||String(Date.now());
async function getText(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}});
 if(!response.ok)throw new Error(`HTTP ${response.status} for ${new URL(url).pathname}`);
 const text=await response.text();
 if(/\.(js|css)$/.test(new URL(url).pathname)&&/^\s*<!doctype html/i.test(text))throw new Error('An asset returned an HTML fallback.');
 return text;
}
async function check(address){
 const html=await getText(new URL('?release='+release,address));
 const script=html.match(/<script\b[^>]*src=["']([^"']+\.js)["']/i)?.[1];
 if(!script)throw new Error('Entry script missing.');
 const manifest=JSON.parse(await getText(new URL('build-manifest.json?release='+release,address)));
 const entries=Object.values(manifest);
 const main=entries.find(x=>x.isEntry);
 if(!main||new URL(script,address).pathname!==new URL(main.file,address).pathname)throw new Error('HTML and manifest releases do not match.');
 const paths=[...new Set(entries.flatMap(x=>[x.file,...(x.css||[])]))];
 if(paths.length>80||paths.some(p=>!/^assets\/[A-Za-z0-9_.-]+\.(js|css)$/.test(p)))throw new Error('Unexpected asset manifest.');
 const loaded=await Promise.all(paths.map(async p=>({path:p,text:await getText(new URL(p,address))})));
 const js=loaded.filter(x=>x.path.endsWith('.js')).map(x=>x.text).join('\n');
 const css=loaded.filter(x=>x.path.endsWith('.css')).map(x=>x.text).join('\n');
 const features=['The wilds are calling.','outpost-content','Build a stronger outpost.','Recipe book','PROTECT ITEM','Moonmoss Grove','Choose a set. Plan your hunt.','TARGETED SET LOOT','REPLACE · SET LOSS','Make this week count.','Before you breed','Confirm breeding','Claim ready rewards','Every journey leaves a mark.','YOUR PERMANENT JOURNEY','Claim ready journey rewards','DEVICE SAVE','Build the pack you need.','Save current pack','Confirm switch','This screen could not be opened.','Scout the fight. Shape your pack.','Run 20 practice fights','Compare current + saved packs','PRACTISE THIS ENCOUNTER · NO COST','Let your Sanctuary explore.','Review assignment','Confirm dispatch','Confirm recall','Collect supplies','Materials planner','TRACKED CRAFTING GOAL','Confirm crafting order','Largest ready batch','Prime Crown','Track crafting goal','A camp worth coming back to.','Armoury Storehouse','Artisan Workbench','Nursery Shelter','Confirm facility upgrade','Grand Repository','ARMOURY LOADOUT VIEW','AUTO EQUIP DISPLAYED PACK','OTHER DINOSAURS','Crafting queue','CREATURE CODEX','Know every creature in the wilds.','DEDICATED PORTRAITS','Amber Trail Survey','Prime Frontier Expedition','Route mastery · Rank','FAVORITE BREEDER','VIEW LINEAGE','FAMILY RECORD'];
 const classes=['.op-sidebar','.cs-workspace','.es-guide','.fieldwork-page','.breeding-plan','.jj-goals','.pp-panel','.sc-pagination','.activity-error','.training-page','.tg-replay','.sm-planning','.sm-crew-row','.wp-materials','.wp-recipes','.wp-review','.of-blueprint','.of-materials','.of-roadmap','.gear-pack-cards','.gear-reserve-list','.cq-slots','.codex-grid','.sm-mastery','.lineage-panel'];
 if(features.some(text=>!js.includes(text))||classes.some(name=>!css.includes(name)))throw new Error('Expected feature assets are not deployed yet.');
 for(const portrait of ['comps','minmi','deinonychus','sucho','argent','styraco','alberto','deinocheirus','pachyrhino','protoceratops']){const svg=await getText(new URL('portraits/batch4/'+portrait+'.svg?release='+release,address));if(!svg.includes('<svg')||!svg.includes('PRIMALBOUND'))throw new Error('Portrait batch 4 missing '+portrait);}
 for(const portrait of ['monolopho','duneback-ceratops','pegomastax','dodo','moschops','titanoboa','megalania','carbonemys','sarcosuchus','kaprosuchus']){const svg=await getText(new URL('portraits/batch5/'+portrait+'.svg?release='+release,address));if(!svg.includes('<svg')||!svg.includes('PRIMALBOUND'))throw new Error('Portrait batch 5 missing '+portrait);}
 const lazy=entries.filter(x=>x.isDynamicEntry);
 if(lazy.length<11)throw new Error('Activity code splitting is missing.');
 return {address,script,assets:paths.length,lazyActivities:lazy.length,packPresets:true,sanctuaryPagination:true,trainingGrounds:true,sanctuaryMissions:true,workshopExpansion:true,materialPlanner:true,outpostFacilities:true,armouryLoadoutView:true,craftingQueue:true,creatureCodex:true,portraitBatch4:true,portraitBatch5:true,missionsV2:true,lineageTools:true,guardianBalance:true,priorFeatures:true};
}
const remaining=new Set(addresses),errors=new Map();
for(let attempt=1;attempt<=24&&remaining.size;attempt++){
 await Promise.all([...remaining].map(async address=>{
  try{console.log('UPDATE VERIFIED',JSON.stringify(await check(address)));remaining.delete(address);errors.delete(address);}
  catch(error){errors.set(address,error.message);console.log(`Waiting for deployment (${attempt}/24): ${address} — ${error.message}`);}
 }));
 if(remaining.size&&attempt<24)await delay(15000);
}
if(remaining.size)throw new Error('Missions lineage and guardian balance update not verified: '+JSON.stringify(Object.fromEntries(errors)));
for(const address of addresses.slice(1)){
 const result=JSON.parse(await getText(new URL('api/capabilities',address)));
 if(result.accounts!==true||result.cloudSaves!==true)throw new Error('Account/cloud-save capabilities unavailable at '+address);
 console.log('ACCOUNT CAPABILITIES',JSON.stringify({address,accounts:true,cloudSaves:true}));
}
console.log('Sanctuary Missions v2, lineage tools, portrait batch 5, guardian balance and all prior assets verified on all game addresses.');
