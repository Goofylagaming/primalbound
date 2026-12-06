import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {reviewGearForge,applyGearForge,forgeAffordability,setReforgeCost,gearForgeAction} from '../src/gearForge.js';
import {upgradeGear,duplicateSetUpgrade,salvageGear} from '../src/equipment.js';
import {GEAR_MAX_LEVEL,gearDefinition,itemNumbers} from '../src/equipmentCatalog.js';
import {savedGearIds} from '../src/gearProtection.js';
import {armOfflineJourney} from '../src/offlineJourney.js';
const now=1794214800000;
function fresh(){
 const s=newSave(now);s.stage=1002;s.bones=100000;s.idle.stones=1000;
 s.inventory.items.push(...[
  ['target','set-twinfang-2-fang',2],['spare','set-twinfang-2-fang',1],['reforge','set-ironhide-2-fang',1],
  ['common','bone-claws',1],['rare','serrated-blade',3],['locked','fern-talisman',1]
 ].map(([uid,baseId,level])=>({uid,baseId,level,obtainedAt:now,...(uid==='locked'?{locked:true}:{})})));
 return s;
}
const request={upgrade:{kind:'upgrade',uid:'starter-weapon',toLevel:5},duplicate:{kind:'duplicate',uid:'target',donorUid:'spare'},reforge:{kind:'reforge',uid:'reforge',slot:'hide'},salvage:{kind:'salvage',uids:['common','rare']}};
const plan=(s,kind)=>reviewGearForge(s,request[kind]);
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
const protect=(s,uid)=>{s.equipmentBuilds={version:1,builds:[{slot:0,name:'Do not consume',crew:['rex'],gear:[{fang:uid}]}]};};
const apply=(s,kind)=>applyGearForge(s,plan(s,kind));
for(const kind of Object.keys(request)){
 test(kind+' review is pure on deeply frozen state and returns exact immutable changes',()=>{
  const s=freeze(fresh()),raw=JSON.stringify(s),p=plan(s,kind);assert.equal(p.ok,true,p.reason);
  const r=applyGearForge(s,p);assert.equal(r.ok,true,r.reason);assert.equal(JSON.stringify(s),raw);assert.notEqual(r.save,s);
  for(const field of ['active','formation','equipmentBuilds','stage','version','essence','shards','dinos','missions','ancientRift','autoAdvance'])assert.deepEqual(r.save[field],s[field],field);
  assert.deepEqual(r.save.inventory.equipped,s.inventory.equipped);assert.equal(r.save.idle.herbs,s.idle.herbs);
 });
 test(kind+' replays cannot spend twice or duplicate rewards',()=>{const s=fresh(),p=plan(s,kind),r=applyGearForge(s,p);assert.equal(r.ok,true,r.reason);assert.equal(applyGearForge(r.save,p).ok,false);});
 test(kind+' rejects forged cost, reward, input, output or version without mutation',()=>{
  const s=fresh(),p=plan(s,kind),raw=JSON.stringify(s);
  for(const edit of [p=>p.review.cost.bones=0,p=>p.review.reward.bones++,p=>p.review.inputs[0].level++,p=>p.review.version=99,p=>p.review.extra=true]){
   const altered=structuredClone(p);edit(altered);if(JSON.stringify(altered)===JSON.stringify(p))continue;
   assert.equal(applyGearForge(s,altered).ok,false);assert.equal(JSON.stringify(s),raw);
  }
 });
 test(kind+' preserves current wallet earnings and unrelated inventory additions',()=>{
  const s=fresh(),p=plan(s,kind);s.bones+=77;s.idle.stones+=9;s.inventory.items.push({uid:'unrelated',baseId:'old-amber',level:1,obtainedAt:now});
  const r=applyGearForge(s,p);assert.equal(r.ok,true,r.reason);assert.equal(r.save.bones,s.bones-p.review.cost.bones+p.review.reward.bones);assert.ok(r.save.inventory.items.some(i=>i.uid==='unrelated'));
 });
 for(const context of [{battleActive:true},{battlePreparing:true}])test(kind+' respects '+Object.keys(context)[0],()=>assert.equal(reviewGearForge(fresh(),request[kind],context).ok,false));
 test(kind+' blocks prepared Offline Journey without altering its fingerprint',()=>{
  const s=fresh();s.autoAdvance=true;const armed=armOfflineJourney(s,now);assert.equal(armed.ok,true,armed.reason);
  const raw=JSON.stringify(armed.save);assert.match(plan(armed.save,kind).reason,/Offline Journey/);assert.equal(JSON.stringify(armed.save),raw);
 });
 test(kind+' rejects a changed selected item at confirmation',()=>{
  const s=fresh(),p=plan(s,kind);s.inventory.items.find(i=>i.uid===p.review.inputs[0].uid).level++;
  const raw=JSON.stringify(s);assert.equal(applyGearForge(s,p).ok,false);assert.equal(JSON.stringify(s),raw);
 });
 test(kind+' round-trips through the existing JSON save format',()=>{
  const s=fresh(),r=apply(s,kind);assert.equal(r.ok,true,r.reason);const loaded=restore(JSON.parse(JSON.stringify(r.save)),now);
  assert.deepEqual(loaded.inventory,r.save.inventory);assert.equal(loaded.bones,r.save.bones);assert.equal(loaded.idle.stones,r.save.idle.stones);assert.equal(loaded.version,s.version);
 });
}
test('target-level cost and output exactly match repeated normal upgrading',()=>{
 const s=fresh(),r=apply(s,'upgrade');let one=s;
 for(let i=1;i<5;i++){const r=upgradeGear(one,'starter-weapon');assert.equal(r.ok,true,r.reason);one=r.save;}
 assert.deepEqual(r.save,one);assert.deepEqual(r.review.cost,{bones:1200,stones:30});assert.equal(r.review.wearerStats.length,1);
});
for(const level of [null,0,1,11,2.5,'5',NaN,Infinity])test('upgrade rejects invalid target '+String(level),()=>assert.equal(reviewGearForge(fresh(),{...request.upgrade,toLevel:level}).ok,false));
test('level ten is allowed, but no upgrade past the cap',()=>{const s=fresh(),r=applyGearForge(s,reviewGearForge(s,{...request.upgrade,toLevel:GEAR_MAX_LEVEL}));assert.equal(r.ok,true,r.reason);assert.equal(reviewGearForge(r.save,{...request.upgrade,toLevel:10}).ok,false);});
test('locked and saved build targets can be upgraded without losing protection',()=>{
 const s=fresh();s.inventory.items[0].locked=true;protect(s,'starter-weapon');const r=apply(s,'upgrade');assert.equal(r.ok,true,r.reason);assert.equal(r.save.inventory.items[0].locked,true);assert.ok(savedGearIds(r.save).has('starter-weapon'));
});
for(const assign of [s=>s.missions.active=[{members:['rex']}],s=>s.operations.active={crew:['rex']},s=>s.dungeons.active={crew:['rex']},s=>s.ancientHunts.active={snapshot:{crew:['rex']}},s=>s.ancientRift={active:{snapshot:{crew:['rex']}}}])test('worn upgrade respects frozen wearer assignments',()=>{const s=fresh(),p=plan(s,'upgrade');assign(s);assert.equal(applyGearForge(s,p).ok,false);});
test('assignment on unrelated companion does not block target',()=>{const s=fresh();s.dungeons.active={crew:['raptor']};assert.equal(apply(s,'upgrade').ok,true);});
test('duplicate consumes one exact spare and uses existing one-level pricing',()=>{
 const s=fresh(),r=apply(s,'duplicate'),old=duplicateSetUpgrade(s,'target','spare',2);assert.equal(r.ok,true,r.reason);assert.deepEqual(r.save,old.save);assert.equal(r.save.idle.stones,s.idle.stones);assert.equal(r.save.inventory.items.length,s.inventory.items.length-1);
});
for(const kind of ['duplicate','reforge','salvage']){
 for(const protection of ['locked','equipped','preset'])test(kind+' rejects '+protection+' inputs atomically',()=>{
  const s=fresh(),p=plan(s,kind),uid=kind==='duplicate'?'spare':kind==='reforge'?'reforge':'common';
  if(protection==='locked')s.inventory.items.find(i=>i.uid===uid).locked=true;
  if(protection==='equipped')s.inventory.equipped.tri.fang=uid;
  if(protection==='preset')protect(s,uid);
  const raw=JSON.stringify(s);assert.equal(applyGearForge(s,p).ok,false);assert.equal(JSON.stringify(s),raw);
 });
}
test('legacy salvage and duplicate paths cannot consume saved-build items',()=>{
 const s=fresh();protect(s,'spare');assert.equal(salvageGear(s,'spare').ok,false);assert.equal(duplicateSetUpgrade(s,'target','spare',2).ok,false);
});
test('reforge converts only the requested slot and keeps identity, level, set and tier',()=>{
 const s=fresh(),r=apply(s,'reforge');assert.equal(r.ok,true,r.reason);const before=s.inventory.items.find(i=>i.uid==='reforge'),after=r.save.inventory.items.find(i=>i.uid==='reforge');
 assert.deepEqual(after,{...before,baseId:'set-ironhide-2-hide'});assert.equal(r.save.inventory.items.length,s.inventory.items.length);assert.deepEqual(r.review.cost,{bones:1200,stones:30});
 assert.deepEqual(r.review.outputs[0].numbers,itemNumbers(after));assert.equal(gearDefinition(after.baseId).setId,'ironhide');
});
for(const edit of [r=>r.slot='fang',r=>r.slot='unknown',r=>r.uid='common',r=>r.uid='target'])test('reforge rejects unsupported conversion',()=>{const s=fresh(),r={...request.reforge};edit(r);assert.equal(reviewGearForge(s,r).ok,false);});
for(const tier of [2,3,4,5,6,7,8,9,10])test('reforge tier '+tier+' does not unlock higher tiers or change rarity',()=>{
 const s=fresh(),baseId='set-venomheart-'+tier+'-relic';s.stage=(tier-1)*1000+2;s.inventory.items.push({uid:'tier',baseId,level:1,obtainedAt:now});
 const p=reviewGearForge(s,{kind:'reforge',uid:'tier',slot:'fang'});assert.equal(p.ok,true,p.reason);assert.deepEqual(p.review.cost,setReforgeCost(gearDefinition(baseId)));assert.equal(gearDefinition(p.review.outputs[0].baseId).expeditionTier,tier);
 s.stage--;assert.equal(applyGearForge(s,p).ok,false);
});
test('salvage values and removals match existing economy exactly',()=>{const s=fresh(),r=apply(s,'salvage');assert.equal(r.ok,true,r.reason);assert.deepEqual(r.save,salvageGear(s,['common','rare']).save);assert.deepEqual(r.review.reward,{bones:295,stones:11});});
for(const ids of [[],['common','common'],[17],['missing'],null])test('invalid salvage list '+JSON.stringify(ids),()=>assert.equal(reviewGearForge(fresh(),{kind:'salvage',uids:ids}).ok,false));
for(const kind of ['upgrade','duplicate','reforge'])test(kind+' insufficient resources leave the whole save intact',()=>{
 const s=fresh(),p=plan(s,kind);s.bones=0;const raw=JSON.stringify(s);assert.equal(applyGearForge(s,p).ok,false);assert.equal(JSON.stringify(s),raw);
});
test('overflow and corrupt balances fail closed',()=>{
 for(const bones of [NaN,Infinity,-1,Number.MAX_SAFE_INTEGER]){const s=fresh(),p=plan(s,'salvage');s.bones=bones;assert.equal(applyGearForge(s,p).ok,false);}
 assert.equal(forgeAffordability({bones:2,idle:{stones:NaN}},{bones:0,stones:0}).ok,false);
});
test('missing or duplicate inventory identities reject the transaction',()=>{
 const s=fresh(),p=plan(s,'upgrade');s.inventory.items.push({...s.inventory.items[0]});assert.equal(applyGearForge(s,p).ok,false);
});
test('commit reads context and wallet at execution, not preliminary review',()=>{
 const s=fresh(),p=plan(s,'upgrade');let ctx={};const newer={...s,bones:s.bones+55};
 const r=gearForgeAction({planned:p,readContext:()=>ctx,commit:fn=>fn(newer)});assert.equal(r.ok,true,r.reason);assert.equal(r.save.bones,newer.bones-p.review.cost.bones);
 const blocked=gearForgeAction({planned:p,readContext:()=>ctx,commit:fn=>{ctx={battlePreparing:true};return fn(s);}});assert.equal(blocked.ok,false);
});
