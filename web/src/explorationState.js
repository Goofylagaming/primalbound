/** Small strict format-33 ledger. Missing old data earns nothing. */
export const freshExploration=()=>({version:1,seen:-1,last:Array(20).fill(-1),total:0,steps:[0,0,0],relics:0,season:null});
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const keys=(x,list)=>object(x)&&Object.keys(x).length===list.length&&list.every(k=>Object.hasOwn(x,k));
export function readExploration(raw){
 if(raw===undefined)return freshExploration();
 const bad=()=>{throw Error('Invalid exploration record. No progress changed.');};
 if(!keys(raw,['version','seen','last','total','steps','relics','season'])||raw.version!==1||!integer(raw.seen,-1,1000000)||!integer(raw.total,0,1000000)||!integer(raw.relics,0,7))bad();
 if(!Array.isArray(raw.last)||raw.last.length!==20||raw.last.some(n=>!integer(n,-1,raw.seen))||!Array.isArray(raw.steps)||raw.steps.length!==3||raw.steps.some(n=>!integer(n,0,3)))bad();
 if(raw.steps.some((n,i)=>(raw.relics&(1<<i))&&n!==3)||raw.steps.reduce((a,b)=>a+b,0)>raw.total||raw.last.filter(n=>n>=0).length>raw.total)bad();
 const s=raw.season;
 if(s!==null&&(!keys(s,['start','enrolled','points','claims'])||!integer(s.start,1767225600000,4102444800000)||!integer(s.enrolled,s.start,s.start+2419200000-1)||!integer(s.points,0,18)||!integer(s.claims,0,7)||s.points>raw.total||[3,9,18].some((n,i)=>(s.claims&(1<<i))&&s.points<n)))bad();
 return {...raw,last:[...raw.last],steps:[...raw.steps],season:s&&{...s}};
}
