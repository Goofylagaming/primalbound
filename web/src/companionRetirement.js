const list=x=>Array.isArray(x)?x:[];
export function retirementEditReason(save,id,target,context={},now=Date.now()){
 const matches=list(save.dinos).filter(d=>d.id===id&&d.owned);if(matches.length!==1)return 'Choose an owned companion.';
 if(matches[0].retired!==undefined&&typeof matches[0].retired!=='boolean')return 'This companion has invalid retirement data. Keep the original save.';
 if(typeof target!=='boolean')return 'Choose whether to retire or return this companion.';
 if(context.battleActive||context.battlePreparing)return 'Close the battle before changing retirement.';
 if(list(save.active).includes(id))return 'Remove this companion from your active pack first.';
 if(list(save.missions?.active).some(j=>list(j.members).includes(id))||list(save.operations?.active?.crew).includes(id)||list(save.dungeons?.active?.crew).includes(id)||list(save.ancientHunts?.active?.snapshot?.crew).includes(id))return 'Finish and collect or recall this companion’s held assignment first.';
 if(target&&(!Number.isSafeInteger(now)||now<0))return 'The retirement clock is unavailable.';
 if(target&&(save.hatchery?.cooldowns?.[id]||0)>now)return 'Wait for this parent to finish resting after breeding.';
 return null;
}
export function reviewRetirement(save,id,target,context={},now=Date.now()){
 const reason=retirementEditReason(save,id,target,context,now);if(reason)return {ok:false,reason};
 const member=save.dinos.find(d=>d.id===id),before=member.retired===true;
 if(before===target)return {ok:false,reason:'This companion already has that retirement status.'};
 return {ok:true,review:{id,before,after:target,token:JSON.stringify([member,target])}};
}
export function applyRetirement(save,planned,context={},now=Date.now()){
 if(!planned?.ok||!planned.review)return {ok:false,reason:'Review this retirement change first.'};
 const old=planned.review,latest=reviewRetirement(save,old.id,old.after,context,now);if(!latest.ok)return latest;
 if(JSON.stringify(latest.review)!==JSON.stringify(old))return {ok:false,reason:'This companion changed. Review retirement again.'};
 return {ok:true,save:{...save,dinos:save.dinos.map(d=>{if(d.id!==old.id)return d;const {retired,...rest}=d;return old.after?{...rest,retired:true}:rest;})}};
}
