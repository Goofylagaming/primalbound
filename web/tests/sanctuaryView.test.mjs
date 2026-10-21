import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,species,speciesForDino} from '../src/game.js';
import {sanctuaryView,SANCTUARY_PAGE_SIZE,companionCardStats} from '../src/sanctuaryView.js';
import {growthBonuses,effectiveGrowthStats} from '../src/growth.js';
import {geneBonuses} from '../src/breeding.js';
import {mutationBonus} from '../src/endgame.js';
import {equipmentStats} from '../src/equipment.js';
const fresh=()=>newSave(Date.UTC(2026,9,22));
test('collection renders at most 24 cards and pagination reaches every creature without duplicates',()=>{
 const s=fresh(),view=sanctuaryView(s),ids=[];assert.equal(view.items.length,SANCTUARY_PAGE_SIZE);assert.equal(view.total,species.length);
 for(let page=1;page<=view.pages;page++){const current=sanctuaryView(s,{page});assert.ok(current.items.length<=24);ids.push(...current.items.map(i=>i.dino.id));}
 assert.equal(ids.length,species.length);assert.equal(new Set(ids).size,species.length);
});
test('name search includes player-named hatchlings and is case/whitespace insensitive',()=>{
 const s=fresh();s.dinos.push({...s.dinos[0],id:'bred-test-one',speciesId:'rex',name:'Moon Biscuit',owned:true});
 const v=sanctuaryView(s,{query:'  moon BISCUIT  '});assert.equal(v.total,1);assert.equal(v.items[0].dino.id,'bred-test-one');
 assert.ok(sanctuaryView(s,{query:'tyrannosaurus'}).total>=2);
});
test('owned, active and recruitable filters match actual unlock rules without unlocking hybrids',()=>{
 const s=fresh();assert.equal(sanctuaryView(s,{filter:'Owned'}).total,3);assert.equal(sanctuaryView(s,{filter:'Active pack'}).total,3);
 s.stage=10000;const all=sanctuaryView(s,{filter:'Recruitable'});assert.ok(all.total>0);
 for(let page=1;page<=all.pages;page++)for(const {dino:d,species:x} of sanctuaryView(s,{filter:'Recruitable',page}).items){assert.equal(d.owned,false);assert.ok(x.unlock<=s.stage);assert.notEqual(x.group,'Hybrids');}
});
test('rarity, growth and name sorting use stable tie breaks and never mutate roster order',()=>{
 const s=fresh();s.dinos.find(d=>d.id==='rex').level=99;const before=JSON.stringify(s);
 assert.equal(sanctuaryView(s,{sort:'Growth'}).items[0].dino.id,'rex');
 assert.equal(sanctuaryView(s,{sort:'Rarity'}).items[0].species.rarity,'Legendary');
 const names=sanctuaryView(s,{sort:'Name'}).items.map(({dino:d,species:x})=>d.name||x.name);assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b)));
 assert.equal(JSON.stringify(s),before);
});
test('empty results and out-of-range pages are bounded rather than blank invalid screens',()=>{
 const s=fresh();const v=sanctuaryView(s,{query:'NO-SUCH-CREATURE',page:500});assert.equal(v.total,0);assert.equal(v.page,1);assert.equal(v.pages,1);assert.equal(v.from,0);assert.equal(v.to,0);
 assert.equal(sanctuaryView(s,{page:NaN}).page,1);assert.equal(sanctuaryView(s,{page:-30}).page,1);
 assert.equal(sanctuaryView(s,{filter:'Owned',page:100}).items.length,3);
});
test('creature card stats match the existing growth, gene, mutation and equipment calculations',()=>{
 const s=fresh();for(const d of s.dinos.filter(d=>d.owned)){
  const raw=effectiveGrowthStats(d),g=growthBonuses(d),gene=geneBonuses(d),m=mutationBonus(d),gear=equipmentStats(d.id,s.inventory);
  assert.deepEqual(companionCardStats(d,s.inventory),{attack:Math.round(raw.atk*g.attack*gene.attack*m.attack)+gear.attack,hp:Math.round(raw.hp*g.hp*gene.hp*m.hp)+gear.hp});
 }
});
test('every existing category and diet remains filterable',()=>{
 const s=fresh();for(const filter of ['Expanded roster','Hybrids','Dinosaurs','Fliers','Oceans','Mammals','Deepwilds','Carnivore','Herbivore','Omnivore'])assert.ok(sanctuaryView(s,{filter}).total>0,filter);
});
