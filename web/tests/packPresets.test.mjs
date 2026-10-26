import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species} from '../src/game.js';
import {freshPackPresets,normalizePackPresets,packPresetsView,presetToken,storePackPreset,renamePackPreset,deletePackPreset,applyPackPreset,togglePackMember,formationOrder,reorderActiveFormation} from '../src/packPresets.js';
import {createBattle} from '../src/combatV2.js';
import {encounters} from '../src/game.js';
import {breedEgg,hatchEgg} from '../src/breeding.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=Date.UTC(2026,9,22,6);
const fresh=()=>newSave(now);
const stored=()=>storePackPreset(fresh(),'Trail team').save;
const first=s=>packPresetsView(s).slots[0];
const dump=s=>JSON.stringify(s);
function freeze(o){if(o&&typeof o==='object'){Object.freeze(o);Object.values(o).forEach(freeze);}return o;}

test('new and legacy saves have five empty preset slots with no free resources',()=>{
 const s=fresh();assert.deepEqual(s.packPresets,freshPackPresets());assert.equal(s.packPresets.slots.length,0);
 delete s.packPresets;const back=restore(s,now);assert.deepEqual(back.packPresets,{version:1,slots:[]});assert.equal(back.bones,s.bones);assert.deepEqual(back.active,s.active);
});
test('saving remembers one to three exact recruited creature IDs, not copies of their stats',()=>{
 const s=freeze(fresh()),before=dump(s),r=storePackPreset(s,'  Trail   team  ');
 assert.equal(r.ok,true);assert.equal(r.preset.name,'Trail team');assert.deepEqual(r.preset.members,s.active);assert.equal(r.preset.id,'pack-1');
 assert.notEqual(r.preset.members,s.active);assert.equal(dump(s),before);assert.equal(r.save.inventory,s.inventory);assert.equal(r.save.dinos,s.dinos);assert.equal(r.save.active,s.active);
});
test('a complete save can store five distinct teams and rejects a sixth without changes',()=>{
 let s=fresh();for(let i=1;i<=5;i++){const r=storePackPreset(s,'Team '+i,['rex']);assert.equal(r.ok,true);s=r.save;}
 const before=dump(s);assert.equal(storePackPreset(s,'Sixth').ok,false);assert.equal(dump(s),before);
 assert.deepEqual(s.packPresets.slots.map(p=>p.id),['pack-1','pack-2','pack-3','pack-4','pack-5']);
});
test('deleting a preset frees that slot, not a dinosaur, item or active member',()=>{
 let s=stored(),p=first(s);const r=deletePackPreset(s,p.id,p.token);assert.equal(r.ok,true);
 assert.deepEqual(r.save.active,s.active);assert.equal(r.save.dinos,s.dinos);assert.equal(r.save.inventory,s.inventory);assert.equal(r.save.packPresets.slots.length,0);
 assert.equal(storePackPreset(r.save,'New name').preset.id,'pack-1');assert.equal(deletePackPreset(r.save,p.id,p.token).ok,false);
});
test('apply changes membership and its saved formation order while preserving everything else',()=>{
 const s=storePackPreset(fresh(),'Solo',['rex']).save,p=first(s),r=applyPackPreset(freeze(s),p.id,p.token);
 assert.equal(r.ok,true);assert.deepEqual(r.save.active,['rex']);
 for(const key of Object.keys(s).filter(k=>!['active','formation'].includes(k)))assert.equal(r.save[key],s[key],key);
 assert.deepEqual(r.save.formation,['rex']);
 assert.equal(validateCloudSave(r.save),null);
});
test('pack view recognizes the same active members regardless of ordering',()=>{
 const s=stored();s.active=[...s.active].reverse();assert.equal(first(s).current,true);
});
test('formation migration preserves roster order and current saves retain a custom order',()=>{
 const old={...fresh(),version:10};delete old.formation;
 assert.deepEqual(formationOrder(restore(old,now)),['rex','tri','raptor']);
 const custom=restore({...old,formation:['raptor','rex','raptor','missing']},now);
 assert.deepEqual(formationOrder(custom),['raptor','rex','tri']);
 assert.equal(custom.stage,old.stage);assert.equal(custom.bones,old.bones);
});
test('formation controls reorder adjacent owned companions and reject invalid moves',()=>{
 const s=fresh(),moved=reorderActiveFormation(s,'raptor',-1);
 assert.equal(moved.ok,true);assert.deepEqual(moved.save.formation,['rex','raptor','tri']);
 assert.equal(reorderActiveFormation(s,'rex',-1).ok,false);assert.equal(reorderActiveFormation(s,'missing',1).ok,false);
});
test('adding a companion assigns the next open position and removing one closes the gap',()=>{
 let s=fresh();s.dinos=s.dinos.map(d=>d.id==='stego'?{...d,owned:true}:d);
 const short=togglePackMember(s,'tri');assert.deepEqual(short.save.formation,['rex','raptor']);
 const added=togglePackMember(short.save,'stego');assert.deepEqual(added.save.formation,['rex','raptor','stego']);
});
test('renaming edits only the preset name, trimming whitespace and requiring a nonempty name',()=>{
 const s=stored(),p=first(s),r=renamePackPreset(s,p.id,'  Night watch  ',p.token);assert.equal(r.ok,true);assert.equal(first(r.save).name,'Night watch');
 assert.deepEqual(first(r.save).members,p.members);assert.equal(r.save.active,s.active);
 for(const name of ['', '   ',null,'a'.repeat(33)])assert.equal(renamePackPreset(s,p.id,name,p.token).ok,false);
});
test('names are case-insensitively unique and new-save names are bounded',()=>{
 const s=stored();assert.equal(storePackPreset(s,'TRAIL TEAM').ok,false);assert.equal(storePackPreset(s,'x'.repeat(33)).ok,false);
 const next=storePackPreset(s,'Another').save,p=packPresetsView(next).slots[1];assert.equal(renamePackPreset(next,p.id,'Trail Team',p.token).ok,false);
 assert.equal(storePackPreset(s,'🦖'.repeat(32)).ok,true);
});
test('replacing a team needs the reviewed preset token and never replaces the active party',()=>{
 const s=stored(),p=first(s),r=storePackPreset(s,p.name,['tri'],p.id,p.token);
 assert.equal(r.ok,true);assert.deepEqual(first(r.save).members,['tri']);assert.equal(r.save.active,s.active);
 assert.equal(storePackPreset(s,p.name,['tri'],p.id).ok,false);assert.equal(storePackPreset(s,p.name,['tri'],'pack-5',p.token).ok,false);
});
test('stale apply, replace, rename and delete requests are rejected atomically',()=>{
 const old=stored(),p=first(old),s=renamePackPreset(old,p.id,'Changed',p.token).save,before=dump(s);
 for(const r of [applyPackPreset(s,p.id,p.token),storePackPreset(s,'Changed',['rex'],p.id,p.token),renamePackPreset(s,p.id,'Again',p.token),deletePackPreset(s,p.id,p.token)])assert.equal(r.ok,false);
 assert.equal(dump(s),before);
});
test('missing or unrecruited members prevent any partial application',()=>{
 const s=stored(),p=first(s);s.dinos=s.dinos.map(d=>d.id==='rex'?{...d,owned:false}:d);const before=dump(s);
 assert.equal(first(s).missing[0],'rex');assert.equal(applyPackPreset(s,p.id,p.token).ok,false);assert.equal(dump(s),before);
 assert.equal(storePackPreset(s,'Missing',['rex']).ok,false);
});
test('invalid and duplicate team members never create a saved pack',()=>{
 const s=fresh(),before=dump(s);
 for(const members of [[],['rex','rex'],['rex','tri','raptor','rex'],['missing'],[null],['rex\n'],{},null])assert.equal(storePackPreset(s,'Invalid',members).ok,false);
 assert.equal(dump(s),before);
});
test('normalization tolerates corrupt JSON and strips unrelated state',()=>{
 const s=normalizePackPresets({slots:[null,{id:['pack-1'],name:'Bad',members:['rex']},{id:'pack-1',name:' A\u0000  name ',members:['rex'],bones:999999},{id:'pack-1',name:'Dupe',members:['tri']},{id:'pack-2',name:'Duplicate members',members:['rex','rex']},{id:'pack-3',name:'x'.repeat(70),members:['tri']},{id:'pack-99',members:['rex']}]});
 assert.equal(s.slots.length,2);assert.equal(s.slots[0].name,'A name');assert.equal(s.slots[1].name.length,32);assert.equal(s.slots[0].bones,undefined);
 for(const raw of [null,undefined,{}, {slots:'bad'}])assert.deepEqual(normalizePackPresets(raw),freshPackPresets());
});
test('unavailable but well-formed imported IDs remain visible rather than silently selecting another creature',()=>{
 const s=fresh();s.packPresets={slots:[{id:'pack-1',name:'Old team',members:['bred-missing-123']}]};
 const loaded=restore(s,now),p=first(loaded);assert.equal(p.missing.length,1);assert.equal(p.membersData[0].unavailable,true);assert.equal(applyPackPreset(loaded,p.id,p.token).ok,false);
});
test('presets survive JSON import and current cloud validation without changing other save records',()=>{
 const s=storePackPreset(stored(),'Small team',['tri','rex']).save,loaded=restore(JSON.parse(dump(s)),now);
 assert.deepEqual(loaded.packPresets,s.packPresets);assert.deepEqual(loaded.inventory,s.inventory);assert.deepEqual(loaded.campSkills,s.campSkills);assert.deepEqual(loaded.workshop,s.workshop);assert.deepEqual(loaded.journey,s.journey);assert.deepEqual(loaded.weekly,s.weekly);assert.equal(validateCloudSave(loaded),null);
});
test('two hatchlings of the same species retain their individual identities in saved packs',()=>{
 let s=fresh();s.bones=100000;s.idle.herbs=100;s.dinos=s.dinos.map(d=>['rex','raptor'].includes(d.id)?{...d,level:50}:d);
 const egg=breedEgg(s,'rex','raptor',species,now,()=>0),hatched=hatchEgg(egg.save,egg.egg.id,species,egg.egg.readyAt);s=hatched.save;
 const child={...hatched.child,id:'bred-second-child-123',name:'Second hatchling'};s.dinos.push(child);
 s=storePackPreset(s,'The hatchlings',[hatched.child.id,child.id]).save;const loaded=restore(s,now),p=first(loaded),r=applyPackPreset(loaded,p.id,p.token);
 assert.equal(r.ok,true);assert.deepEqual(r.save.active,[hatched.child.id,child.id]);assert.equal(p.missing.length,0);
});
test('manual member toggles enforce ownership, one remaining companion and three-member capacity',()=>{
 const s=fresh(),extra=s.dinos.find(d=>!d.owned);assert.equal(togglePackMember(s,extra.id).ok,false);assert.equal(togglePackMember(s,'missing').ok,false);
 let r=togglePackMember(s,'rex');assert.equal(r.ok,true);r=togglePackMember(r.save,'tri');assert.equal(r.ok,true);assert.equal(togglePackMember(r.save,'raptor').ok,false);
 r=togglePackMember(r.save,'tri');r=togglePackMember(r.save,'rex');r.save.dinos=r.save.dinos.map(d=>d.id===extra.id?{...d,owned:true}:d);
 assert.equal(togglePackMember(r.save,extra.id).ok,false);
});
test('combat snapshots remain unchanged when a later preset operation changes the saved party',()=>{
 const s=stored(),party=s.dinos.filter(d=>s.active.includes(d.id)),battle=createBattle(encounters[0],party,s),before=dump(battle);
 const solo=storePackPreset(s,'Solo',['rex']).save,p=packPresetsView(solo).slots[1];assert.equal(applyPackPreset(solo,p.id,p.token).ok,true);assert.equal(dump(battle),before);
});
test('reset creates no saved packs from a previous campaign',()=>{
 assert.equal(stored().packPresets.slots.length,1);assert.equal(fresh().packPresets.slots.length,0);
});
test('pack queries and validation are pure when the entire save is frozen',()=>{
 const s=freeze(stored()),before=dump(s);const p=first(s);assert.equal(p.token,presetToken(p));
 assert.equal(applyPackPreset(s,p.id,p.token).ok,true);assert.equal(deletePackPreset(s,p.id,p.token).ok,true);assert.equal(dump(s),before);
});
