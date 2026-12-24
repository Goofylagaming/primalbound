/** Import a downloaded save after the player confirms. Loaded only when a file is chosen. */
import {encounters,money} from "./game.js";
export async function importSaveFile(event,{save,cloud,setSave,setCombat,chooseStage,setTab,setImportNotice,showMessage}){
  const file=event.target.files?.[0];
  if(!file)return;
  try{
    if(file.size>1000000)throw new Error("Save exceeds the 1 MB import limit.");
    const rawText=await file.text();
    const source=JSON.parse(rawText);
    const {inspectSaveImport}=await import("./saveTransfer.js");
    const {restored,summary,warning}=inspectSaveImport(source,rawText);
    if(restored.flootMigration&&cloud.connected)throw Error("Sign out before importing a Floot save. Then sign in and review which campaign to keep; an existing cloud campaign will not be replaced automatically.");
    const action=cloud.connected?"Importing replaces this account's current progress. ":"";
    const message=(warning?warning+"\n\n":"")+action+"Import "+file.name+"?\n\nStage: "+summary.stage+" (currently "+save.stage+")\nDinosaurs: "+summary.dinosaurs+"\nBones: "+money(summary.bones)+"\n\nA local backup of your current save will be kept.";
    if(!window.confirm(message)){
      setImportNotice({ok:false,text:"Import cancelled. Your current save was not replaced."});return;
    }
    await cloud.commitDeviceSaveImport(restored);
    setSave(restored);
    setCombat(null);
    chooseStage(Math.max(1,Math.min(encounters.length,restored.stage)));
    setTab("world");
    setImportNotice({ok:true,text:"Save restored to stage "+summary.stage+" · "+summary.dinosaurs+" dinosaurs · "+money(summary.bones)+" Bones."+(warning?" "+warning:"")+" A local backup of your previous save is retained."});
    showMessage("Imported stage "+summary.stage+" successfully!");
  }catch(e){
    setImportNotice({ok:false,text:"Import failed: "+(e.message||"Unrecognized save")+". Your previous progress was kept."});
    setTab("legacy");
  }finally{
    event.target.value="";
  }
}
