const key='primalbound-last-browser-visit';
export const visitStartedAt=Date.now();
function readPreviousVisit(){
 try{
  const stamp=Number(localStorage.getItem(key));
  return Number.isSafeInteger(stamp)&&stamp>0&&stamp<visitStartedAt?stamp:null;
 }catch{return null;}
}
export const previousVisitEndedAt=readPreviousVisit();
if(typeof window!=='undefined')window.addEventListener('pagehide',()=>{
 try{
  const now=Date.now();
  if(now>=visitStartedAt&&now>Number(localStorage.getItem(key)))localStorage.setItem(key,String(now));
 }catch{}
});
