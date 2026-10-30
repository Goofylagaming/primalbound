import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {sanctuaryView} from '../src/sanctuaryView.js';
const now=1793232000000;
test('an individual record can locate its real late collection page without changing the save',()=>{
 const save=newSave(now),all=[];for(let page=1;page<=sanctuaryView(save).pages;page++)all.push(...sanctuaryView(save,{page}).items);
 const id=all.at(-1).dino.id,before=JSON.stringify(save),view=sanctuaryView(save,{focusId:id});
 assert.ok(view.page>1);assert.ok(view.items.some(row=>row.dino.id===id));assert.equal(JSON.stringify(save),before);
});
test('focus cannot expose records excluded by the current filter and unknown IDs retain the requested page',()=>{
 const save=newSave(now),last=save.dinos.at(-1).id,filtered=sanctuaryView(save,{query:'tyranno',focusId:last});
 assert.ok(filtered.items.every(row=>row.species.id==='rex'));assert.equal(filtered.total,1);
 assert.equal(sanctuaryView(save,{page:2,focusId:'no-such-companion'}).page,2);
});
test('individual focus and paging preserve same-species hatchling identities and owned counts',()=>{
 const save=newSave(now),parent=save.dinos.at(-1);save.dinos.push({...parent,id:'bred-focus-late',speciesId:parent.id,name:'Late Hatchling',owned:true,generation:2});
 const before=JSON.stringify(save),view=sanctuaryView(save,{focusId:'bred-focus-late'});
 assert.ok(view.items.some(row=>row.dino.id==='bred-focus-late'));assert.equal(view.owned,4);
 const all=[];for(let page=1;page<=view.pages;page++)all.push(...sanctuaryView(save,{page}).items.map(row=>row.dino.id));
 assert.equal(new Set(all).size,save.dinos.length);assert.equal(JSON.stringify(save),before);
});
