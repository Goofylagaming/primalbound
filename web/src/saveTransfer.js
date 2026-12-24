import {forgetStory} from "./storyMarker.js";
import {species,encounters,restore} from "./game.js";
import {isFlootSave,convertFlootSave} from "./flootMigration.js";
import {assertSupportedSaveVersion} from "./saveVersion.js";
const flootImports=new WeakSet();

export function createDeviceBackup(save,exportedAt=new Date().toISOString()){
 if(!save||typeof save!=="object"||Array.isArray(save))throw new TypeError("A current device save is required.");
 if(typeof exportedAt!=="string"||!Number.isFinite(Date.parse(exportedAt)))throw new TypeError("A valid export timestamp is required.");
 return {filename:"primalbound-device-save.json",contents:JSON.stringify({...save,exportedAt},null,2)};
}

/**
 * Confirm that an uploaded JSON is a recognizable Primalbound save before
 * replacing anything. Old game builds can have fewer dinosaurs than now.
 */
export function inspectSaveImport(source,rawText=JSON.stringify(source),now=Date.now()){
 if(!source||typeof source!=="object"||Array.isArray(source))throw new Error("The selected JSON is not a Primalbound save.");
 assertSupportedSaveVersion(source);
 if(!Array.isArray(source.dinos)||source.dinos.length===0)throw new Error("Save is missing its dinosaur collection.");
 const stage=Number(source.stage);
 if(!Number.isFinite(stage)||stage<1)throw new Error("Save is missing a valid campaign stage. No progress was replaced.");
 const availableIds=new Set(species.map(s=>s.id));
 const recognizable=source.dinos.filter(d=>d&&(availableIds.has(d.id)||d.id==="ovir"));
 if(!recognizable.length)throw new Error("This save has no recognized Primalbound dinosaur IDs. No progress was replaced.");
 const migration=isFlootSave(source)?convertFlootSave(source,rawText,now):null;
 const imported=restore(migration?.source||source,now);
 if(migration)flootImports.add(imported);
 if(migration&&migration.source.dinos.some(d=>!imported.dinos.some(x=>x.id===d.id)))throw Error("Unmapped Floot creature; original save kept");
 if(!Number.isFinite(imported.stage)||imported.stage<1)throw new Error("The imported save couldn't be restored.");
 const maximum=encounters.length+1;
 const warning=migration?.warning||(stage>maximum?"Campaign progress exceeds this game's level cap and will be capped at "+maximum+".":null);
 return {
  restored:imported,
  warning,
  summary:{
   stage:imported.stage,
   cleared:Math.min(encounters.length,imported.stage-1),
   bones:imported.bones,
   prime:imported.essence,
   dinosaurs:imported.dinos.filter(d=>d.owned).length
  }
 };
}
export async function commitGuestImport(storage,saveKey,restored,options={}){
 const {commitGuestImportTransaction}=await import("./saveReplacement.js");
 const committed=await commitGuestImportTransaction(storage,saveKey,restored,{...options,flootImport:flootImports.has(restored)});
 forgetStory(storage);
 return committed;
}
