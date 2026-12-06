import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {saveTrainingProject,trainingProjectProgress} from '../src/trainingProject.js';
import {prepareTraining} from '../src/trainingGrounds.js';

test('a saved training project follows its individual into isolated practice',()=>{
 const save=newSave(0);
 assert.equal(saveTrainingProject(save,{id:'missing',growth:80,gear:3}).ok,false);
 const project={id:'rex',growth:80,gear:3};
 const saved=saveTrainingProject(save,project).save;
 const restored=restore(JSON.parse(JSON.stringify(saved)),0);
 assert.deepEqual(restored.trainingProject,project);
 assert.deepEqual(trainingProjectProgress(restored,restored.dinos.find(dino=>dino.id==='rex')),{growth:1,gear:1});
 const practice=prepareTraining(restored,1,'project');
 assert.ok(practice.ok,practice.reason);
 assert.deepEqual(practice.packs[0].members,['rex']);
 assert.deepEqual(restored.active,save.active);
 assert.equal(saveTrainingProject(restored,null).save.trainingProject,undefined);
});
