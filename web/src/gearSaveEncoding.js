const slots=['fang','hide','relic'],sets=['twinfang','ironhide','venomheart','lifebloom'],ancients=['moss','ash','tidal','storm','rift'];
const standard=['flint-fangs','bone-claws','serrated-blade','ember-jaw','tidal-ripper','prime-fang','bark-plating','stone-shell','iron-scales','lava-harness','glacier-mail','primordial-carapace','old-amber','fern-talisman','guardian-emblem','sunken-heart','winter-sigil','prime-crown'];
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
export const GEAR_SAVE_IDS=Object.freeze(standard.concat(range(9,i=>slots.map(slot=>'tier-'+(i+2)+'-'+slot)).flat(),sets.flatMap(set=>range(9,i=>slots.map(slot=>'set-'+set+'-'+(i+2)+'-'+slot)).flat()),ancients.map(name=>'ancient-'+name+'-relic')));
const bad=new Set(['__proto__','constructor','prototype']),packKeys=new Set(['n','u','x','q','b','bx','l','t','tw','k']),maxItems=20000,maxTime=Number.MAX_SAFE_INTEGER,timeWidth=maxTime.toString(36).length;
const byId=new Map(GEAR_SAVE_IDS.map((id,index)=>[id,index]));
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const invalid=()=>{throw Object.assign(new Error('This save uses invalid or unsupported compact data. Its original copy was kept.'),{code:'INVALID_SAVE_ENCODING'});};
if(byId.size!==GEAR_SAVE_IDS.length)throw Error('Gear save dictionary is invalid.');
function encodeBytes(bytes){let raw='';for(let i=0;i<bytes.length;i+=0x8000)raw+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(raw).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
function decodeBytes(text){if(typeof text!=='string'||text.length%4===1)return null;try{const bin=atob(text.replaceAll('-','+').replaceAll('_','/')+'==='.slice((text.length+3)%4));const out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out;}catch{return null;}}
function uuidBytes(uid){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(uid))return null;const hex=uid.replaceAll('-',''),bytes=new Uint8Array(16);for(let i=0;i<16;i++)bytes[i]=Number.parseInt(hex.slice(i*2,i*2+2),16);return bytes;}
function bytesToUuid(bytes,offset){let hex='';for(let i=0;i<16;i++)hex+=bytes[offset+i].toString(16).padStart(2,'0');return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);}
function packable(item){if(!plain(item))return false;const keys=Object.keys(item);return keys.includes('uid')&&keys.includes('baseId')&&keys.includes('level')&&keys.includes('obtainedAt')&&keys.every(key=>['uid','baseId','level','obtainedAt','locked'].includes(key))&&typeof item.uid==='string'&&item.uid.length>0&&item.uid.length<=100&&typeof item.baseId==='string'&&item.baseId.length>0&&item.baseId.length<=80&&Number.isInteger(item.level)&&item.level>=1&&item.level<=10&&Number.isSafeInteger(item.obtainedAt)&&item.obtainedAt>=0&&(!Object.hasOwn(item,'locked')||typeof item.locked==='boolean');}
function shared(values,encode){return values.every(value=>value===values[0])?values[0]:encode(values);}
function rewrite(value,map){return map&&typeof value==='string'&&map.has(value)?map.get(value):value;}
export function packGear(save){
 const inventory=save?.inventory;if(!plain(inventory)||!Array.isArray(inventory.items)||inventory.items.length<1||inventory.items.length>maxItems||!inventory.items.every(packable))return null;
 const items=inventory.items,bases=[],unknown=[],unknownAt=new Map();
 for(const item of items){let index=byId.get(item.baseId);if(index===undefined){if(!unknownAt.has(item.baseId)){if(GEAR_SAVE_IDS.length+unknown.length>=1296)return null;unknownAt.set(item.baseId,GEAR_SAVE_IDS.length+unknown.length);unknown.push(item.baseId);}index=unknownAt.get(item.baseId);}bases.push(index);}
 const parts=[],raw=[],bits=[];for(const item of items){const bytes=uuidBytes(item.uid);if(bytes){parts.push(bytes);bits.push('1');}else{raw.push(item.uid);bits.push('0');}}
 const blob=new Uint8Array(parts.length*16);parts.forEach((bytes,index)=>blob.set(bytes,index*16));
 const uids=items.map(item=>item.uid),map=new Set(uids).size===uids.length?new Map(uids.map((uid,index)=>[uid,index])):null;
 let equipped=inventory.equipped;
 if(equipped!==undefined){if(!plain(equipped))return null;equipped={};for(const [dino,row] of Object.entries(inventory.equipped)){if(bad.has(dino))return null;if(!plain(row)){equipped[dino]=row;continue;}const next={};for(const [slot,uid] of Object.entries(row)){if(bad.has(slot))return null;next[slot]=rewrite(uid,map);}equipped[dino]=next;}}
 const pack={n:items.length};if(parts.length)pack.u=encodeBytes(blob);if(raw.length)pack.x=raw;if(parts.length&&raw.length)pack.q=bits.join('');
 pack.b=shared(bases,rows=>rows.map(index=>index.toString(36).padStart(2,'0')).join(''));if(unknown.length)pack.bx=unknown;
 pack.l=shared(items.map(item=>item.level),rows=>rows.map(level=>level===10?'a':String(level)).join(''));
 const times=items.map(item=>item.obtainedAt);if(times.every(time=>time===times[0]))pack.t=times[0];else{const width=Math.max(...times.map(time=>time.toString(36).length));pack.t=times.map(time=>time.toString(36).padStart(width,'0')).join('');pack.tw=width;}
 const locks=items.map(item=>Object.hasOwn(item,'locked')?item.locked:null);if(locks.every(lock=>lock===true))pack.k=1;else if(locks.every(lock=>lock===false))pack.k=0;else if(locks.some(lock=>lock!==null))pack.k=locks.map(lock=>lock===true?'1':lock===false?'2':'0').join('');
 let builds=save.equipmentBuilds;if(map&&plain(builds)&&Array.isArray(builds.builds)){builds=JSON.parse(JSON.stringify(builds));for(const build of builds.builds){if(!Array.isArray(build?.gear))continue;for(const row of build.gear){if(!plain(row))continue;for(const slot of slots)if(Object.hasOwn(row,slot))row[slot]=rewrite(row[slot],map);}}}
 const next={...inventory,items:['g1',pack]};if(Object.hasOwn(inventory,'equipped'))next.equipped=equipped;return {inventory:next,equipmentBuilds:builds};
}
function read36(token,width,max){if(token.length!==width||!/^[0-9a-z]+$/.test(token))invalid();const value=Number.parseInt(token,36);if(!Number.isSafeInteger(value)||value<0||value>max)invalid();return value;}
function restoreRef(value,count){if(typeof value!=='number')return value;if(!Number.isInteger(value)||value<0||value>=count)invalid();return value;}
export function unpackGear(save){
 const wrapped=save?.inventory?.items;if(!Array.isArray(wrapped)||wrapped.length!==2||wrapped[0]!=='g1'||!plain(wrapped[1])||Object.keys(wrapped[1]).some(key=>!packKeys.has(key)))invalid();
 const pack=wrapped[1],n=pack.n;if(!Number.isSafeInteger(n)||n<1||n>maxItems)invalid();
 const mixed=Object.hasOwn(pack,'q');if(mixed&&(typeof pack.q!=='string'||pack.q.length!==n||[...pack.q].some(bit=>bit!=='0'&&bit!=='1')))invalid();
 const uuidCount=mixed?[...pack.q].filter(bit=>bit==='1').length:Object.hasOwn(pack,'u')?n:0,rawCount=n-uuidCount;
 if((Object.hasOwn(pack,'u'))!==(uuidCount>0)||(Object.hasOwn(pack,'x'))!==(rawCount>0))invalid();
 if(rawCount&&(!Array.isArray(pack.x)||pack.x.length!==rawCount||pack.x.some(uid=>typeof uid!=='string'||uid.length<1||uid.length>100)))invalid();
 const bytes=uuidCount?decodeBytes(pack.u):new Uint8Array();if(!bytes||bytes.length!==uuidCount*16)invalid();
 const unknown=Object.hasOwn(pack,'bx')?pack.bx:null;if(unknown!==null&&(!Array.isArray(unknown)||!unknown.length||unknown.some(id=>typeof id!=='string'||id.length<1||id.length>80)||GEAR_SAVE_IDS.length+unknown.length>1296))invalid();
 const baseMax=GEAR_SAVE_IDS.length+(unknown?.length||0)-1,bases=[];
 if(typeof pack.b==='number'){if(!Number.isInteger(pack.b)||pack.b<0||pack.b>baseMax)invalid();for(let i=0;i<n;i++)bases.push(pack.b);}
 else if(typeof pack.b==='string'&&pack.b.length===n*2)for(let i=0;i<n;i++)bases.push(read36(pack.b.slice(i*2,i*2+2),2,baseMax));else invalid();
 const levels=[];if(typeof pack.l==='number'){if(!Number.isInteger(pack.l)||pack.l<1||pack.l>10)invalid();for(let i=0;i<n;i++)levels.push(pack.l);}else if(typeof pack.l==='string'&&pack.l.length===n){for(const char of pack.l){if(char==='a')levels.push(10);else if(char>='1'&&char<='9')levels.push(Number(char));else invalid();}}else invalid();
 const times=[];if(Object.hasOwn(pack,'tw')){if(!Number.isInteger(pack.tw)||pack.tw<1||pack.tw>timeWidth||typeof pack.t!=='string'||pack.t.length!==n*pack.tw)invalid();for(let i=0;i<n;i++)times.push(read36(pack.t.slice(i*pack.tw,(i+1)*pack.tw),pack.tw,maxTime));}else if(Number.isSafeInteger(pack.t)&&pack.t>=0)for(let i=0;i<n;i++)times.push(pack.t);else invalid();
 const locks=new Array(n).fill(null);if(Object.hasOwn(pack,'k')){if(pack.k===1||pack.k===0)for(let i=0;i<n;i++)locks[i]=pack.k===1;else if(typeof pack.k==='string'&&pack.k.length===n)for(let i=0;i<n;i++)locks[i]=pack.k[i]==='1'?true:pack.k[i]==='2'?false:pack.k[i]==='0'?null:invalid();else invalid();}
 const rows=[];let uuidAt=0,rawAt=0;for(let i=0;i<n;i++){const useUuid=mixed?pack.q[i]==='1':uuidCount>0;const uid=useUuid?bytesToUuid(bytes,(uuidAt++)*16):pack.x[rawAt++];const baseId=bases[i]<GEAR_SAVE_IDS.length?GEAR_SAVE_IDS[bases[i]]:unknown[bases[i]-GEAR_SAVE_IDS.length];rows.push({uid,baseId,level:levels[i],obtainedAt:times[i],...(locks[i]===null?{}:{locked:locks[i]})});}
 const uids=rows.map(row=>row.uid);let equipped=save.inventory.equipped;
 if(equipped!==undefined){if(!plain(equipped))invalid();const out={};for(const [dino,row] of Object.entries(equipped)){if(bad.has(dino))invalid();if(!plain(row)){out[dino]=row;continue;}const next={};for(const [slot,uid] of Object.entries(row)){if(bad.has(slot))invalid();const value=restoreRef(uid,n);next[slot]=typeof value==='number'?uids[value]:value;}out[dino]=next;}equipped=out;}
 let builds=save.equipmentBuilds;if(plain(builds)&&Array.isArray(builds.builds)){builds=JSON.parse(JSON.stringify(builds));for(const build of builds.builds){if(!Array.isArray(build?.gear))continue;for(const row of build.gear){if(!plain(row))continue;for(const slot of slots)if(Object.hasOwn(row,slot)){const value=restoreRef(row[slot],n);row[slot]=typeof value==='number'?uids[value]:value;}}}}
 const next={...save.inventory,items:rows};if(Object.hasOwn(save.inventory,'equipped'))next.equipped=equipped;save.inventory=next;save.equipmentBuilds=builds;
}
