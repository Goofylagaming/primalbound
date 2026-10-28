export function savedRetirement(dino){
 if(dino.retired===undefined||dino.retired===false)return {};
 if(dino.retired!==true)throw Error('Invalid companion retirement. The original save was kept.');
 return {retired:true};
}
export function validateRetirementState(save){
 for(const run of [save.operations?.active,save.dungeons?.active,save.ancientHunts?.active])for(const d of Array.isArray(run?.snapshot?.party)?run.snapshot.party:[]){if(d?.retired!==undefined){savedRetirement(d);if(d.retired)throw Error('A frozen assignment cannot contain retired companions.');}}
 const retired=new Set((save.dinos||[]).filter(d=>{savedRetirement(d);return d.retired===true;}).map(d=>{if(!d.owned||typeof d.id!=='string'||!d.id.length||d.id.length>100)throw Error('A retired companion must retain its owned identity.');return d.id;}));
 if(!retired.size)return;
 if(new Set((save.dinos||[]).map(d=>d.id)).size!==(save.dinos||[]).length)throw Error('Ambiguous retired companion identity. The original save was kept.');
 if(retired.size&&(save.version??0)<26)throw Error('Retirement needs save format 26. The original save was kept.');
 const held=[...(save.active||[]),...(save.missions?.active||[]).flatMap(j=>j.members||[]),...(save.operations?.active?.crew||[]),...(save.dungeons?.active?.crew||[]),...(save.ancientHunts?.active?.snapshot?.crew||[])];
 if(held.some(id=>retired.has(id)))throw Error('A retired companion cannot be active or assigned. The original save was kept.');
}

export const retiredPartyConflict=save=>(save.dinos||[]).some(d=>d.retired===true&&[...(save.active||[]),...(save.formation||[])].includes(d.id));
