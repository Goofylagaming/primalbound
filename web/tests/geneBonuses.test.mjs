import test from "node:test";import assert from "node:assert/strict";
import {geneBonuses,speciesIdOf} from "../src/geneBonuses.js";
import {geneBonuses as hatcheryGeneBonuses,speciesIdOf as hatcherySpeciesIdOf} from "../src/breeding.js";
test("startup gene helpers exactly match breeding engine helpers",()=>{
 for(const dino of [{id:"rex"},{id:"bred-1",speciesId:"rex",genes:["apex"]},{id:"bred-2",speciesId:"tri",genes:["shell","adapt"]},{id:"bred-3",speciesId:"raptor",genes:["bad","apex"]}]){
  assert.deepEqual(geneBonuses(dino),hatcheryGeneBonuses(dino));assert.equal(speciesIdOf(dino),hatcherySpeciesIdOf(dino));
 }
});
