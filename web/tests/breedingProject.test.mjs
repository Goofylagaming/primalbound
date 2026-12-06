import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species} from '../src/game.js';
import {breedingProjectMatches,breedingProjectChance,saveBreedingProject} from '../src/breedingProject.js';

test('project saves exact unordered gene pairs and matches only hatched individuals',()=>{
 const save=newSave(0);
 const target={speciesId:'rex',genes:['shell','apex']};
 const stored=saveBreedingProject(save,target,species);
 assert.ok(stored.ok);
 const project=restore(JSON.parse(JSON.stringify(stored.save)),0).breedingProject;
 assert.deepEqual(project,{speciesId:'rex',genes:['apex','shell']});
 const companion={owned:true,speciesId:'rex',genes:['shell','apex']};
 assert.deepEqual(breedingProjectMatches({dinos:[{...companion,id:'rex'},{...companion,id:'bred-match'},{...companion,id:'bred-other',genes:['shell','shell']}]},project).map(dino=>dino.id),['bred-match']);
 assert.equal(breedingProjectChance({hasForecast:true,speciesOutcomes:[{id:'rex',chance:.5}],geneOutcomes:[{genes:['apex','shell'],chance:.25}]},project),.125);
 assert.equal(saveBreedingProject(save,{...target,genes:['shell','unknown']},species).ok,false);
 assert.equal(saveBreedingProject(stored.save,null,species).save.breedingProject,undefined);
});
