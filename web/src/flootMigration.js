// One-way legacy conversion. Original JSON remains attached for recovery.
const integer=(n,label)=>{if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid legacy '+label);return n;};
const jobs={forage:{job:'forage',node:'fern-trail',seconds:24,amount:3,resource:'herbs',xp:5,ms:60000},quarry:{job:'stone',node:'stone-ridge',seconds:32,amount:2,resource:'stone',xp:6,ms:120000},track:{job:'fossils',node:'bonefield',seconds:45,amount:30,resource:'bones',xp:7,ms:60000}};
export function isFlootSave(s){return s&&s.version===undefined&&(typeof s.sound==='boolean'||s.idle?.active!==undefined||s.dinos?.some(d=>d.id==='ovir'));}
export function convertFlootSave(source,rawText,now=Date.now()){
 integer(now,'conversion time');
 if(!isFlootSave(source))throw Error('Not a supported Floot save');
 if(new TextEncoder().encode(rawText).length>100000)throw Error('Legacy save is too large for a recoverable cloud import');
 if(JSON.stringify(JSON.parse(rawText))!==JSON.stringify(source))throw Error('Original save does not match preview');
 const copy=structuredClone(source),aliases={ovir:'monolopho'},ids=new Set();
 for(const k of ['stage','bones','essence','wins'])integer(copy[k],k);
 if(copy.stage<1||copy.stage>251)throw Error('Unexpected legacy campaign stage');
 if(!Array.isArray(copy.dinos)||!copy.dinos.length)throw Error('Missing legacy dinosaurs');
 copy.dinos=copy.dinos.map(d=>{const id=aliases[d.id]||d.id;if(typeof id!=='string'||ids.has(id))throw Error('Duplicate or invalid legacy dinosaur');ids.add(id);for(const k of ['level','atk','hp'])integer(d[k],k);if(d.level<1||d.level>100)throw Error('Legacy dinosaur level requires manual recovery; original save was kept');if(typeof d.owned!=='boolean'||typeof d.prime!=='boolean')throw Error('Invalid legacy ownership');return {...d,id,...(d.prime?{legacyPrime:true}:{})};});
 if(!Array.isArray(copy.active)||copy.active.length<1||copy.active.length>3)throw Error('Invalid legacy party');
 copy.active=copy.active.map(id=>aliases[id]||id);
 if(new Set(copy.active).size!==copy.active.length||copy.active.some(id=>!copy.dinos.some(d=>d.id===id&&d.owned)))throw Error('Legacy party contains an unowned dinosaur');
 if(!Array.isArray(copy.claimed)||copy.claimed.some(n=>!Number.isSafeInteger(n)||n<0))throw Error('Invalid legacy cache claims');
 const credit={bones:0,herbs:0,stone:0,essence:0};let campSkills;
 if(copy.idle){
  const i=copy.idle,def=jobs[i.active];if(!def)throw Error('Unknown legacy camp job');
  integer(i.lastTick,'last tick');if(!Number.isFinite(i.progressSeconds)||i.progressSeconds<0||i.progressSeconds>500)throw Error('Invalid legacy job progress');
  for(const k of ['herbs','stone','bones'])credit[k]=integer(i.unclaimed?.[k],'unclaimed '+k);
  for(const k of ['forage','quarry','track'])integer(i.xp?.[k],'XP');
  const seconds=Math.min(28800,Math.max(0,(now-i.lastTick)/1000))+i.progressSeconds,cycles=Math.floor(seconds/def.seconds);
  const level=Math.floor(Math.sqrt(i.xp[i.active]/100))+1;
  credit[def.resource]+=cycles*def.amount*(1+Math.floor((level-1)/4));
  const xp={...i.xp,[i.active]:i.xp[i.active]+cycles*def.xp};
  if(Object.values(xp).some(n=>n>122500))throw Error('Legacy camp XP exceeds the current cap; retain the original for recovery');
  campSkills={version:1,skills:{forage:{xp:xp.forage,actions:0,carry:0},stone:{xp:xp.quarry,actions:0,carry:0},fossils:{xp:xp.track,actions:0,carry:0},crafting:{xp:0,actions:0,carry:0}},nodes:{forage:'fern-trail',stone:'stone-ridge',fossils:'bonefield'},partial:{[def.node]:Math.floor((seconds%def.seconds)/def.seconds*def.ms)}};
  const claws=integer(i.craft?.claws,'claws'),guard=integer(i.craft?.guard,'guard');if(claws>10||guard>10)throw Error('Invalid legacy craft level');
  copy.idle={job:def.job,last:now,herbs:integer(i.resources?.herbs,'herbs')+credit.herbs,stones:integer(i.resources?.stone,'stone')+credit.stone,claws,guard};
  integer(copy.idle.herbs,'converted herbs');integer(copy.idle.stones,'converted stone');
 }
 if(copy.daily){
  const d=copy.daily;if(!Array.isArray(d.claimed)||d.claimed.some(id=>!['hunt','train','scavenge'].includes(id)))throw Error('Unknown legacy daily claim');
  for(const [id,k,goal,bones,essence] of [['hunt','wins',3,450,2],['train','trained',2,250,1],['scavenge','gathered',50,550,2]])if(integer(d[k],'daily '+k)>=goal&&!d.claimed.includes(id)){credit.bones+=bones;credit.essence+=essence;}
  // Settle earned legacy rewards once; the new game's different contracts start fresh.
  delete copy.daily;
 }
 copy.bones+=credit.bones;copy.essence+=credit.essence;
 integer(copy.bones,'converted Bones');integer(copy.essence,'converted Essence');
 if(campSkills)copy.campSkills=campSkills;
 copy.flootMigration={format:1,importedAt:now,original:rawText,credit};
 return {source:copy,warning:'Floot migration: collect saved camp yields and earned old daily rewards once; carry camp XP and partial work into the new jobs. Keep the original export. New daily contracts start fresh.'};
}
export async function archiveFlootImport(storage,key,save){
 const m=save.flootMigration;if(!m)return;
 const canonical=v=>v&&typeof v==='object'?(Array.isArray(v)?v.map(canonical):Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]))):v;
 const bytes=new TextEncoder().encode(JSON.stringify(canonical(JSON.parse(m.original))));
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const receipt=key+'-floot-import-'+hash,archive=key+'-floot-original-'+hash;
 if(storage.getItem(receipt))throw Error('This Floot export was already imported on this device. Restore your current campaign instead.');
 storage.setItem(archive,m.original);if(storage.getItem(archive)!==m.original)throw Error('Original Floot archive could not be verified');
 for(const oldKey of [key,key+'-backup-before-import']){
  const old=storage.getItem(oldKey);if(old===null)continue;
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(old))),b=>b.toString(16).padStart(2,'0')).join('');
  const recovery=key+'-floot-prior-'+digest;storage.setItem(recovery,old);if(storage.getItem(recovery)!==old)throw Error('Previous recovery copy could not be verified');
 }
 return {receipt,hash};
}
