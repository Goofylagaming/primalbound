/** Update only catalogue-size/current-format expectations for the additive W66 release. */
import fs from 'node:fs';
function replace(text,from,to,count=1){
 if(text.split(from).length-1!==count)throw Error('Expected '+count+' occurrences of '+from);
 return text.replaceAll(from,to);
}
const path='web/tests/journey.test.mjs';let source=fs.readFileSync(path,'utf8');
if(!source.includes('original thirty goals retain five six-goal chapters')){
 source="import {PROGRESSION_GOALS,PROGRESSION_CHAPTERS} from '../src/progressionMilestones.js';\n"+source;
 const before=`test('thirty unique, positive-reward goals cover five six-goal chapters',()=>{
 assert.equal(JOURNEY_GOALS.length,30);assert.equal(new Set(JOURNEY_GOALS.map(g=>g.id)).size,30);
 assert.equal(JOURNEY_CHAPTERS.length,5);
 for(const c of JOURNEY_CHAPTERS)assert.equal(JOURNEY_GOALS.filter(g=>g.chapter===c.id).length,6);`;
 const after=`test('original thirty goals retain five six-goal chapters; fifteen foundations add five three-goal chapters',()=>{
 const added=new Set(PROGRESSION_GOALS.map(g=>g.id)),chapters=new Set(PROGRESSION_CHAPTERS.map(c=>c.id));
 assert.equal(JOURNEY_GOALS.filter(g=>!added.has(g.id)).length,30);
 assert.equal(JOURNEY_GOALS.length,45);assert.equal(new Set(JOURNEY_GOALS.map(g=>g.id)).size,45);
 assert.equal(JOURNEY_CHAPTERS.filter(c=>!chapters.has(c.id)).length,5);
 assert.equal(JOURNEY_CHAPTERS.length,10);
 for(const c of JOURNEY_CHAPTERS)assert.equal(JOURNEY_GOALS.filter(g=>g.chapter===c.id).length,chapters.has(c.id)?3:6);`;
 source=replace(source,before,after);
 source=replace(source,"Array(31).fill('first-trail')","Array(JOURNEY_GOALS.length+1).fill('first-trail')");
 fs.writeFileSync(path,source);
}
for(const [file,subject,count] of [['breedingPairs.test.mjs','migrated',1],['difficultyLadder.test.mjs','r',2],['primeAscentMigration.test.mjs','loaded',1],['retirementEncoding.test.mjs','modern',1]]){
 const path='web/tests/'+file;let source=fs.readFileSync(path,'utf8');
 if(source.includes('EXPECTED_CURRENT_FORMAT'))continue;
 source="import {SAVE_FORMAT_VERSION as EXPECTED_CURRENT_FORMAT} from '../src/saveVersion.js';\n"+source;
 source=replace(source,`assert.equal(${subject}.version,30)`,`assert.equal(${subject}.version,EXPECTED_CURRENT_FORMAT)`,count);
 if(file==='primeAscentMigration.test.mjs')source=replace(source,'format 29 migrates to 30 with empty Ascent','format 29 migrates to current format with empty Ascent');
 fs.writeFileSync(path,source);
}
console.log('Updated additive catalogue/current-format expectations; all source preservation, cloud downgrade and replay assertions retained.');
