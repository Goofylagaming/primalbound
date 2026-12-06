import {readSeasonRewards,seasonTitleName,seasonTitleRecord} from './seasonTitleState.js';

const fail=reason=>({ok:false,reason});
const exactKeys=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));

export function reviewSeasonTitle(save,choice){
 try{
  if(!exactKeys(choice,['equip'])||(choice.equip!==null&&typeof choice.equip!=='string'))return fail('Choose a Season Zero title.');
  const record=readSeasonRewards(save?.operations?.seasonRewards,save?.operations?.exploration);
  if(!record?.earned.length)return fail('Earn a Season Zero title before equipping one.');
  if(choice.equip!==null&&!record.earned.includes(choice.equip))return fail('That Season Zero title has not been earned.');
  if(record.equipped===choice.equip)return fail(choice.equip?'That title is already equipped.':'No season title is equipped.');
  return {ok:true,review:{choice:{equip:choice.equip},record,title:choice.equip?seasonTitleName(choice.equip):null}};
 }catch(error){return fail(error.message||'Unable to review this season title.');}
}

/** Re-reads the saved record so a stale review cannot equip a title the save no longer has. */
export function applySeasonTitle(save,planned){
 if(!planned?.ok||!planned.review)return fail('Review this season title first.');
 const latest=reviewSeasonTitle(save,planned.review.choice);
 if(!latest.ok)return latest;
 if(JSON.stringify(latest.review)!==JSON.stringify(planned.review))return fail('Season title terms changed. Review them again.');
 const record=seasonTitleRecord(save.operations.exploration.season,latest.review.choice.equip);
 return {ok:true,message:record.equipped?seasonTitleName(record.equipped)+' equipped.':'Season title removed.',save:{...save,operations:{...save.operations,seasonRewards:record}}};
}
