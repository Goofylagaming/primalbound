/** Read-only index over existing records. Opening the Journal never settles jobs or grants rewards. */
import {species,biomes,encounters,speciesForDino} from './game.js';
import {growthPercent} from './growth.js';
import {missionView} from './sanctuaryMissions.js';
import {workshopQueueView} from './craftingState.js';
import {journeyView} from './journey.js';
import {ANCIENT_HUNTS,ancientRequirements} from './ancientHunts.js';
import {RESEARCH_BRANCHES,CHALLENGE_EXPEDITIONS} from './expeditionOperations.js';
import {PRIME_TRIALS,primeTrialBoard} from './primeTrials.js';
import {PRIME_FRONTIER_HUNTS,primeFrontierBoard} from './primeFrontier.js';

export const JOURNAL_SECTIONS=Object.freeze([
 {id:'creatures',name:'Creatures',description:'Species, ownership and growth.'},
 {id:'regions',name:'Regions',description:'Twenty regions across ten expedition tiers.'},
 {id:'guardians',name:'Guardians',description:'Campaign guardians, Prime Trials and Frontier Hunts.'},
 {id:'fossils',name:'Fossils',description:'Recorded fragments, species sets and duplicates.'},
 {id:'expeditions',name:'Expeditions',description:'Field routes, dungeon cargo, missions, eggs and work orders.'},
 {id:'ancients',name:'Ancient Hunts',description:'Regional evidence, preparation and collected clears.'},
 {id:'lineages',name:'Lineages',description:'Individual offspring and their recorded families.'},
 {id:'research',name:'Research',description:'Existing Outpost projects and Insight costs.'},
 {id:'trophies',name:'Trophies',description:'Collected Ancient crests, Prime records and Challenge medals.'}
]);
export const JOURNAL_PAGE_SIZE=24;
const array=value=>Array.isArray(value)?value:[];
const integer=value=>Number.isSafeInteger(value)&&value>=0?value:0;
const pieces=['skull','vertebra','limb','rare-specimen'];
const campaignGuardians=encounters.filter(e=>e.boss);
const time=value=>Number.isSafeInteger(value)&&value>=0;
const speciesLabel=sp=>sp?.species||sp?.name;
const dinoName=d=>d?.name||speciesForDino(d)?.name||d?.id||'Unknown companion';

export function expeditionJournal(save,now=Date.now()){
 const clock=time(now)?now:0,roster=array(save.dinos),owned=roster.filter(d=>d.owned),records=[];
 const add=(section,id,title,summary,status,destination,details=[],tier=null)=>records.push({section,id,title,summary,status,destination,details,tier});
 const cleared=Math.min(10000,Math.max(0,integer(save.stage)-1)),currentTier=Math.min(10,Math.floor(cleared/1000)+1);
 for(const sp of species){
  const members=owned.filter(d=>(d.speciesId||d.id)===sp.id),growth=Math.max(0,...members.map(growthPercent));
  add('creatures',sp.id,speciesLabel(sp),`${sp.role} · ${sp.diet} · ${sp.group}`,members.length?'recorded':save.stage>=sp.unlock?'available':'locked',
   {tab:'codex',search:speciesLabel(sp)},[sp.name!==speciesLabel(sp)?`Known as ${sp.name}`:null,`${members.length} owned individuals`,members.length?`Companions: ${members.map(dinoName).join(', ')}`:null,members.length?`Best natural growth: ${growth}%`:`Unlock stage ${sp.unlock}`,sp.ability]);
  records.at(-1).individuals=members.map(d=>({id:d.id,name:dinoName(d)}));
 }
 for(const [index,region] of biomes.entries()){
  const start=(currentTier-1)*1000+index*50+1,end=start+49,done=Math.max(0,Math.min(50,cleared-start+1));
  const tiersCompleted=Array.from({length:10},(_,i)=>i*1000+(index+1)*50).filter(last=>cleared>=last).length;
  add('regions',region.id,region.name,`Tier ${currentTier} · stages ${start}–${end}`,done===50?'recorded':save.stage>=start?'in progress':'locked',
   {tab:'world',stage:Math.min(end,Math.max(start,Math.min(10000,integer(save.stage)||1)))},[`${done}/50 cleared in the current tier`,`${tiersCompleted}/10 regional routes completed`],currentTier);
 }
 for(const encounter of campaignGuardians){
  add('guardians','campaign-'+encounter.global,encounter.enemy,`Stage ${encounter.global} · ${encounter.milestone.label}`,cleared>=encounter.global?'recorded':save.stage>=encounter.global?'available':'locked',
   {tab:'world',stage:encounter.global},[biomes[encounter.biome]?.name||'Wilderness',`Tier ${encounter.tier}`],encounter.tier);
 }
 for(const trial of primeTrialBoard(save,clock)){const count=integer(save.primeTrials?.clears?.[trial.id]);add('guardians',trial.id,trial.name,'Prime Trial · rank '+trial.rank,count?'recorded':trial.unlocked?'available':'locked',{tab:'forge'},[`${count} recorded clears`,trial.mechanic.description],10);}
 for(const [index,hunt] of primeFrontierBoard(save,encounters,clock).hunts.entries()){const won=Boolean(integer(save.primeFrontier)&(1<<index));add('guardians',hunt.id,hunt.name,'Prime Frontier · rank '+hunt.rank,won?'recorded':hunt.unlocked?'available':'locked',{tab:'forge'},[won?'First clear recorded':hunt.proofLabel],10);}
 for(const [id,parts] of Object.entries(save.researchArchive?.fossils||{})){
  const found=pieces.filter(piece=>integer(parts?.[piece])>0);if(!found.length)continue;
  const duplicate=found.reduce((n,piece)=>n+integer(parts[piece])-1,0),sp=species.find(s=>s.id===id);
  add('fossils',id,speciesLabel(sp)||id,`${found.length}/4 unique fragments · ${duplicate} duplicates`,found.length===4?'recorded':'in progress',
   {tab:'operations',view:'archive',speciesId:id},[sp?.name&&sp.name!==speciesLabel(sp)?`Known as ${sp.name}`:null,...found.map(piece=>piece.replace(/-/g,' ')+' ×'+parts[piece])]);
 }
 const op=save.operations?.active;
 if(op?.id)add('expeditions','operation:'+op.id,'Current field operation',`${op.typeId} · ${op.cleared}/${array(op.nodes).length} nodes`,op.status==='ready'&&!op.nodeStarted?'ready':'in progress',{tab:'operations',view:'operations'},[biomes.find(b=>b.id===op.biomeId)?.name||op.biomeId,op.status]);
 for(const [index,entry] of array(save.operations?.history).entries())add('expeditions','history:'+entry.id+':'+index,'Field operation record',`${entry.typeId} · ${entry.cleared}/${entry.total} nodes`,'recorded',{tab:'operations',view:'operations'},[biomes.find(b=>b.id===entry.biomeId)?.name||entry.biomeId,`${integer(entry.bones)} Bones extracted`]);
 const dungeon=save.dungeons?.active;
 if(dungeon?.id)add('expeditions','dungeon:'+dungeon.id,dungeon.dungeonName,`${dungeon.cleared}/5 floors · ${dungeon.status}`,dungeon.status==='ready'?'ready':'in progress',{tab:'dungeons'},['Entry already paid; frozen crew and cargo']);
 for(const job of missionView(save,clock).jobs)add('expeditions','mission:'+job.id,job.mission.name,'Sanctuary Mission · '+(job.ready?'ready to collect':'crew away'),job.ready?'ready':'in progress',{tab:'roster',focus:'missions'},[job.members.map(id=>dinoName(roster.find(d=>d.id===id))).join(', ')]);
 for(const egg of array(save.hatchery?.eggs)){if(!egg?.id)continue;const ready=time(egg.readyAt)&&egg.readyAt<=clock;add('expeditions','egg:'+egg.id,'Incubating egg',ready?'Ready to hatch':'Incubation in progress',ready?'ready':'in progress',{tab:'hatchery'},['Hatch manually in the Hatchery; viewing this record grants nothing.']);}
 for(const job of workshopQueueView(save,clock).queue)add('expeditions','order:'+job.id,`${job.quantity} × ${job.recipe.name}`,'Workshop · '+job.status,job.ready?'ready':'in progress',{tab:'camp',view:'crafting:'+job.recipeId},['Materials already reserved; collect the completed order in Workshop.']);
 for(const hunt of ANCIENT_HUNTS){
  const gate=ancientRequirements(save,hunt.id),active=save.ancientHunts?.active?.targetId===hunt.id?save.ancientHunts.active:null,record=gate.record;
  const status=active?(active.status==='ready'?'ready':'in progress'):record.clears?'recorded':record.analyzed?'available':gate.ok?'available':'locked';
  add('ancients',hunt.id,hunt.name,active?`Attempt ${active.status}`:record.analyzed?'Weakness identified':gate.ok?'Evidence complete; analyze the weakness':'Regional preparation required',status,
   {tab:'operations',view:'ancients',huntId:hunt.id},[`${record.clears} collected clears · ${hunt.stamina} stamina at entry`,...gate.checks.filter(c=>!c.ok).map(c=>c.label),...(record.analyzed?[hunt.weakness]:[`Analysis: ${hunt.analysisCost} Research Insight`])]);
 }
 const related=new Set(owned.flatMap(d=>array(d.parents)));
 for(const d of owned.filter(d=>d.speciesId||array(d.parents).length||related.has(d.id))){
  add('lineages',d.id,dinoName(d),`${speciesLabel(speciesForDino(d))||d.speciesId||d.id} · generation ${integer(d.generation)}`,'recorded',{tab:'hatchery',lineageId:d.id},
   array(d.parents).length?array(d.parents).map(id=>'Parent: '+dinoName(roster.find(p=>p.id===id)||{id})):['Founder; no parentage recorded.']);
 }
 for(const branch of RESEARCH_BRANCHES){const level=Math.min(3,integer(save.researchArchive?.projects?.[branch.id])),cost=branch.costs[level];add('research',branch.id,branch.name,`Level ${level}/3`,level===3?'recorded':integer(save.researchArchive?.insight)>=cost?'available':'in progress',
  {tab:'operations',view:'research',branchId:branch.id},[branch.description,level===3?'Research complete':`Next level: ${cost} Research Insight`]);}
 for(const hunt of ANCIENT_HUNTS){const won=integer(save.ancientHunts?.records?.[hunt.id]?.clears)>0;add('trophies','ancient:'+hunt.id,hunt.trophy,'Ancient Hunt crest',won?'recorded':'locked',{tab:'operations',view:'ancients',huntId:hunt.id},[won?'Collected trophy and relic blueprint':'Defeat the Ancient and collect its first victory.']);}
 for(const trial of PRIME_TRIALS)add('trophies','trial:'+trial.id,trial.name,'Prime Trial record',integer(save.primeTrials?.clears?.[trial.id])?'recorded':'locked',{tab:'forge'});
 for(const [index,hunt] of PRIME_FRONTIER_HUNTS.entries())add('trophies','frontier:'+hunt.id,hunt.name,'Prime Frontier trophy',integer(save.primeFrontier)&(1<<index)?'recorded':'locked',{tab:'forge'});
 for(const challenge of CHALLENGE_EXPEDITIONS)add('trophies','challenge:'+challenge.id,challenge.medal,'Challenge expedition medal',save.challengeExpeditions?.records?.[challenge.id]?.cleared===true?'recorded':'locked',{tab:'operations',view:'challenges'},[challenge.name]);
 const milestones=journeyView(save),sections=JOURNAL_SECTIONS.map(section=>({...section,total:records.filter(r=>r.section===section.id).length,recorded:records.filter(r=>r.section===section.id&&r.status==='recorded').length}));
 return {records,sections,currentTier,cleared,milestones,ready:records.filter(r=>(r.section==='expeditions'||r.section==='ancients')&&r.status==='ready')};
}

export function journalPage(index,{section='creatures',search='',status='all',tier='all',page=1}={}){
 const needle=String(search).trim().toLocaleLowerCase('en-AU');
 const rows=index.records.filter(r=>r.section===section&&(status==='all'||r.status===status)&&(tier==='all'||r.tier===Number(tier))&&(!needle||[r.title,r.summary,...r.details].join(' ').toLocaleLowerCase('en-AU').includes(needle)));
 const pages=Math.max(1,Math.ceil(rows.length/JOURNAL_PAGE_SIZE)),selected=Math.max(1,Math.min(pages,Number.isSafeInteger(page)?page:1));
 return {rows:rows.slice((selected-1)*JOURNAL_PAGE_SIZE,selected*JOURNAL_PAGE_SIZE),total:rows.length,page:selected,pages};
}

/** Resolve from the latest records, never from a caller-provided page, stage or URL. */
export function resolveJournalDestination(save,target,now=Date.now()){
 if(!target||typeof target.section!=='string'||typeof target.id!=='string')return null;
 const record=expeditionJournal(save,now).records.find(r=>r.section===target.section&&r.id===target.id);
 if(record&&target.individualId!==undefined)return record.section==='creatures'&&record.individuals.some(d=>d.id===target.individualId)?{tab:'roster',profileId:target.individualId}:null;
 return record?{...record.destination}:null;
}
