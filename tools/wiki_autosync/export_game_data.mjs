// Export authoritative Primalbound Web data; no guessed stats.
import fs from 'node:fs';
import path from 'node:path';
import {EXPANDED_SPECIES} from '../../web/src/prehistoricRoster.js';
import {RECIPES} from '../../web/src/crafting.js';
import {EQUIPMENT} from '../../web/src/equipment.js';
const out=path.resolve('wiki_database/source_game_data.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const species=EXPANDED_SPECIES.map(x=>({
 id:x.id,name:x.name,group:x.group,diet:x.diet,role:x.role,skill:x.skill,
 ability:x.ability,hp:x.hp,attack:x.atk,unlock:x.unlock,rarity:x.rarity,origin:x.origin
}));
const recipes=RECIPES.map(x=>({
 id:x.id,name:x.name,level:x.level,stage:x.stage,seconds:x.seconds,xp:x.xp,
 output:x.output??null,gear:x.gear??null,description:x.description??null,cost:x.cost??{}
}));
const equipment=EQUIPMENT.map(x=>({
 id:x.id,name:x.name,slot:x.slot,rarity:x.rarity,attack:x.attack??0,
 hp:x.hp??0,unlock:x.unlock??null,description:x.description??null
}));
fs.writeFileSync(out,JSON.stringify({species,recipes,equipment,source_files:[
 'web/src/prehistoricRoster.js','web/src/crafting.js','web/src/equipment.js'
]},null,2));
console.log('Authoritative source export:',species.length,'species,',recipes.length,'recipes,',equipment.length,'equipment');
