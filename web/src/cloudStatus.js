// A connected account is not proof that its latest save reached the server.
export function cloudStatus({connected,sync,error}){
 if(!connected)return {badge:"SELECT SAVE",heading:"CHOOSE YOUR PROGRESS",detail:"Signed in · Choose your progress"};
 if(sync==="saved")return {badge:"✓ CLOUD",heading:"PROGRESS SYNCED",detail:"Latest save confirmed by the cloud"};
 if(sync==="saving")return {badge:"SAVING…",heading:"SAVING PROGRESS",detail:"Waiting for cloud confirmation"};
 if(sync==="error")return {badge:"SAVE FAILED",heading:"CLOUD SAVE NOT CONFIRMED",detail:error||"Cloud saving was interrupted. Open your account for details."};
 return {badge:"SAVE PENDING",heading:"CLOUD SAVE PENDING",detail:"Waiting to save your progress"};
}

export function cloudRecoveryNotice(recoveryWindowDays){
 const days=Number(recoveryWindowDays);
 if(!Number.isSafeInteger(days)||days<1||days>30)return null;
 return `Automatic point-in-time recovery is available for the past ${days} days. Download a JSON backup regularly for longer-term protection.`;
}
