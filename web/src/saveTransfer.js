import {species,encounters,restore} from "./game.js";
const importSources=new WeakMap();

function validateNumbers(value,depth=0){
 if(depth>80)throw new Error("Save nesting exceeds the supported limit.");
 if(typeof value==="number"&&(!Number.isFinite(value)||Math.abs(value)>Number.MAX_SAFE_INTEGER))throw new Error("Save contains an invalid or unsafe number. No progress was replaced.");
 if(value&&typeof value==="object")for(const child of Object.values(value))validateNumbers(child,depth+1);
}
function checkNumericFields(value,fields){
 for(const field of fields)if(value[field]!==undefined&&(typeof value[field]!=="number"||!Number.isFinite(value[field])||value[field]<0))throw new Error("Save contains an invalid "+field+" value. No progress was replaced.");
}

export function createDeviceBackup(save,exportedAt=new Date().toISOString()){
 if(!save||typeof save!=="object"||Array.isArray(save))throw new TypeError("A current device save is required.");
 validateNumbers(save);
 if(typeof exportedAt!=="string"||!Number.isFinite(Date.parse(exportedAt)))throw new TypeError("A valid export timestamp is required.");
 return {filename:"primalbound-device-save.json",contents:JSON.stringify({...save,exportedAt},null,2)};
}

/**
 * Confirm that an uploaded JSON is a recognizable Primalbound save before
 * replacing anything. Old game builds can have fewer dinosaurs than now.
 */
export function inspectSaveImport(source,rawText=null){
 if(!source||typeof source!=="object"||Array.isArray(source))throw new Error("The selected JSON is not a Primalbound save.");
 validateNumbers(source);
 if(source.version!==undefined&&(!Number.isInteger(source.version)||source.version<1||source.version>7))throw new Error("Unsupported save version. Keep the original file for recovery.");
 if(source.sound!==undefined&&typeof source.sound!=="boolean")throw new Error("Save contains an invalid sound preference.");
 checkNumericFields(source,["stage","bones","essence","wins","shards"]);
 const original=JSON.stringify(source);
 if(new TextEncoder().encode(rawText??original).length>1000000)throw new Error("Save exceeds the 1 MB import limit.");
 if(rawText!==null&&JSON.stringify(JSON.parse(rawText))!==original)throw new Error("Original save file does not match the import preview.");
 if(!Array.isArray(source.dinos)||source.dinos.length===0)throw new Error("Save is missing its dinosaur collection.");
 const ids=new Set();
 for(const d of source.dinos){
  if(!d||typeof d.id!=="string"||ids.has(d.id))throw new Error("Save contains invalid or duplicate dinosaur IDs.");
  ids.add(d.id);checkNumericFields(d,["level","atk","hp"]);
 }
 const stage=Number(source.stage);
 if(!Number.isFinite(stage)||stage<1)throw new Error("Save is missing a valid campaign stage. No progress was replaced.");
 const availableIds=new Set(species.map(s=>s.id));
 const recognizable=source.dinos.filter(d=>d&&availableIds.has(d.id));
 if(!recognizable.length)throw new Error("This save has no recognized Primalbound dinosaur IDs. No progress was replaced.");
 const imported=restore(source);
 const restoredIds=new Set(imported.dinos.map(d=>d.id));
 if(source.dinos.some(d=>!restoredIds.has(d.id)))throw new Error("Save contains unsupported dinosaur data. Keep the original file; no progress was replaced.");
 if(!Number.isFinite(imported.stage)||imported.stage<1)throw new Error("The imported save couldn't be restored.");
 const maximum=encounters.length+1;
 const warnings=[];
 if(stage>maximum)warnings.push("Campaign progress exceeds this game's level cap and will be capped at "+maximum+".");
 const capped=source.dinos.filter(d=>d.level>100);
 if(capped.length)warnings.push(capped.length+" dinosaur level(s) exceed this game's cap and will be capped at 100. The original imported file will be retained for recovery.");
 const warning=warnings.join(" ")||null;
 importSources.set(imported,{raw:rawText??original,identity:original});
 return {
  restored:imported,
  warning,
  summary:{
   stage:imported.stage,
   cleared:Math.min(encounters.length,imported.stage-1),
   bones:imported.bones,
   prime:imported.essence,
   dinosaurs:imported.dinos.filter(d=>d.owned).length,
   version:Number(source.version)||0
  }
 };
}
export async function commitGuestImport(storage,saveKey,restored){
 validateNumbers(restored);
 const serialized=JSON.stringify(restored),source=importSources.get(restored)??{raw:serialized,identity:serialized};
 const {commitArchivedImport}=await import("./importCommit.js");
 return commitArchivedImport(storage,saveKey,restored,source);
}
