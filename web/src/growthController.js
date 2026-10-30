import {trainGrowth,trainGrowthBulk,awakenPrime} from './growthActions.js';
import {growthPercent} from './growth.js';
/** Called after loading; always quote against the current save and recheck inside its owner. */
export function applyGrowthAction({kind,args,readSave,setSave,showMessage,formatMoney}){
 const operation={train:trainGrowth,grow:trainGrowthBulk,awaken:awakenPrime}[kind];
 if(!operation)throw Error('Unknown growth action.');
 const silent=kind==='grow'&&args[2],save=readSave(),result=operation(save,...args);
 if(!result.ok){if(!silent)showMessage(result.reason);return false;}
 setSave(previous=>{const next=operation(previous,...args);return next.ok?next.save:previous;});
 if(!silent){
  if(kind==='train')showMessage(growthPercent(result.save.dinos.find(d=>d.id===args[0]))+'% growth!'+(result.unlocked.length?' Unlocked: '+result.unlocked.map(x=>x.name).join(', '):''));
  else if(kind==='grow')showMessage('Growth upgraded: '+result.levels+' level'+(result.levels===1?'':'s')+' · '+formatMoney(result.cost)+' Bones.');
  else showMessage('PRIME AWAKENED! Permanent evolution unlocked.');
 }
 return true;
}
