import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters,species} from '../src/game.js';
import {awardCampaignVictory} from '../src/campaignRewards.js';
import {normalizeSpeciesMastery,recordSpeciesVictory} from '../src/speciesMastery.js';

test('a played campaign victory credits each participating natural species once',()=>{
 const save=newSave(0),encounter=encounters[0];
 const battle={index:1,ended:true,victory:true,units:[
  {id:'rex',speciesId:'rex',hp:0},
  {id:'offspring-rex',speciesId:'rex',hp:10},
  {id:'tri',speciesId:'tri',hp:20},
  {id:'hybrid',speciesId:species.find(entry=>entry.group==='Hybrids').id,hp:10},
 ]};
 const result=awardCampaignVictory(save,encounter,battle,[],0);
 assert.deepEqual(result.speciesMastery,{rex:1,tri:1});
 assert.deepEqual(restore(JSON.parse(JSON.stringify(result)),0).speciesMastery,result.speciesMastery);
 assert.equal(awardCampaignVictory(save,encounter,{...battle,victory:false},[],0),save);
});

test('mastery sanitizes unknown species and caps progress at the final title',()=>{
 assert.deepEqual(normalizeSpeciesMastery({rex:900,tri:-1,raptor:1.5,unknown:4},species),{rex:250});
 assert.deepEqual(recordSpeciesVictory({rex:250},[{speciesId:'rex'}],species),{rex:250});
});
