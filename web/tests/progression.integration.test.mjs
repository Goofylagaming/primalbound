import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newSave,restore,species} from '../src/game.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {encodeSave,decodeSave} from '../src/saveEncoding.js';
import {JOURNEY_CHAPTERS,JOURNEY_GOALS,journeyView,observeJourney,claimJourney,normalizeJourney} from '../src/journey.js';
import {JOURNEY_RULES,journeyStateView} from '../src/journeyState.js';
import {PROGRESSION_GOALS} from '../src/progressionMilestones.js';
import {HABITATS,habitatReserves,HABITAT_DECORATIONS,HABITAT_DECORATION_RESIDENTS} from '../src/sanctuaryHabitats.js';
import {habitatPlan,breedingTargetChance} from '../src/progressionPlanning.js';
import {breedingPartnerAdvice} from '../src/breedingAdvice.js';
import {breedingPlan} from '../src/breeding.js';
const now=1794220800000,ids=PROGRESSION_GOALS.map(g=>g.id),reward=PROGRESSION_GOALS.reduce((s,g)=>({bones:s.bones+g.reward.bones,essence:s.essence+g.reward.essence,shards:s.shards+g.reward.shards}),{bones:0,essence:0,shards:0});
function rich(){const s=newSave(now);s.stage=2001;s.wins=1000;s.dinos.forEach(d=>d.owned=true);s.speciesMastery={rex:250,tri:50,raptor:50};s.habitatDecorations=[...HABITATS];s.hatchery.totalHatched=20;s.ancientRift={next:1,active:null,bestDepth:10};s.dinos.push({...s.dinos[0],id:'bred-foundation',speciesId:'rex',generation:3,genes:['apex','apex'],parents:['rex','raptor'],hatchedAt:now});return s;}
const resources=s=>({bones:s.bones,essence:s.essence,shards:s.shards});
test('presentation metadata and compact startup rules match for all 45 goals',()=>{
 assert.equal(JOURNEY_GOALS.length,45);assert.equal(JOURNEY_CHAPTERS.length,10);
 assert.deepEqual(JOURNEY_RULES,JOURNEY_GOALS.map(({id,metric,target,reward})=>({id,metric,target,reward})));
 const baseline=JSON.parse(fs.readFileSync(new URL('./fixtures/w65-journey-goals.json',import.meta.url)));
 assert.deepEqual(JOURNEY_GOALS.filter(g=>!ids.includes(g.id)),baseline);
});
test('all 15 foundation goals can be earned from existing records without paying on view',()=>{
 const s=rich(),before=JSON.stringify(s),v=journeyView(s);assert.equal(v.goals.filter(g=>ids.includes(g.id)&&g.ready).length,15);assert.equal(JSON.stringify(s),before);
 const observed=observeJourney(s);assert.deepEqual(resources(observed),resources(s));assert.deepEqual(observed.inventory,s.inventory);
});
test('one explicit atomic claim pays exact rewards once and preserves all game systems',()=>{
 const s=rich(),r=claimJourney(s,ids);assert.equal(r.ok,true,r.reason);assert.deepEqual(r.reward,reward);
 for(const key of Object.keys(reward))assert.equal(r.save[key],s[key]+reward[key]);
 for(const key of Object.keys(s).filter(k=>!['journey','bones','essence','shards'].includes(k)))assert.deepEqual(r.save[key],s[key],key);
 assert.equal(claimJourney(r.save,ids).ok,false);
});
test('mixed ready and unearned selection does not partially pay',()=>{
 const s=newSave(now);s.speciesMastery={rex:10};const before=JSON.stringify(s),r=claimJourney(s,['mastery-first-tracker','collection-hundred-species']);assert.equal(r.ok,false);assert.equal(JSON.stringify(s),before);
});
test('earned records remain permanent after companions or habitat assignments change',()=>{
 const s=observeJourney(rich());s.dinos=newSave(now).dinos;s.speciesMastery={};s.habitatDecorations=[];s.hatchery.totalHatched=0;s.ancientRift={next:1,active:null};s.stage=1;s.wins=0;
 assert.equal(journeyView(s).goals.filter(g=>ids.includes(g.id)&&g.earned).length,15);
});
for(const version of [20,23,29,30,31,32])test('format '+version+' upgrades preserve currency, items and old claims',()=>{
 const s=newSave(now);s.version=version;s.stage=11;s.journey={version:1,earned:['first-trail'],claimed:['first-trail'],pinned:null};const before=JSON.stringify(s),r=restore(s,now);
 assert.equal(r.version,SAVE_FORMAT_VERSION);assert.equal(SAVE_FORMAT_VERSION,38);assert.equal(JSON.stringify(s),before);assert.deepEqual(resources(r),resources(s));assert.deepEqual(r.inventory,s.inventory);assert.ok(r.journey.claimed.includes('first-trail'));assert.ok(!r.journey.claimed.some(id=>ids.includes(id)));
});
test('new claims survive JSON, restore and real compact envelopes without replay',()=>{
 const r=claimJourney(rich(),ids);assert.equal(r.ok,true,r.reason);r.save.dinos.filter(d=>d.owned).forEach(d=>d.behaviour='bold');
 const compact=encodeSave(r.save);assert.ok(compact.saveEncoding);const decoded=decodeSave(compact),loaded=restore(JSON.parse(JSON.stringify(compact)),now);
 assert.deepEqual(decoded.journey,r.save.journey);assert.deepEqual(loaded.journey.claimed,r.save.journey.claimed);assert.equal(claimJourney(loaded,ids).ok,false);assert.deepEqual(resources(loaded),resources(r.save));
});
test('state and presentation views agree on eligibility and resources',()=>{
 const s=observeJourney(rich()),a=journeyView(s),b=journeyStateView(s);assert.deepEqual(a.ready.map(g=>g.id),b.ready.map(g=>g.id));assert.deepEqual(a.reward,b.reward);assert.equal(a.focus.id,b.focus.id);assert.ok(a.focus.description);
});
test('normalization rejects unknown goal IDs without inventing rewards',()=>{
 const j=normalizeJourney({earned:[ids[0],'fake'],claimed:[ids[1],'fake'],pinned:'fake'});assert.deepEqual(j.claimed,[ids[1]]);assert.equal(j.pinned,null);assert.equal(j.earned.length,2);
});
test('habitat planner follows the actual Sanctuary reserve eligibility rules',()=>{
 const s=newSave(now);s.dinos.find(d=>d.id==='stego').owned=true;s.sanctuaryHabitats={rex:'Forest',stego:'Forest'};
 const v=habitatPlan(s,habitatReserves(s),HABITATS,HABITAT_DECORATIONS,HABITAT_DECORATION_RESIDENTS);assert.equal(v.rows[0].residents,1);assert.equal(v.rows[0].unavailable,1);
});
test('breeding adviser matches the live engine joint probabilities and spends nothing',()=>{
 const s=newSave(now);s.bones=10000;s.idle.herbs=10;s.dinos.filter(d=>d.owned).forEach(d=>d.level=25);
 const before=JSON.stringify(s),target={speciesId:'rex',geneId:'apex',copies:2};const advice=breedingPartnerAdvice(s,'rex',target,species,now);
 assert.equal(advice.rows.length,1);assert.equal(advice.rows[0].id,'raptor');assert.equal(advice.rows[0].chance,.5);assert.equal(advice.rows[0].plan.ok,true);
 assert.equal(advice.rows[0].chance,breedingTargetChance(breedingPlan(s,'rex','raptor',species,now),target));assert.equal(JSON.stringify(s),before);
});
test('breeding advice exposes cooldown and resource failures instead of claiming availability',()=>{
 const s=newSave(now);s.dinos.filter(d=>d.owned).forEach(d=>d.level=25);s.hatchery.cooldowns.rex=now+100000;
 const r=breedingPartnerAdvice(s,'rex',{speciesId:'rex',geneId:''},species,now);assert.ok(r.rows.length);assert.equal(r.rows[0].plan.ok,false);assert.ok(r.rows[0].plan.reason);
});
