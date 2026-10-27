/** Natural Ancient mechanics. No mutation tags, rewards or save writes. */
const guards=['Tank','Guardian','Defender'];
export const ancientAnchor=units=>units.some(u=>u.hp>0&&u.position==='centre'&&(['Support','Scout','Defender'].includes(u.role)||u.ancientRelic==='rift'));
export function ancientCombatContext(encounter,combat,units){
 const id=encounter?.ancient?.id,turn=combat.turn;
 if(!id)return {outgoing:1,incoming:1,label:null};
 if(id==='moss-crowned-colossus')return turn%4<2?{outgoing:.74,incoming:1,label:'ROOT COVER'}:turn%4===3?{outgoing:1.22,incoming:1,label:'FLANK EXPOSED'}:{outgoing:1,incoming:1,label:'ROOTS SHIFTING'};
 if(id==='ashmaw')return turn>0&&turn%4===0?{outgoing:1.25,incoming:.58,label:'EXHAUSTED'}:{outgoing:1,incoming:1,label:'HEAT RISING'};
 if(id==='drowned-monarch')return turn%2===0?{outgoing:.7,incoming:1,label:'SUBMERGED'}:{outgoing:1.15,incoming:.95,label:'ON LAND'};
 if(id==='pale-thunderer')return turn>0&&turn%4===0?{outgoing:1.3,incoming:1,label:'CHARGE OPENING'}:{outgoing:1,incoming:1,label:'CHARGE BUILDING'};
 return {outgoing:combat.ancientDisorientation>0&&!ancientAnchor(units)?.78:1,incoming:1,label:combat.ancientDisorientation>0&&!ancientAnchor(units)?'DISORIENTED':'STABLE FOOTING'};
}
export function ancientSignature({encounter,units,power,phaseDamage,hitTarget,pickTarget}){
 const id=encounter.ancient.id,living=units.filter(u=>u.hp>0);let targets=[],hazard=0,disorientation=0;
 if(id==='moss-crowned-colossus'){targets=living.slice(0,2);for(const target of targets)hitTarget(target,power*.29*phaseDamage);hazard=1;}
 else if(id==='ashmaw'){targets=living;for(const target of targets)hitTarget(target,power*.23*phaseDamage);}
 else if(id==='drowned-monarch'){const target=[...living].sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];if(target){targets=[target];hitTarget(target,power*.64*phaseDamage);}}
 else if(id==='pale-thunderer'){
  const guard=living.find(u=>u.position==='frontline'&&guards.includes(u.role)),target=guard||pickTarget();
  if(target){targets=[target];hitTarget(target,power*(guard?.5:.88)*phaseDamage);}
 }else if(id==='riftback-sovereign'){targets=living.slice(0,2);for(const target of targets)hitTarget(target,power*.32*phaseDamage,{defencePierce:.4,guardPierce:.3});disorientation=ancientAnchor(living)?0:2;}
 return {targetId:targets[0]?.id||null,aoe:targets.length>1,hazard,disorientation};
}
