import {explorationTransitionProblem} from './exploration-transition.mjs';
import {readExploration} from '../web/src/explorationState.js';
import {readSeasonChallenges} from '../web/src/seasonChallengeState.js';
import {readSeasonRewards} from '../web/src/seasonTitleState.js';
import {validateDiscovery} from '../web/src/discoveryReceipts.js';
import {validateBiomeAdaptation} from '../web/src/biomeAdaptation.js';
import {validateProgressionPerks} from '../web/src/progressionPerkState.js';
import {validateRecessiveSave} from '../web/src/recessiveState.js';
import {readDifficultyLadder} from '../web/src/difficultyLadderState.js';
import {readAncientRift} from '../web/src/ancientRiftState.js';
import {readAscentSession} from '../web/src/primeAscentSessionState.js';
import {validateBreedingPairs} from '../web/src/breedingPairState.js';
import {validateSpecialisations} from '../web/src/specialisationState.js';
import {species,speciesForDino} from '../web/src/game.js';
import {validateRetirementState} from '../web/src/retirementState.js';
import {savedBehaviour} from '../web/src/behaviourState.js';
import {normalizePackBonds} from '../web/src/packBondState.js';
import {randomBytes,randomUUID,scrypt as cryptoScrypt,timingSafeEqual,createHash} from "node:crypto";
import {EXPANDED_SPECIES} from "../web/src/prehistoricRoster.js";
import {HYBRID_SPECIES} from "../web/src/genetics.js";
import {SAVE_FORMAT_VERSION,getSaveFormatVersion} from "../web/src/saveVersion.js";
import {decodeSave} from "../web/src/saveEncoding.js";
import {inventoryCapacity} from "../web/src/facilityState.js";
import {promisify} from "node:util";
const scrypt=promisify(cryptoScrypt);
export const USERNAME_PATTERN=/^[A-Za-z][A-Za-z0-9_]{2,23}$/;
export const SESSION_SECONDS=14*24*60*60;
export const MAX_SAVE_BYTES=250_000;
export const ACCOUNT_COOKIE="__Host-primalbound_session";
export const ALLOWED_SAVE_VERSION=SAVE_FORMAT_VERSION;
export const MAX_CAMPAIGN_STAGE=10001; // All 10,000 levels completed.
export const BASE_DINOSAUR_COUNT=49+EXPANDED_SPECIES.length+HYBRID_SPECIES.length;
export const MAX_DINOSAUR_COUNT=BASE_DINOSAUR_COUNT+20; // Hatchlings
export const CLOUD_HISTORY_INTERVAL_MS=6*60*60*1000;
export function shouldCreateCloudHistoryCheckpoint(lastCheckpointAt,now=Date.now()){
 if(lastCheckpointAt==null)return true;
 const last=lastCheckpointAt instanceof Date?lastCheckpointAt.getTime():typeof lastCheckpointAt==="number"?lastCheckpointAt:Date.parse(lastCheckpointAt);
 if(!Number.isFinite(last)||!Number.isFinite(now))return true;
 return now-last>=CLOUD_HISTORY_INTERVAL_MS;
}
export function validUsername(value){return typeof value==="string"&&USERNAME_PATTERN.test(value);}
export function validPassword(value){
 if(typeof value!=="string"||value.length<12||value.length>128)return false;
 return !["password123456","123456789012","qwerty123456","letmein123456","primalbound123"].includes(value.toLowerCase());
}
export function normaliseUsername(name){return name.toLowerCase();}
export function newUserId(){return randomUUID();}
export async function hashPassword(password){
 if(!validPassword(password))throw new Error("Password must be 12–128 characters, and not common.");
 const salt=randomBytes(16).toString("hex");
 const key=await scrypt(password,Buffer.from(salt,"hex"),64,{N:16384,r:8,p:1,maxmem:32*1024*1024});
 return "scrypt$16384$8$1$"+salt+"$"+Buffer.from(key).toString("hex");
}
export async function checkPassword(password,stored){
 if(typeof password!=="string"||typeof stored!=="string")return false;
 const parts=stored.split("$");
 if(parts.length!==6||parts[0]!=="scrypt")return false;
 const [_,n,r,p,salt,expected]=parts;
 if(!/^([0-9a-f]{32})$/.test(salt)||!/^([0-9a-f]{128})$/.test(expected))return false;
 const key=await scrypt(password,Buffer.from(salt,"hex"),64,{N:Number(n),r:Number(r),p:Number(p),maxmem:32*1024*1024});
 return timingSafeEqual(Buffer.from(expected,"hex"),Buffer.from(key));
}
export function newSessionToken(){return randomBytes(32).toString("base64url");}
export function hashSession(token){return createHash("sha256").update(token).digest("hex");}
export function setSessionCookie(token){
 return ACCOUNT_COOKIE+"="+encodeURIComponent(token)+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+SESSION_SECONDS;
}
export function clearSessionCookie(){
 return ACCOUNT_COOKIE+"=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
}
export function tokenFromCookie(raw){
 if(typeof raw!=="string")return null;
 const prefix=ACCOUNT_COOKIE+"=";
 const entry=raw.split(";").map(x=>x.trim()).find(x=>x.startsWith(prefix));
 if(!entry)return null;
 const token=entry.slice(prefix.length);
 return /^[A-Za-z0-9_-]{43}$/.test(token)?token:null;
}
export function safeOrigin(origin,host){
 if(typeof origin!=="string"||typeof host!=="string")return false;
 return origin==="https://"+host.toLowerCase();
}
export function validateCloudSave(save,expectedVersion=ALLOWED_SAVE_VERSION){
 if(!save||typeof save!=="object"||Array.isArray(save))return "Save must be a JSON object.";
 const version=getSaveFormatVersion(save);
 if(version===null)return "Save has an invalid format version.";
 if(version>expectedVersion)return "This backup uses a newer save format. Update Primalbound before loading it.";
 if(!Number.isSafeInteger(save.stage)||save.stage<1||save.stage>MAX_CAMPAIGN_STAGE)return "Invalid campaign stage.";
 if(!Array.isArray(save.dinos)||save.dinos.length<49||save.dinos.length>MAX_DINOSAUR_COUNT)return "Invalid dinosaur roster.";
 if(!Array.isArray(save.active)||save.active.length<1||save.active.length>3)return "Invalid battle party.";
 if(!save.inventory||typeof save.inventory!=="object")return "Missing inventory.";
 const gearItems=save.inventory.items,packed=Array.isArray(gearItems)&&gearItems.length===2&&gearItems[0]==='g1'&&gearItems[1]&&typeof gearItems[1]==='object'?gearItems[1].n:Array.isArray(gearItems)?gearItems.length:0;
 if(Number.isSafeInteger(packed)&&packed>inventoryCapacity(save))return "Equipment bag is larger than campaign capacity.";
 if(!save.hatchery||typeof save.hatchery!=="object")return "Missing hatchery data.";
 if(typeof save.bones!=="number"||!Number.isFinite(save.bones)||save.bones<0)return "Invalid Bones balance.";
 const serialized=JSON.stringify(save);
 if(Buffer.byteLength(serialized,"utf8")>MAX_SAVE_BYTES)return "Cloud save exceeds 250 KB.";
 try{if(explorationTransitionProblem(undefined,save))throw Error("Invalid discovery clock");const plain=decodeSave(save);if(plain.operations?.exploration!==undefined&&version<33||plain.operations?.active?.discovery&&plain.operations.active.startedAt>Date.now())throw Error("Invalid discovery version or time");readExploration(plain.operations?.exploration);if(plain.operations?.seasonChallenges!==undefined&&version<34)throw Error("Invalid challenge version");readSeasonChallenges(plain.operations?.seasonChallenges,plain.operations?.exploration,version);if(plain.operations?.seasonRewards!==undefined&&version<35)throw Error("Invalid season title version");readSeasonRewards(plain.operations?.seasonRewards,plain.operations?.exploration);if((plain.operations?.exploration?.season?.claims||0)>0&&version>=35&&plain.operations?.seasonRewards===undefined)throw Error("Missing season titles");if(!validateDiscovery(plain).ok)throw Error("Invalid discovery");if(!validateBiomeAdaptation(plain.operations?.active,speciesForDino).ok)throw Error('Invalid biome terms');validateProgressionPerks(plain,species);validateRecessiveSave(plain);readDifficultyLadder(plain.difficultyLadder,plain.stage);readAncientRift(plain.ancientRift);if(!readAscentSession(plain.primeAscent).ok)throw Error('Invalid Ascent session');normalizePackBonds(plain.packBonds,plain.dinos);plain.dinos.forEach(savedBehaviour);validateBreedingPairs(plain);validateRetirementState(plain);validateSpecialisations(plain,speciesForDino);}catch{return "Save has invalid compact data. The current cloud save was not changed.";}
 return null;
}
export function validateCloudSaveVersionTransition(currentSave,nextSave){
 const currentVersion=getSaveFormatVersion(currentSave),nextVersion=getSaveFormatVersion(nextSave);
 if(currentVersion===null)return "The current cloud save format could not be verified. Download it before replacing it.";
 if(nextVersion===null)return "The replacement save has an invalid format version.";
 if(nextVersion>ALLOWED_SAVE_VERSION)return "This save uses a newer format than this cloud service supports.";
 if(nextVersion<currentVersion)return "This cloud save was created by a newer game version. Update Primalbound before replacing it; cloud progress was not changed.";
 return null;
}
export function parseJsonPayload(raw){
 if(Buffer.byteLength(raw,"utf8")>MAX_SAVE_BYTES+10_000)throw Object.assign(new Error("Request too large"),{status:413});
 try{return JSON.parse(raw);}catch{throw Object.assign(new Error("Invalid JSON"),{status:400});}
}
export function checkSaveRevision(revision){
 return Number.isInteger(revision)&&revision>=0&&revision<2147483647;
}
export function rateLimit(max=12,windowMs=10*60*1000){
 const counts=new Map();
 return (key,now=Date.now())=>{
  if(counts.size>5000){for(const [k,v] of counts)if(v.reset<=now)counts.delete(k);}
  const v=counts.get(key);
  if(!v||v.reset<=now){counts.set(key,{count:1,reset:now+windowMs});return false;}
  v.count++;
  return v.count>max;
 };
}
