import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {recipeBook} from '../src/workshopPlanner.js';
import {workshopFamilies,workshopFamily} from '../src/workshopFamilies.js';
import {xpForLevel,freshCampSkills} from '../src/campSkills.js';
const now=1793232000000;
test('display collections cover every real recipe once without inventing recipes',()=>{
 const rows=recipeBook(newSave(now),{},now),groups=workshopFamilies(rows);
 assert.equal(groups[0].count,rows.length);
 assert.equal(groups.slice(1).reduce((sum,g)=>sum+g.count,0),rows.length);
 assert.equal(new Set(rows.map(r=>r.recipe.id)).size,rows.length);
 for(const row of rows)assert.equal(groups.filter(g=>g.id!=='all'&&g.id===workshopFamily(row)).length,1);
});
test('Ancient blueprints remain distinct from ordinary legendary gear',()=>{
 const rows=recipeBook(newSave(now),{},now),ancient=rows.filter(r=>r.recipe.ancientId);
 assert.ok(ancient.length>0);assert.ok(ancient.every(r=>workshopFamily(r)==='Ancient'&&!r.unlocked));
 assert.ok(workshopFamilies(rows).some(g=>g.id==='Ancient'&&g.unlocked===0));
});
test('collection counts retain the cleared-stage boundary and skill locks',()=>{
 const s=newSave(now);s.campSkills=freshCampSkills();s.campSkills.skills.crafting.xp=xpForLevel(50);s.stage=10;
 const before=JSON.stringify(s),locked=recipeBook(s,{},now);
 assert.equal(locked.find(r=>r.recipe.id==='iron-kit').unlocked,false);
 workshopFamilies(locked);assert.equal(JSON.stringify(s),before);
 s.stage=11;assert.equal(recipeBook(s,{},now).find(r=>r.recipe.id==='iron-kit').unlocked,true);
 s.campSkills.skills.crafting.xp=0;assert.equal(recipeBook(s,{},now).find(r=>r.recipe.id==='iron-kit').unlocked,false);
});
