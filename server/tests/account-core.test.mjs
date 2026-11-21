import test from "node:test";
import assert from "node:assert/strict";
import {
 validUsername,validPassword,normaliseUsername,hashPassword,checkPassword,
 newSessionToken,hashSession,setSessionCookie,clearSessionCookie,tokenFromCookie,
 safeOrigin,validateCloudSave,validateCloudSaveVersionTransition,checkSaveRevision,rateLimit,MAX_CAMPAIGN_STAGE,BASE_DINOSAUR_COUNT,MAX_DINOSAUR_COUNT,
 ALLOWED_SAVE_VERSION,CLOUD_HISTORY_INTERVAL_MS,shouldCreateCloudHistoryCheckpoint
} from "../account-core.mjs";
const validSave={version:8,stage:75,dinos:Array.from({length:49},(_,i)=>({id:"creature-"+i,owned:true,level:1})),active:["creature-0"],bones:250,inventory:{items:[],equipped:{}},hatchery:{eggs:[]}};
test("restrict account usernames and strong non-common passwords",()=>{
 assert.equal(validUsername("Raptor_200"),true);
 assert.equal(validUsername("2raptor"),false);
 assert.equal(validUsername("ab"),false);
 assert.equal(validUsername("x".repeat(25)),false);
 assert.equal(validUsername("a<script>"),false);
 assert.equal(normaliseUsername("GAMER_7"),"gamer_7");
 assert.equal(validPassword("12-characters-or-longer"),true);
 assert.equal(validPassword("short"),false);
 assert.equal(validPassword("password123456"),false);
});
test("password hashes use unique salts and correctly verify without storing plaintext",async()=>{
 const password="DifferentEverySite-2026!";
 const a=await hashPassword(password),b=await hashPassword(password);
 assert.ok(a.startsWith("scrypt$16384$8$1$"));
 assert.notEqual(a,b);
 assert.equal(a.includes(password),false);
 assert.equal(await checkPassword(password,a),true);
 assert.equal(await checkPassword("WrongPassword2026!",a),false);
 assert.equal(await checkPassword(password,"invalid"),false);
});
test("session token is unpredictable and only SHA-256 hash stored",()=>{
 const token=newSessionToken(),other=newSessionToken();
 assert.match(token,/^[A-Za-z0-9_-]{43}$/);
 assert.notEqual(token,other);
 assert.match(hashSession(token),/^[0-9a-f]{64}$/);
 assert.notEqual(hashSession(token),token);
});
test("cookie sessions are HttpOnly Secure SameSite=Lax and scoping uses __Host-",()=>{
 const token=newSessionToken(),header=setSessionCookie(token);
 assert.match(header,/^__Host-primalbound_session=/);
 assert.match(header,/; Path=\//);
 assert.match(header,/; HttpOnly/);
 assert.match(header,/; Secure/);
 assert.match(header,/; SameSite=Lax/);
 assert.doesNotMatch(header,/Domain=/);
 assert.equal(tokenFromCookie("other=1; "+header.split(";")[0]+"; another=2"),token);
 assert.equal(tokenFromCookie("other=1"),null);
 assert.match(clearSessionCookie(),/Max-Age=0/);
});
test("API writes require origin equal to HTTPS account service host",()=>{
 assert.equal(safeOrigin("https://primalbound-cloud-preview.onrender.com","primalbound-cloud-preview.onrender.com"),true);
 assert.equal(safeOrigin("https://malicious.example","primalbound-cloud-preview.onrender.com"),false);
 assert.equal(safeOrigin("http://primalbound-cloud-preview.onrender.com","primalbound-cloud-preview.onrender.com"),false);
 assert.equal(safeOrigin(undefined,"primalbound-cloud-preview.onrender.com"),false);
});
test("cloud saves are bounded, minimally structured and use optimistic integer revisions",()=>{
 assert.equal(validateCloudSave(validSave),null);
 assert.equal(MAX_CAMPAIGN_STAGE,10001);
 assert.equal(validateCloudSave({...validSave,stage:752}),null);
 assert.equal(validateCloudSave({...validSave,stage:10001}),null);
 assert.equal(validateCloudSave({...validSave,stage:10002}),"Invalid campaign stage.");
 assert.equal(validateCloudSave({...validSave,stage:73.5}),"Invalid campaign stage.");
 assert.ok(BASE_DINOSAUR_COUNT>49);
 assert.equal(MAX_DINOSAUR_COUNT,BASE_DINOSAUR_COUNT+20);
 assert.equal(validateCloudSave({...validSave,stage:10001,dinos:Array.from({length:BASE_DINOSAUR_COUNT+20},(_,i)=>({id:"creature-"+i,owned:true,level:1}))}),null);
 assert.ok(validateCloudSave({...validSave,dinos:Array.from({length:BASE_DINOSAUR_COUNT+21},(_,i)=>({id:"creature-"+i}))}));
 assert.equal(validateCloudSave({...validSave,version:7}),null);
 assert.equal(validateCloudSave({...validSave,version:9}),null);
 assert.equal(validateCloudSave({...validSave,version:ALLOWED_SAVE_VERSION}),null);
 assert.ok(validateCloudSave({...validSave,version:ALLOWED_SAVE_VERSION+1}));
 assert.ok(validateCloudSave({...validSave,active:[]}));
 assert.ok(validateCloudSave({...validSave,bones:-1}));
 assert.ok(validateCloudSave({...validSave,dinos:[]}));
 assert.ok(validateCloudSave({...validSave,hatchery:null}));
 assert.ok(validateCloudSave({...validSave,extra:"x".repeat(300000)}));
 const gear=n=>Array.from({length:n},(_,i)=>({uid:"bag-"+i,baseId:"flint-fangs",level:10,locked:true}));
 const storehouse={version:1,levels:{storehouse:3,workbench:0,nursery:0}};
 assert.equal(validateCloudSave({...validSave,stage:100,inventory:{items:gear(120),equipped:{}}}),null);
 assert.equal(validateCloudSave({...validSave,stage:100,inventory:{items:gear(121),equipped:{}}}),"Equipment bag is larger than campaign capacity.");
 assert.equal(validateCloudSave({...validSave,stage:101,inventory:{items:gear(220),equipped:{}}}),null);
 assert.equal(validateCloudSave({...validSave,stage:101,inventory:{items:gear(221),equipped:{}}}),"Equipment bag is larger than campaign capacity.");
 assert.equal(validateCloudSave({...validSave,stage:100,facilities:storehouse,inventory:{items:gear(180),equipped:{}}}),null);
 assert.equal(validateCloudSave({...validSave,stage:801,facilities:storehouse,inventory:{items:gear(947),equipped:{}}}),null);
 assert.equal(validateCloudSave({...validSave,stage:10001,facilities:storehouse,inventory:{items:gear(948),equipped:{}}}),"Equipment bag is larger than campaign capacity.");
 assert.equal(checkSaveRevision(0),true);
 assert.equal(checkSaveRevision(250),true);
 assert.equal(checkSaveRevision(-1),false);
 assert.equal(checkSaveRevision(1.5),false);
});
test("cloud save version transitions reject downgrades while allowing current or upgraded saves",()=>{
 assert.equal(validateCloudSaveVersionTransition(validSave,{...validSave,bones:300}),null);
 assert.equal(validateCloudSaveVersionTransition({...validSave,version:6},{...validSave,version:7}),null);
 assert.equal(validateCloudSaveVersionTransition({...validSave,version:7},{...validSave,version:8}),null);
 assert.equal(validateCloudSaveVersionTransition({...validSave,version:8},{...validSave,version:9}),null);
 assert.match(validateCloudSaveVersionTransition({...validSave,version:9},{...validSave,version:6}),/newer game version/);
 assert.match(validateCloudSaveVersionTransition({...validSave,version:9},{...validSave,version:8}),/newer game version/);
 assert.match(validateCloudSaveVersionTransition({...validSave,version:null},{...validSave,version:9}),/could not be verified/);
 assert.equal(validateCloudSaveVersionTransition(validSave,{...validSave,version:ALLOWED_SAVE_VERSION}),null);
 assert.match(validateCloudSaveVersionTransition(validSave,{...validSave,version:ALLOWED_SAVE_VERSION+1}),/newer format/);
});
test("server-side rate limits throttle excessive requests by key",()=>{
 const block=rateLimit(2,1000);
 assert.equal(block("ip",1000),false);
 assert.equal(block("ip",1001),false);
 assert.equal(block("ip",1002),true);
 assert.equal(block("other",1002),false);
 assert.equal(block("ip",2001),false);
});
test("cloud history creates spaced recovery points without treating a backwards clock as elapsed time",()=>{
 const now=Date.UTC(2026,9,26,12);
 assert.equal(CLOUD_HISTORY_INTERVAL_MS,6*60*60*1000);
 assert.equal(shouldCreateCloudHistoryCheckpoint(null,now),true);
 assert.equal(shouldCreateCloudHistoryCheckpoint(new Date(now-6*60*60*1000+1),now),false);
 assert.equal(shouldCreateCloudHistoryCheckpoint(new Date(now-6*60*60*1000),now),true);
 assert.equal(shouldCreateCloudHistoryCheckpoint("2026-10-26T06:00:00.000Z",now),true);
 assert.equal(shouldCreateCloudHistoryCheckpoint("not-a-timestamp",now),true);
 assert.equal(shouldCreateCloudHistoryCheckpoint(new Date(now+1),now),false);
});
