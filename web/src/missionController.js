/** Loading is optional; only the latest save/context may authorize a write. */
export async function requestMissionAction({action,readSave,readContext,setSave,showMessage,loadApi=()=>import('./sanctuaryMissionActions.js')}){
 try{
  const api=await loadApi(),result=api.missionAction({action,readSave,readContext,setSave});
  showMessage(result.message||result.reason);return result.ok;
 }catch{showMessage('Unable to load Sanctuary Missions. Please try again.');return false;}
}
