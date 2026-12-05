import {gearDefinition} from '../web/src/equipmentCatalog.js';
import {validUsername,normaliseUsername} from './account-core.mjs';

export const grantProblem=(status,message,extra={})=>{throw Object.assign(Error(message),{status,...extra});};

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CURRENCIES=['bones','essence','shards','herbs','stones','insight','tonics'];
const FORBIDDEN=['stamina','dinos','dinosaurs','dinosaur','season','titles','seasonTitles','claws','guard','discovery','exploration'];
const DEFAULTS=Object.freeze({
 bones:100000,essence:500,shards:500,herbs:5000,stones:5000,insight:200,tonics:50,gear:20,level:10,daily:200,writes:30
});
const ENV={
 bones:'PRIMALBOUND_GRANT_CAP_BONES',
 essence:'PRIMALBOUND_GRANT_CAP_ESSENCE',
 shards:'PRIMALBOUND_GRANT_CAP_SHARDS',
 herbs:'PRIMALBOUND_GRANT_CAP_HERBS',
 stones:'PRIMALBOUND_GRANT_CAP_STONES',
 insight:'PRIMALBOUND_GRANT_CAP_INSIGHT',
 tonics:'PRIMALBOUND_GRANT_CAP_TONICS',
 gear:'PRIMALBOUND_GRANT_CAP_GEAR',
 level:'PRIMALBOUND_GRANT_CAP_GEAR_LEVEL',
 daily:'PRIMALBOUND_GRANT_DAILY_OPERATOR_CAP',
 writes:'PRIMALBOUND_GRANT_WRITE_LIMIT'
};

function capValue(name,fallback,max,env){
 const raw=env[ENV[name]];
 if(raw===undefined||raw==='')return fallback;
 if(!/^[1-9][0-9]{0,8}$/.test(String(raw).trim()))return fallback;
 const value=Number(raw);
 if(!Number.isSafeInteger(value)||value<1||value>max)return fallback;
 return value;
}

/** Per-grant caps. Gear level never rises above 10. Invalid env values keep the default. */
export function grantCaps(env=process.env){
 const level=Math.min(10,capValue('level',DEFAULTS.level,10,env));
 return {
  bones:capValue('bones',DEFAULTS.bones,1000000000,env),
  essence:capValue('essence',DEFAULTS.essence,1000000000,env),
  shards:capValue('shards',DEFAULTS.shards,1000000000,env),
  herbs:capValue('herbs',DEFAULTS.herbs,1000000000,env),
  stones:capValue('stones',DEFAULTS.stones,1000000000,env),
  insight:capValue('insight',DEFAULTS.insight,1000000000,env),
  tonics:capValue('tonics',DEFAULTS.tonics,1000000000,env),
  gear:capValue('gear',DEFAULTS.gear,100000,env),
  level,
  daily:capValue('daily',DEFAULTS.daily,1000000,env),
  writes:capValue('writes',DEFAULTS.writes,1000,env)
 };
}

const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const canonical=(value)=>{
 if(Array.isArray(value))return value.map(canonical);
 if(!plain(value))return value;
 return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])]));
};
export const canonicalGrant=value=>canonical(value);
export const grantJson=value=>JSON.stringify(canonical(value));

export function checkedReason(value){
 if(typeof value!=='string')grantProblem(400,'Give a reason of 5–240 characters for the audit history.');
 const reason=value.trim();
 if(reason.length<5||reason.length>240||/[\u0000-\u001f\u007f]/.test(reason))grantProblem(400,'Give a reason of 5–240 characters without control characters.');
 return reason;
}
export function checkedUuid(value,label='request'){
 if(typeof value!=='string'||!UUID.test(value))grantProblem(400,'Choose a valid '+label+' id.');
 return value.toLowerCase();
}

function rejectForbidden(object,label){
 if(!plain(object))return;
 for(const key of Object.keys(object)){
  if(FORBIDDEN.includes(key))grantProblem(400,label+' cannot include '+key+'.');
 }
}

export function checkedGrant(body,caps=grantCaps()){
 if(!plain(body))grantProblem(400,'Describe the gift before previewing it.');
 rejectForbidden(body,'A gift');
 const reason=checkedReason(body.reason);
 if(body.currencies!==undefined&&!plain(body.currencies))grantProblem(400,'Currency amounts must be numbers.');
 rejectForbidden(body.currencies,'A gift');
 const currencies={};
 for(const key of Object.keys(body.currencies||{})){
  if(!CURRENCIES.includes(key))grantProblem(400,'Unknown currency '+key+'.');
  const amount=body.currencies[key];
  if(amount===0)continue;
  if(!Number.isSafeInteger(amount)||amount<0)grantProblem(400,'Use a whole number for '+key+'.');
  if(amount>caps[key])grantProblem(400,key+' is above the per-gift cap of '+caps[key]+'.');
  currencies[key]=amount;
 }
 if(body.gear!==undefined&&!Array.isArray(body.gear))grantProblem(400,'Choose gear from the catalogue.');
 const merged=new Map();
 for(const entry of body.gear||[]){
  if(!plain(entry))grantProblem(400,'Choose gear from the catalogue.');
  const extra=Object.keys(entry).filter(key=>key!=='baseId'&&key!=='count');
  if(extra.length)grantProblem(400,'Gear can only include a catalogue id and a count.');
  if(typeof entry.baseId!=='string'||!gearDefinition(entry.baseId))grantProblem(400,'Unknown gear id.');
  const count=entry.count===undefined?1:entry.count;
  if(!Number.isSafeInteger(count)||count<1)grantProblem(400,'Gear count must be a whole number.');
  merged.set(entry.baseId,(merged.get(entry.baseId)||0)+count);
 }
 const gear=[...merged.entries()].map(([baseId,count])=>({baseId,count})).sort((a,b)=>a.baseId.localeCompare(b.baseId));
 const pieces=gear.reduce((sum,item)=>sum+item.count,0);
 if(pieces>caps.gear)grantProblem(400,'A gift can include at most '+caps.gear+' gear pieces.');
 const level=body.level===undefined?1:body.level;
 if(!Number.isSafeInteger(level)||level<1||level>caps.level)grantProblem(400,'Gear level must be from 1 to '+caps.level+'.');
 if(!Object.keys(currencies).length&&!pieces)grantProblem(400,'Add a currency or a piece of gear before previewing.');
 return {reason,currencies,gear,level};
}

export function checkedTarget(body){
 const target=body?.target;
 if(!plain(target))grantProblem(400,'Choose a player, all current accounts, or a compensation campaign.');
 if(target.type==='player'||(!target.type&&(target.username||target.userId))){
  if(Object.keys(target).some(key=>!['type','userId','username'].includes(key)))grantProblem(400,'Choose one gift target.');
  const userId=target.userId===undefined?null:checkedUuid(target.userId,'account');
  const username=target.username===undefined?null:String(target.username).trim();
  if(username!==null&&!validUsername(username))grantProblem(400,'Enter the player username or account id.');
  if(!userId&&!username)grantProblem(400,'Enter the player username or account id.');
  return {type:'player',userId,username:username?normaliseUsername(username):null};
 }
 if(target.type==='all'){
  if(Object.keys(target).some(key=>key!=='type'))grantProblem(400,'An all-accounts gift has no cutoff.');
  return {type:'all'};
 }
 if(target.type==='campaign'){
  if(typeof target.cutoff!=='string'||!target.cutoff.trim())grantProblem(400,'A compensation campaign needs a cutoff.');
  const parsed=Date.parse(target.cutoff);
  if(!Number.isFinite(parsed))grantProblem(400,'Use a valid cutoff time for the compensation campaign.');
  return {type:'campaign',cutoff:new Date(parsed).toISOString()};
 }
 grantProblem(400,'Choose a player, all current accounts, or a compensation campaign.');
}

export function checkedGrantIds(value){
 if(!Array.isArray(value)||value.length<1||value.length>20)grantProblem(400,'Choose the gifts to claim.');
 const ids=value.map(id=>checkedUuid(id,'gift'));
 if(new Set(ids).size!==ids.length)grantProblem(400,'Choose each gift once.');
 return ids;
}

export const CURRENCY_LABELS=Object.freeze([
 ['bones','Bones'],['essence','Essence'],['shards','Shards'],['herbs','Herbs'],['stones','Stone'],['insight','Insight'],['tonics','Tonics']
]);
