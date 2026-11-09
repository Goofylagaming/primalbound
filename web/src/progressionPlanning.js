/** Pure read models. Catalogs and canonical eligibility are supplied by callers. */
const list=value=>Array.isArray(value)?value:[];
const integer=(value,cap=1000000)=>Number.isSafeInteger(value)&&value>=0?Math.min(cap,value):0;
export function collectionRecords(save,catalog,masteryRanks){
  const bySpecies=new Map(),seen=new Set();
  for(const d of list(save?.dinos)){
    if(!d||d.owned!==true||typeof d.id!=='string'||seen.has(d.id))continue;
    seen.add(d.id);const id=d.speciesId||d.id;
    if(!bySpecies.has(id))bySpecies.set(id,[]);
    bySpecies.get(id).push(d);
  }
  return catalog.map(s=>{
    const companions=bySpecies.get(s.id)||[],hybrid=s.group==='Hybrids';
    const wins=hybrid?0:integer(save?.speciesMastery?.[s.id],250);
    const rank=[...masteryRanks].reverse().find(r=>wins>=r.wins)||null;
    return {id:s.id,species:s.species,name:s.name,group:s.group,diet:s.diet,rarity:s.rarity,
      owned:companions.length>0,individuals:companions.length,
      adults:companions.filter(d=>Number.isFinite(d.level)&&d.level>=100).length,
      retired:companions.filter(d=>d.retired===true).length,
      hybrid,wins,rank,next:hybrid?null:masteryRanks.find(r=>r.wins>wins)||null,
      unlock:s.unlock,recruitable:!hybrid&&integer(save?.stage)>=s.unlock};
  });
}
export function collectionPage(records,{search='',status='all',group='all',page=1,pageSize=12}={}){
  const needle=String(search).trim().toLowerCase();
  const filtered=records.filter(r=>(status==='all'||status==='owned'&&r.owned||status==='missing'&&!r.owned)&&
    (group==='all'||r.group===group)&&[r.species,r.name,r.diet,r.rarity].join(' ').toLowerCase().includes(needle));
  const size=Number.isSafeInteger(pageSize)?Math.max(1,Math.min(48,pageSize)):12;
  const pages=Math.max(1,Math.ceil(filtered.length/size));
  const current=Math.max(1,Math.min(pages,Number.isSafeInteger(page)?page:1));
  return {rows:filtered.slice((current-1)*size,current*size),total:filtered.length,page:current,pages};
}
export function habitatPlan(save,reserves,habitats,decorations,threshold){
  const roster=new Map(list(save?.dinos).filter(d=>d?.owned===true&&typeof d.id==='string').map(d=>[d.id,d]));
  const available=new Set(list(reserves).filter(d=>roster.has(d.id)).map(d=>d.id));
  const assignments=save?.sanctuaryHabitats||{};
  const unlocked=new Set(list(save?.habitatDecorations).filter(id=>habitats.includes(id)));
  const unassigned=[...available].filter(id=>!habitats.includes(assignments[id]));
  return {unassigned:unassigned.length,rows:habitats.map(id=>{
    const assigned=[...roster.keys()].filter(key=>assignments[key]===id);
    const residents=assigned.filter(key=>available.has(key));
    const needed=Math.max(0,threshold-residents.length);
    return {id,decoration:decorations[id],unlocked:unlocked.has(id),assigned:assigned.length,
      residents:residents.length,unavailable:assigned.length-residents.length,
      needed:unlocked.has(id)?0:needed,canComplete:!unlocked.has(id)&&unassigned.length>=needed};
  })};
}
/** Exact joint species/gene chance from the current breeding engine's independent rolls. */
export function breedingTargetChance(plan,{speciesId,geneId,copies=1,recessiveId=''}){
  if(!plan?.hasForecast||![1,2].includes(copies))return 0;
  const speciesChance=list(plan.speciesOutcomes).find(s=>s.id===speciesId)?.chance||0;
  const geneChance=list(plan.geneOutcomes).filter(outcome=>!geneId||list(outcome.genes).filter(id=>id===geneId).length>=copies)
    .reduce((sum,outcome)=>sum+(Number.isFinite(outcome.chance)&&outcome.chance>=0?outcome.chance:0),0);
  const traitChance=recessiveId?(list(plan.recessiveOutcomes).find(t=>t.id===recessiveId)?.outcomes?.find(o=>o.copies===2)?.chance||0):1;
  return Math.max(0,Math.min(1,speciesChance*geneChance*traitChance));
}
export function rankBreedingPartners(forecasts,target,limit=6){
  const maximum=Number.isSafeInteger(limit)?Math.max(1,Math.min(20,limit)):6;
  return forecasts.map(row=>({...row,chance:breedingTargetChance(row.plan,target)}))
    .filter(row=>row.chance>0)
    .sort((a,b)=>Number(b.plan.ok)-Number(a.plan.ok)||b.chance-a.chance||a.plan.duration-b.plan.duration||a.id.localeCompare(b.id))
    .slice(0,maximum);
}
