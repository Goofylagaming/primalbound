import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {WORKS,WORKS_SKILLS,ITEMS,TOOL,freshSkillWorks,normalizeSkillWorks,settleWorks,startWorks,collectWorks,stopWorks,sellItem,buyTool,setToolAuto,eatMeal,actionMs,worksLevel,MEAL_COOLDOWN_MS} from '../src/skillWorks.js';
import {xpForLevel} from '../src/campSkills.js';

const T=1_800_000_000_000;
const withWorks=(save,works)=>({...save,skillWorks:normalizeSkillWorks({...freshSkillWorks(),...works})});

test('every activity names a real skill, items and an input/output table',()=>{
 for(const w of WORKS){
  assert.ok(WORKS_SKILLS.some(s=>s.id===w.skill),w.id);
  for(const id of Object.keys(w.output))assert.ok(ITEMS[id],id);
  for(const id of Object.keys(w.input||{}))assert.ok(ITEMS[id]||['stones','herbs'].includes(id),id);
 }
 assert.equal(new Set(WORKS.map(w=>w.id)).size,WORKS.length);
});

test('new and loaded saves carry a clean skillWorks block',()=>{
 const save=newSave(T);
 assert.equal(save.skillWorks,undefined,'saves stay the same size until the crew is used');
 assert.deepEqual(restore(JSON.parse(JSON.stringify(save))).skillWorks,undefined);
 const loaded0=restore(JSON.parse(JSON.stringify({...save,skillWorks:{skills:{fishing:{xp:-5}},items:{bogus:5,reedfin:3},job:'trench-line'}})));
 const loaded={skillWorks:normalizeSkillWorks(loaded0.skillWorks)};
 assert.equal(loaded.skillWorks.skills.fishing.xp,0);
 assert.deepEqual(loaded.skillWorks.items,{reedfin:3});
 assert.equal(loaded.skillWorks.job,null,'a locked activity is not restored');
});

test('fishing gathers fish and XP over time, keeping partial progress',()=>{
 const started=startWorks(newSave(T),'reed-shallows',T);
 assert.ok(started.ok);
 const r=collectWorks(started.save,T+150_000);
 assert.ok(r.ok);
 assert.equal(r.save.skillWorks.items.reedfin,2);
 assert.equal(r.save.skillWorks.skills.fishing.xp,20);
 assert.equal(r.save.skillWorks.partial['reed-shallows'],30_000);
 const again=collectWorks(r.save,T+180_000);
 assert.equal(again.save.skillWorks.items.reedfin,3);
});

test('production consumes inputs, uses camp stone and stops when it runs out',()=>{
 let save=withWorks(newSave(T),{items:{'mosswood-log':2}});
 save={...save,idle:{...save.idle,stones:5}};
 const started=startWorks(save,'fletch-mosswood',T);
 assert.ok(started.ok,started.reason);
 const r=collectWorks(started.save,T+10*60_000);
 assert.ok(r.ok);
 assert.equal(r.preview.cycles,2);
 assert.ok(r.preview.stalled);
 assert.equal(r.save.skillWorks.items['mosswood-arrows'],20);
 assert.equal(r.save.skillWorks.items['mosswood-log'],undefined);
 assert.equal(r.save.idle.stones,3);
 assert.equal(r.save.skillWorks.job,null,'the crew rests once inputs run out');
 const blocked=startWorks(r.save,'fletch-mosswood',T+11*60_000);
 assert.equal(blocked.ok,false);
});

test('activities are level gated',()=>{
 const r=startWorks(newSave(T),'silver-run',T);
 assert.equal(r.ok,false);
 assert.match(r.reason,/Fishing level 10/);
});

test('offline progress is capped like camp gathering',()=>{
 const started=startWorks(newSave(T),'reed-shallows',T);
 const r=collectWorks(started.save,T+48*3600_000);
 assert.equal(r.preview.cycles,12*60);
 assert.ok(r.preview.capReached);
});

test('firekeeping and mastery shorten workshop actions',()=>{
 const base=WORKS.find(w=>w.id==='grill-reedfin');
 assert.equal(actionMs(freshSkillWorks(),base),30000);
 const works=normalizeSkillWorks({skills:{firekeeping:{xp:xpForLevel(50)},cooking:{actions:1000}}});
 assert.equal(worksLevel(works,'firekeeping'),50);
 assert.equal(actionMs(works,base),Math.floor(30000*(100-15-10)/100));
});

test('skill tools add one output and 5% XP, and auto-restock spends Bones',()=>{
 let save=withWorks(newSave(T),{skills:{fishing:{xp:xpForLevel(10),actions:0,carry:0}}});
 save={...save,bones:2000};
 const bought=buyTool(save,'fishing',T);
 assert.ok(bought.ok,bought.reason);
 assert.equal(bought.save.bones,1500);
 assert.equal(buyTool(bought.save,'fishing',T).ok,false);
 const auto=setToolAuto(bought.save,'fishing',true,T).save;
 const started=startWorks({...auto,skillWorks:{...auto.skillWorks,tools:{fishing:{charges:1,auto:true}}}},'reed-shallows',T).save;
 const r=collectWorks(started,T+120_000);
 assert.equal(r.save.skillWorks.items.reedfin,4);
 assert.equal(r.preview.toolsBought,1);
 assert.equal(r.save.bones,1000);
 assert.equal(r.save.skillWorks.tools.fishing.charges,TOOL.charges-1);
 assert.equal(r.preview.xp,22);
});

test('tools need level 10 and enough Bones',()=>{
 assert.match(buyTool({...newSave(T),bones:9999},'smithing',T).reason,/level 10/);
 const leveled=withWorks({...newSave(T),bones:10},{skills:{smithing:{xp:xpForLevel(10)}}});
 assert.match(buyTool(leveled,'smithing',T).reason,/500 Bones/);
});

test('selling pays Bones and meals restore stamina on a cooldown',()=>{
 let save=withWorks({...newSave(T),bones:0,stamina:{value:50,updatedAt:T}},{items:{'grilled-reedfin':3,'basalt-bar':2}});
 const sold=sellItem(save,'basalt-bar',2,T);
 assert.ok(sold.ok);
 assert.equal(sold.save.bones,30);
 assert.equal(sold.save.skillWorks.items['basalt-bar'],undefined);
 assert.equal(sellItem(sold.save,'basalt-bar',1,T).ok,false);
 const ate=eatMeal(sold.save,'grilled-reedfin',T);
 assert.ok(ate.ok,ate.reason);
 assert.equal(ate.save.stamina.value,55);
 assert.equal(ate.save.skillWorks.items['grilled-reedfin'],2);
 assert.equal(eatMeal(ate.save,'grilled-reedfin',T+1000).ok,false);
 assert.ok(eatMeal(ate.save,'grilled-reedfin',T+MEAL_COOLDOWN_MS).ok);
});

test('stopping keeps earned output and rests the crew',()=>{
 const started=startWorks(newSave(T),'fern-thicket',T).save;
 const r=stopWorks(started,T+61_000);
 assert.ok(r.ok);
 assert.equal(r.save.skillWorks.items['mosswood-log'],1);
 assert.equal(r.save.skillWorks.job,null);
 assert.equal(stopWorks(r.save,T+62_000).ok,false);
});

test('settleWorks never moves time backwards or credits a rested crew',()=>{
 const r=settleWorks(freshSkillWorks(),{stones:0,herbs:0,bones:0},T);
 assert.equal(r.cycles,0);
 assert.throws(()=>settleWorks(freshSkillWorks(),{},-1));
});
