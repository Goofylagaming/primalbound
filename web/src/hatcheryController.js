/** No success message until the latest save updater has accepted the action. */
export async function requestHatcheryAction({showMessage,loadApi=()=>import('./hatcheryReviews.js'),...options}){
 try{const api=await loadApi(),result=api.hatcheryAction(options);showMessage(result.ok?options.action.type==='hatch'?result.child.name+' hatched! New dinosaur added to Sanctuary.':'Hatchling renamed successfully.':result.reason);return result;}
 catch{const result={ok:false,reason:'Unable to finish this Hatchery action. Check your current egg or name and try again.'};showMessage(result.reason);return result;}
}
