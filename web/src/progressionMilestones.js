/** W66–W70 foundation goals use the existing permanent Journey ledger. */
export const PROGRESSION_CHAPTERS = [
  {id:'legacy',name:'A Lasting Legacy',icon:'Compass',description:'Account-wide accomplishments without a reset.'},
  {id:'species-mastery',name:'Know Your Pack',icon:'Shield',description:'Develop experience across different species.'},
  {id:'habitat-stewardship',name:'Sanctuary Stewardship',icon:'Hammer',description:'Build a decorated home for your reserves.'},
  {id:'lineage',name:'Generations',icon:'PawPrint',description:'Raise and record new generations.'},
  {id:'collection-journal',name:'The Living Archive',icon:'PawPrint',description:'Expand your distinct-species collection.'}
];
const goal=(id,chapter,name,metric,target,description,activity,bones,essence=0,shards=0)=>
  ({id,chapter,name,metric,target,description,activity,reward:{bones,essence,shards}});
export const PROGRESSION_GOALS = [
  goal('legacy-two-expeditions','legacy','Beyond Two Horizons','stages',2000,'Clear 2,000 Normal campaign stages.','world',4000,8,4),
  goal('legacy-thousand-wins','legacy','A Thousand Victories','wins',1000,'Record 1,000 campaign victories, including cleared-stage sweeps.','world',3000,6,3),
  goal('legacy-rift-ten','legacy','Rift Wayfinder','riftBest',10,'Record Ancient Rift best depth 10.','rift',1500,3,2),
  goal('mastery-first-tracker','species-mastery','Know a Companion','masteryField',1,'Reach 10 recorded mastery wins with one non-hybrid species.','world',250,1),
  goal('mastery-three-veterans','species-mastery','Veteran Variety','masteryVeterans',3,'Reach 50 recorded mastery wins with three distinct species.','world',1500,3,2),
  goal('mastery-first-legend','species-mastery','One Species, One Legend','masteryLegends',1,'Reach 250 recorded mastery wins with one species.','world',3000,6,3),
  goal('habitat-first-decoration','habitat-stewardship','Make a Home','decoratedHabitats',1,'Unlock one Sanctuary habitat decoration.','roster',350,1),
  goal('habitat-three-decorations','habitat-stewardship','A Welcoming Sanctuary','decoratedHabitats',3,'Unlock decorations in three different habitats.','roster',1000,2,1),
  goal('habitat-all-decorations','habitat-stewardship','Five Habitats, One Home','decoratedHabitats',5,'Unlock all five habitat decorations.','roster',2000,4,2),
  goal('lineage-five-hatches','lineage','A Growing Family','totalHatched',5,'Record five collected hatchlings in your Hatchery history.','hatchery',1500,3,1),
  goal('lineage-third-generation','lineage','The Third Generation','lineageGeneration',3,'Own a generation-three or later bred companion.','hatchery',2000,4,2),
  goal('lineage-twenty-hatches','lineage','Experienced Breeder','totalHatched',20,'Record 20 collected hatchlings in your Hatchery history.','hatchery',4000,8,4),
  goal('collection-fifty-species','collection-journal','Fifty Discoveries','species',50,'Own 50 different species; duplicates count once.','roster',2500,5,3),
  goal('collection-hundred-species','collection-journal','A Hundred Discoveries','species',100,'Own 100 different species; duplicates count once.','roster',6000,10,6),
  goal('collection-six-hybrids','collection-journal','Anomaly Archivist','hybrids',6,'Own all six playable hybrid species.','genetics',6000,12,6)
];
export const LEGACY_RECORD_RANKS = [
  {goals:0,title:'New Chronicle'},{goals:3,title:'Pathfinder'},
  {goals:6,title:'Sanctuary Keeper'},{goals:10,title:'Chronicler'},{goals:15,title:'Legacy Warden'}
];
export function legacyRecord(journey){
  const known=new Set(PROGRESSION_GOALS.map(g=>g.id));
  const earned=new Set([...(Array.isArray(journey?.earned)?journey.earned:[]),...(Array.isArray(journey?.claimed)?journey.claimed:[])].filter(id=>known.has(id)));
  const rank=[...LEGACY_RECORD_RANKS].reverse().find(r=>earned.size>=r.goals);
  return {earned:earned.size,total:known.size,rank,next:LEGACY_RECORD_RANKS.find(r=>r.goals>earned.size)||null};
}
