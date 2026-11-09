/** The campaign engine and tactical UI share these existing phase thresholds. */
export function bossPhaseAtHealth(boss,pattern,hp,max,previous='NORMAL'){
 const ratio=hp/max;
 return hp<=0?previous:pattern==='apex'?(ratio<=.25?'ENRAGED':ratio<=.60?'ASCENDED':'NORMAL'):boss&&ratio<=.4?'ENRAGED':'NORMAL';
}
export function bossPhasePlan(pattern){
 return pattern==='apex'?
  [{id:'NORMAL',label:'Normal',threshold:100,normalAttack:1,signatureAttack:1},{id:'ASCENDED',label:'Ascended',threshold:60,normalAttack:1.16,signatureAttack:1.16},{id:'ENRAGED',label:'Enraged',threshold:25,normalAttack:1.45,signatureAttack:1.45}]:
  [{id:'NORMAL',label:'Normal',threshold:100,normalAttack:1,signatureAttack:1},{id:'ENRAGED',label:'Enraged',threshold:40,normalAttack:1.30,signatureAttack:1.35}];
}
