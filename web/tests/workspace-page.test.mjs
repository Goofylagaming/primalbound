import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {EQUIPMENT} from '../src/equipmentCatalog.js';
import {makeGear} from '../src/equipment.js';
import {workspacePage} from '../src/workspacePage.js';
test('companion pages retain individual identity across same-species, same-name hatchlings',()=>{
 const save=newSave(1793232000000),parent=save.dinos[0];save.dinos.slice(0,26).forEach(d=>d.owned=true);save.dinos.push({...parent,id:'bred-page-a',speciesId:parent.id,name:'Twin'},{...parent,id:'bred-page-b',speciesId:parent.id,name:'Twin'});
 const before=JSON.stringify(save),rows=save.dinos.filter(d=>d.owned),view=workspacePage(rows,{page:2,selectedId:'bred-page-b'});
 assert.equal(view.selected.id,'bred-page-b');assert.ok(view.items.some(d=>d.id==='bred-page-a'));assert.equal(view.total,28);assert.equal(JSON.stringify(save),before);
 const filtered=workspacePage(rows.filter(d=>d.id==='bred-page-a'),{page:2,selectedId:'bred-page-b'});assert.equal(filtered.page,1);assert.equal(filtered.selected.id,'bred-page-a');
});
test('item pages select exact unique items even when every base item and level matches',()=>{
 const items=Array.from({length:35},(_,i)=>makeGear(EQUIPMENT[0].id,1793232000000+i)),rows=items.map(item=>({id:item.uid,item})),before=JSON.stringify(items);
 const first=workspacePage(rows),last=workspacePage(rows,{page:2,selectedId:items.at(-1).uid});assert.equal(first.items.length,24);assert.equal(last.items.length,11);assert.equal(last.selected.item.uid,items.at(-1).uid);assert.equal(new Set([...first.items,...last.items].map(x=>x.id)).size,35);assert.equal(JSON.stringify(items),before);
});
test('removed selections, empty filters and out-of-range pages never retain a stale action target',()=>{
 const rows=[{id:'a'},{id:'b'}];assert.equal(workspacePage(rows,{page:Infinity,selectedId:'removed'}).selected.id,'a');assert.equal(workspacePage(rows,{page:999}).page,1);assert.equal(workspacePage(rows,{page:-4}).page,1);
 assert.deepEqual(workspacePage([],{page:999,selectedId:'a'}),{items:[],page:1,pages:1,total:0,from:0,to:0,selected:null});
});
