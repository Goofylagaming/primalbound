/** Keep the last verified backup available while the next snapshot is checked. */
export function createBackupMonitor({
 verify,
 intervalMs,
 staleAfterMs=intervalMs*3,
 now=Date.now,
 schedule=setInterval,
 unschedule=clearInterval,
 onFailure=()=>{},
}){
 if(typeof verify!=="function")throw new TypeError("Backup verification function required");
 if(!Number.isFinite(intervalMs)||intervalMs<1)throw new RangeError("Invalid backup interval");
 if(!Number.isFinite(staleAfterMs)||staleAfterMs<intervalMs)throw new RangeError("Invalid backup freshness window");
 let lastSuccessAt=null,active=null,timer=null,stopped=false,started=false;
 const healthy=()=>{
  if(lastSuccessAt===null)return false;
  const age=now()-lastSuccessAt;
  return age>=0&&age<=staleAfterMs;
 };
 function runNow(){
  if(stopped)return Promise.resolve(false);
  if(active)return active;
  active=Promise.resolve().then(verify).then(()=>{
   lastSuccessAt=now();
   return true;
  },error=>{
   try{onFailure(error);}catch{}
   return false;
  }).finally(()=>{active=null;});
  return active;
 }
 async function start(){
  if(started)return healthy();
  started=true;
  await runNow();
  if(!stopped){
   timer=schedule(()=>{void runNow();},intervalMs);
   timer?.unref?.();
  }
  return healthy();
 }
 async function stop(){
  stopped=true;
  if(timer!==null){unschedule(timer);timer=null;}
  if(active)await active;
 }
 return {start,runNow,stop,healthy,lastSuccessAt:()=>lastSuccessAt,running:()=>active!==null};
}
