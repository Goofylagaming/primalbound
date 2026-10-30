import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,species} from '../src/game.js';
import {codexView} from '../src/creatureCodex.js';
import {codexBrowser,CODEX_PAGE_SIZE} from '../src/codexBrowser.js';
const now=1793232000000;
test('browser pages cover the real catalog once in its existing order',()=>{
 const view=codexView(newSave(now)),seen=[];
 for(let page=1;page<=Math.ceil(view.total/CODEX_PAGE_SIZE);page++){
  const window=codexBrowser(view.rows,{page});assert.ok(window.rows.length<=24);
  assert.ok(window.rows.length>0);seen.push(...window.rows.map(row=>row.species.id));
 }
 assert.deepEqual(seen,species.map(s=>s.id));assert.equal(new Set(seen).size,view.total);
});
test('empty, invalid and stale pages stay bounded and cannot retain a hidden selection',()=>{
 const rows=codexView(newSave(now)).rows,before=JSON.stringify(rows);
 assert.equal(codexBrowser(rows,{page:Infinity}).page,1);assert.equal(codexBrowser(rows,{page:-5}).page,1);
 const final=codexBrowser(rows,{page:999,selectedId:'rex'});assert.equal(final.page,final.pages);assert.notEqual(final.selected.species.id,'rex');
 const empty=codexBrowser([],{page:999,selectedId:'rex'});assert.equal(empty.selected,null);assert.equal(empty.from,0);assert.equal(empty.to,0);assert.equal(empty.page,1);
 assert.equal(JSON.stringify(rows),before);
});
test('named hatchling search preserves individual identity, species totals and carrier counts',()=>{
 const save=newSave(now),rex=save.dinos.find(d=>d.id==='rex');
 save.dinos.push({...rex,id:'bred-codex-browser',speciesId:'rex',name:'Fern Hunter',genes:['shell','apex'],generation:2});
 const before=JSON.stringify(save),view=codexView(save,{search:'fern hunter'}),window=codexBrowser(view.rows);
 assert.equal(view.ownedSpecies,3);assert.equal(view.rows.length,1);assert.equal(window.selected.species.id,'rex');
 assert.deepEqual(window.selected.individuals.map(d=>d.id),['rex','bred-codex-browser']);
 assert.equal(window.selected.genes.find(g=>g.id==='apex').carriers,2);assert.equal(window.selected.genes.find(g=>g.id==='shell').carriers,1);
 assert.equal(JSON.stringify(save),before);
});
