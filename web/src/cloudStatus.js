// A connected account is not proof that its latest save reached the server.
export function cloudStatus({connected,sync,error}){
 if(!connected)return {badge:"SELECT SAVE",heading:"CHOOSE A SAVE",detail:"Signed in · Choose a save"};
 if(sync==="saved")return {badge:"✓ CLOUD",heading:"SAVED TO THE CLOUD",detail:"Your latest save is in the cloud"};
 if(sync==="saving")return {badge:"SAVING…",heading:"SAVING…",detail:"Saving to the cloud"};
 if(sync==="error")return {badge:"SAVE FAILED",heading:"NOT SAVED TO THE CLOUD",detail:error||"Cloud saving was interrupted. Open Account to see why."};
 return {badge:"SAVE PENDING",heading:"NOT SAVED YET",detail:"Waiting to save"};
}

export function cloudRecoveryNotice(recoveryWindowDays){
 const days=Number(recoveryWindowDays);
 if(!Number.isSafeInteger(days)||days<1||days>30)return null;
 return `We can bring back cloud saves from the past ${days} days. Download a backup often for longer-term protection.`;
}
