/** Permanent, explicitly purchased improvements. These are local-game records, not anti-cheat. */
import {normalizeFacilities,facilityLevel,FACILITY_MAX_LEVEL,inventoryCapacity,workshopReduction,nurseryReduction} from './facilityState.js';
import {campaignRackSummary} from './campaignRackCopy.js';
import {skillProgress} from './campSkills.js';
export const FACILITIES=[
 {id:'storehouse',name:'Armoury Storehouse',icon:'Warehouse',skill:'stone',skillName:'Quarrying',description:'Build protected racks and storage for your growing collection of equipment.',
  note:'Adds equipment space everywhere, including crafting, loot and saved inventories. It does not create items or change existing loadouts.',
  tiers:[
   {name:'Fossil Racks',stage:26,skillLevel:5,cost:{bones:600,herbs:10,stones:20}},
   {name:'Stone Vault',stage:101,skillLevel:15,cost:{bones:1800,herbs:30,stones:60}},
   {name:'Grand Repository',stage:251,skillLevel:30,cost:{bones:4500,herbs:80,stones:140}}
  ]},
 {id:'workbench',name:'Artisan Workbench',icon:'Hammer',skill:'crafting',skillName:'Crafting',description:'Improve your tools and workstations to complete future crafting orders sooner.',
  note:'Reduces new order time by 5% per tier, after mastery. Existing orders keep their original finish time, costs and refunds.',
  tiers:[
   {name:'Fitted Tools',stage:51,skillLevel:5,cost:{bones:900,herbs:20,stones:30}},
   {name:'Precision Bench',stage:151,skillLevel:15,cost:{bones:2400,herbs:50,stones:80}},
   {name:'Master Workshop',stage:351,skillLevel:30,cost:{bones:6000,herbs:120,stones:180}}
  ]},
 {id:'nursery',name:'Nursery Shelter',icon:'Egg',skill:'forage',skillName:'Foraging',description:'Line the incubators with carefully gathered plants and build a warmer shelter.',
  note:'Reduces future egg incubation by 10% per tier, after parent-growth bonuses (15-minute minimum). Existing eggs, breeding odds, parent rest and slot limits stay unchanged.',
  tiers:[
   {name:'Fern Nests',stage:51,skillLevel:5,cost:{bones:800,herbs:30,stones:15}},
   {name:'Sheltered Incubators',stage:151,skillLevel:15,cost:{bones:2200,herbs:80,stones:45}},
   {name:'Ancient Grove Nursery',stage:351,skillLevel:30,cost:{bones:5500,herbs:180,stones:100}}
  ]}
];
export function facilityEffect(id,level){
 if(id==='storehouse')return `${120+20*level} equipment slots`;
 if(id==='workbench')return `${5*level}% shorter new orders`;
 if(id==='nursery')return `${10*level}% shorter new incubation`;
 return '';
}
export function facilityQuote(save,id){
 const facility=FACILITIES.find(f=>f.id===id);
 if(!facility)return {ok:false,reason:'Unknown Outpost facility.'};
 const level=facilityLevel(save,id),tier=facility.tiers[level],maxed=level===FACILITY_MAX_LEVEL;
 const progress=skillProgress(save?.campSkills?.skills?.[facility.skill]);
 const stageValid=Number.isSafeInteger(save?.stage)&&save.stage>=1&&save.stage<=10001;
 const held={bones:save?.bones,herbs:save?.idle?.herbs,stones:save?.idle?.stones};
 const validBalances=Object.values(held).every(n=>Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER);
 const materials=Object.entries(tier?.cost||{}).map(([id,needed])=>({id,needed,held:held[id],missing:validBalances?Math.max(0,needed-held[id]):needed}));
 const blockers=[];
 if(maxed)blockers.push('This facility is fully upgraded.');
 if(!stageValid)blockers.push('Invalid campaign progress.');
 else if(tier&&save.stage<tier.stage)blockers.push(`Reach campaign stage ${tier.stage}.`);
 if(tier&&progress.level<tier.skillLevel)blockers.push(`Requires ${facility.skillName} level ${tier.skillLevel}.`);
 if(!validBalances)blockers.push('Invalid resource balances.');
 else if(materials.some(m=>m.missing>0))blockers.push('Gather the missing materials before building.');
 const review=maxed?null:JSON.stringify([1,facility.id,level,tier.stage,tier.skillLevel,tier.cost,facilityEffect(id,level+1)]);
 return {ok:!blockers.length,reason:blockers.join(' '),blockers,facility,level,nextLevel:maxed?level:level+1,tier,maxed,materials,review,
  skillLevel:progress.level,stageReady:stageValid&&!!tier&&save.stage>=tier.stage,skillReady:!!tier&&progress.level>=tier.skillLevel,
  currentEffect:facilityEffect(id,level),nextEffect:maxed?null:facilityEffect(id,level+1)};
}
/** Recheck the reviewed tier and all costs against the latest save. No partial spending. */
export function upgradeFacility(save,id,expectedReview){
 const q=facilityQuote(save,id);
 if(!q.ok)return q;
 if(typeof expectedReview!=='string'||expectedReview!==q.review)return {ok:false,reason:'The facility changed. Review the upgrade again.'};
 const facilities=normalizeFacilities(save.facilities),cost=q.tier.cost;
 facilities.levels[id]=q.nextLevel;
 return {ok:true,facility:q.facility,level:q.nextLevel,cost,save:{...save,facilities,bones:save.bones-cost.bones,
  idle:{...save.idle,herbs:save.idle.herbs-cost.herbs,stones:save.idle.stones-cost.stones}}};
}
export function facilitySummary(save){
 return {slots:inventoryCapacity(save),racks:campaignRackSummary(save),craftPercent:workshopReduction(save),incubationPercent:nurseryReduction(save),
  levels:FACILITIES.reduce((n,f)=>n+facilityLevel(save,f.id),0),maximum:FACILITIES.length*FACILITY_MAX_LEVEL};
}
