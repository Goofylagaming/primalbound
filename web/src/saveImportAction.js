/** Import a downloaded save after the player confirms. Loaded only when a file is chosen. */
import {encounters,money} from "./game.js";
export async function importSaveFile(event,{save,cloud,setSave,setCombat,chooseStage,setTab,setImportNotice,showMessage}){
  const file=event.target.files?.[0];
  if(!file)return;
  try{
    if(file.size>1000000)throw new Error("That file is too big. Saves can be up to 1 MB.");
    const rawText=await file.text();
    const source=JSON.parse(rawText);
    const {inspectSaveImport}=await import("./saveTransfer.js");
    const {restored,summary,warning}=inspectSaveImport(source,rawText);
    if(restored.flootMigration&&cloud.connected)throw Error("Sign out before you import a save from the old Floot website. Then sign in and choose which save to keep.");
    const action=cloud.connected?"This replaces the save on your account. ":"";
    const message=(warning?warning+"\n\n":"")+action+"Import "+file.name+"?\n\nStage: "+summary.stage+" (currently "+save.stage+")\nDinosaurs: "+summary.dinosaurs+"\nBones: "+money(summary.bones)+"\n\nA copy of your current save is kept on this device.";
    if(!window.confirm(message)){
      setImportNotice({ok:false,text:"Import cancelled. Nothing was changed."});return;
    }
    await cloud.commitDeviceSaveImport(restored);
    setSave(restored);
    setCombat(null);
    chooseStage(Math.max(1,Math.min(encounters.length,restored.stage)));
    setTab("world");
    setImportNotice({ok:true,text:"Your save is loaded: stage "+summary.stage+" · "+summary.dinosaurs+" dinosaurs · "+money(summary.bones)+" Bones."+(warning?" "+warning:"")+" Your earlier save is kept as a copy."});
    showMessage("Imported stage "+summary.stage+" successfully!");
  }catch(e){
    setImportNotice({ok:false,text:"Import failed: "+(e.message||"That does not look like a Primalbound save")+". Nothing was changed."});
    setTab("legacy");
  }finally{
    event.target.value="";
  }
}
