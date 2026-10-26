import {inspectSaveImport,commitGuestImport} from "./saveTransfer.js";
import {money} from "./game.js";
export async function importSaveFile(file,{connected,currentStage,storage,saveKey}){
      if(file.size>1000000)throw new Error("Save exceeds the 1 MB import limit.");
      const rawText=await file.text(),source=JSON.parse(rawText);
      const {restored,summary,warning}=inspectSaveImport(source,rawText);
      const action=connected?"Your account is connected to cloud saving, so importing will replace its current progress. ":"";
      const message=action+"Import "+file.name+"?\n\nStage: "+summary.stage+" (currently "+currentStage+")\nDinosaurs: "+summary.dinosaurs+"\nBones: "+money(summary.bones)+"\n\nA local backup of your current save will be kept.";
      if(!window.confirm(message+(warning?"\n\nReview before importing: "+warning:""))){
        return null;
      }
      await commitGuestImport(storage,saveKey,restored);
 return {restored,summary,warning};
}
