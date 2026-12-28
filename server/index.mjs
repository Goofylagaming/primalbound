import {resolveCommunityModerators} from './community-moderators.mjs';
import {initializeCommunity,CommunityStore} from './community-store.mjs';
import {CommunityService} from './community-service.mjs';
import {communityRoutes} from './community-routes.mjs';
import {explorationCalendar} from '../web/src/explorationCatalog.js';
import {configuredSeason,seasonLifecycle} from './season-lifecycle.mjs';
import {initializeEventAdministration,EventAdminStore} from './event-admin-store.mjs';
import {EventAdminService} from './event-admin-service.mjs';
import {eventAdminRoutes} from './event-admin-routes.mjs';
import {resolveEventAdministrators} from './event-admin-permissions.mjs';
import {persistCloudSave as storeCloudSave,restoreArchivedCloudSave} from "./cloud-save-store.mjs";
import {listCloudHistory,publicHistoryEntry,selectArchivedSave,cleanArchiveId} from "./cloud-history.mjs";
import {readOptionalDevice,resolveCloudConflict,noteMatchingDevice} from "./cloud-save-conflict.mjs";
import {publicDeviceList,validDeviceId} from "../web/src/saveConflictSummary.js";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {Pool} from "pg";
import {mountedGamePath,assertStagingDatabase} from "./route-base.mjs";
import {cacheControlFor,entityTag,isUnchanged} from "./static-cache.mjs";
import {openSqlitePool} from "./sqlite-pg-compat.mjs";
import {backupConfig,s3BackingStore,preserveLegacyDisk,snapshotPrimalbound} from "./offsite-backups.mjs";
import {createBackupMonitor} from "./backup-monitor.mjs";
import {cloudStorageCapabilities} from "./cloud-recovery.mjs";
import {
 validUsername,validPassword,normaliseUsername,newUserId,hashPassword,checkPassword,
 newSessionToken,hashSession,setSessionCookie,clearSessionCookie,tokenFromCookie,
 safeOrigin,validateCloudSave,validateCloudSaveVersionTransition,parseJsonPayload,checkSaveRevision,rateLimit,SESSION_SECONDS,ALLOWED_SAVE_VERSION
} from "./account-core.mjs";
import {initializeGrantAdministration,GrantAdminStore} from './grant-admin-store.mjs';
import {GrantAdminService} from './grant-admin-service.mjs';
import {grantAdminRoutes} from './grant-admin-routes.mjs';
import {grantCaps} from './grant-admin-rules.mjs';
import {playerCountRoutes} from './player-count-routes.mjs';

const __dirname=path.dirname(fileURLToPath(import.meta.url));
const publicDir=path.resolve(__dirname,"../web/dist");
// Validate and snapshot launch configuration before touching storage or listening.
const seasonConfiguration=configuredSeason({legacyStart:process.env.PRIMALBOUND_SEASON_ZERO_START,config:process.env.PRIMALBOUND_SEASON_CONFIG});
const port=Number(process.env.PORT||3000);
const gameBase=process.env.GAME_BASE_PATH||"";
const stagingOnly=process.env.STAGING_TEST_ONLY==="true";
mountedGamePath("/",gameBase);
if(stagingOnly)assertStagingDatabase(process.env.DATABASE_URL);
// Never fall back to storing passwords or game saves in ephemeral process memory.
const sqliteMode=process.env.PRIMALBOUND_DB_ENGINE==="sqlite";
const diskRoot=process.env.PRIMALBOUND_DATA_ROOT||"/app/data";
const sqliteDir=path.join(diskRoot,"primalbound-cloud");
const sqliteFilename=path.join(sqliteDir,"primalbound.sqlite");
const pool=sqliteMode?openSqlitePool(sqliteFilename):
  process.env.DATABASE_URL?new Pool({
   connectionString:process.env.DATABASE_URL,max:5,idleTimeoutMillis:15000,connectionTimeoutMillis:10000,
   ssl:process.env.DATABASE_SSL==="require"?{rejectUnauthorized:true}:undefined
  }):null;
if(pool&&!sqliteMode){
 await pool.query(fs.readFileSync(path.join(__dirname,"schema.sql"),"utf8"));
 // Older databases already have the pre-W88 tables, so schema.sql cannot add the new columns.
 // This upgrade is idempotent: a fresh database and a second boot both leave existing saves unchanged.
 await pool.query(fs.readFileSync(path.join(__dirname,"migrations","w88-cross-device-saves.sql"),"utf8"));
}
const BACKUP_INTERVAL_MS=15*60*1000;
const BACKUP_STALE_AFTER_MS=45*60*1000;
let backingStore=null;
let backupSettings=null;
let legacyDiskVerified=false;
async function verifyDiskBackup(){
 if(!sqliteMode)return;
 if(!backupSettings){
  backupSettings=backupConfig();
  if(!backupSettings)throw Error("Encrypted off-site object storage is not configured");
 }
 if(!backingStore)backingStore=await s3BackingStore(backupSettings);
 if(!legacyDiskVerified){
  await preserveLegacyDisk(diskRoot,sqliteDir,backingStore,backupSettings);
  legacyDiskVerified=true;
 }
 const receipt=await snapshotPrimalbound(pool,backingStore,backupSettings);
 console.log("Verified encrypted Primalbound cloud backup",receipt.verifiedAt);
}
const backupMonitor=sqliteMode?createBackupMonitor({
 verify:verifyDiskBackup,intervalMs:BACKUP_INTERVAL_MS,staleAfterMs:BACKUP_STALE_AFTER_MS,
 onFailure:error=>console.error("Off-site backup verification failed; account access will pause if the last verified backup becomes stale.",String(error?.message||"backup unavailable"))
}):null;
if(backupMonitor)await backupMonitor.start();
const backupsHealthy=()=>!sqliteMode||backupMonitor.healthy();
const loginLimit=rateLimit(18,10*60*1000);
const signupLimit=rateLimit(6,60*60*1000);
const contentTypes={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".ico":"image/x-icon",".json":"application/json; charset=utf-8",".woff2":"font/woff2",".xml":"application/xml; charset=utf-8",".webmanifest":"application/manifest+json; charset=utf-8"};
function secure(res){
 res.setHeader("X-Content-Type-Options","nosniff");
 res.setHeader("Referrer-Policy","strict-origin-when-cross-origin");
 res.setHeader("X-Frame-Options","DENY");
 res.setHeader("Permissions-Policy","camera=(), microphone=(), geolocation=()");
 res.setHeader("Content-Security-Policy","default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https: data:; connect-src 'self' https://cloudflareinsights.com; form-action 'self';");
}
function json(res,status,data,extra={}){
 res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...extra});
 res.end(JSON.stringify(data));
}
function fail(res,status,message){json(res,status,{error:message});}
async function readBody(req){
 const parts=[];let length=0;
 for await (const part of req){
  length+=part.length;
  if(length>270000)throw Object.assign(new Error("Request too large."),{status:413});
  parts.push(part);
 }
 return parseJsonPayload(Buffer.concat(parts).toString("utf8"));
}
function requireJson(req){
 return (req.headers["content-type"]||"").toLowerCase().split(";")[0]==="application/json";
}
function getIp(req){
 const header=req.headers["x-forwarded-for"];
 const first=typeof header==="string"?header.split(",")[0].trim():"";
 return first.length<=65&&/^[0-9a-f:.]+$/i.test(first)?first:req.socket.remoteAddress||"unknown";
}
function authCookie(res,token){res.setHeader("Set-Cookie",setSessionCookie(token));}
async function issueSession(userId,res){
 const token=newSessionToken();
 await pool.query("INSERT INTO pb_sessions(token_hash,user_id,expires_at) VALUES ($1,$2,now()+interval '14 days')",[hashSession(token),userId]);
 authCookie(res,token);
}
async function getAuthenticated(req){
 const token=tokenFromCookie(req.headers.cookie);
 if(!token)return null;
 const result=await pool.query(
  "SELECT u.id,u.username FROM pb_sessions s JOIN pb_users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now() LIMIT 1",
  [hashSession(token)]);
 return result.rows[0]||null;
}
const publicUser=u=>({id:u.id,username:u.username});

function persistCloudSave(...args){return storeCloudSave(pool,...args);}
function resolveSaveConflict(userId,body){return resolveCloudConflict(pool,userId,body);}
function noteSaveDevice(userId,body){return noteMatchingDevice(pool,userId,body);}
function deviceRequestId(req){
 const value=req.headers["x-primalbound-device"];
 return validDeviceId(value)?value:null;
}

const communityEnabled=process.env.PRIMALBOUND_COMMUNITY_ENABLED==='true'&&Boolean(pool);
const communityModerators=communityEnabled?await resolveCommunityModerators(pool,{
 ids:process.env.PRIMALBOUND_COMMUNITY_MODERATORS,
 usernames:process.env.PRIMALBOUND_COMMUNITY_MODERATOR_USERNAMES
}):[];
if(communityEnabled)await initializeCommunity(pool);
const communityHandler=communityRoutes({
 enabled:communityEnabled,healthy:()=>Boolean(pool)&&backupsHealthy(),authenticate:getAuthenticated,
 service:communityEnabled?new CommunityService(new CommunityStore(pool),{moderators:communityModerators}):null
});

const eventAdministrationEnabled=process.env.PRIMALBOUND_EVENT_ADMIN_ENABLED==='true';
if(eventAdministrationEnabled&&!pool)throw Error('Event controls require durable Primalbound account storage.');
const eventAdministrators=eventAdministrationEnabled?await resolveEventAdministrators(pool,{
 ids:process.env.PRIMALBOUND_EVENT_ADMINS||'',usernames:process.env.PRIMALBOUND_EVENT_ADMIN_USERNAMES||''
}):[];
let eventService=null;
if(pool){
 await initializeEventAdministration(pool);
 eventService=new EventAdminService(new EventAdminStore(pool),{administrators:eventAdministrators,legacySeason:seasonConfiguration});
 // Once activated, the durable schedule remains the authority even if operator
 // administration is later disabled. Never fall back to an old environment date.
 await eventService.initialize({enabled:eventAdministrationEnabled});
}
const eventHandler=eventAdminRoutes({service:eventService,authenticate:getAuthenticated,enabled:eventAdministrationEnabled,healthy:()=>Boolean(pool)&&backupsHealthy()});

const grantAdministrationEnabled=process.env.PRIMALBOUND_GRANT_ADMIN_ENABLED==='true';
if(grantAdministrationEnabled&&!pool)throw Error('Gift administration requires durable Primalbound account storage.');
let grantService=null;
if(pool){
 await initializeGrantAdministration(pool);
 grantService=new GrantAdminService(new GrantAdminStore(pool),{
  pool,ids:process.env.PRIMALBOUND_GRANT_ADMINS||'',usernames:process.env.PRIMALBOUND_GRANT_ADMIN_USERNAMES||''
 });
 if(grantAdministrationEnabled)await grantService.seal();
}
const grantHandler=grantAdminRoutes({
 service:grantService,authenticate:getAuthenticated,enabled:grantAdministrationEnabled,
 healthy:()=>Boolean(pool)&&backupsHealthy(),writeLimit:grantCaps().writes
});
const playerCountHandler=playerCountRoutes({
 pool,authenticate:getAuthenticated,enabled:grantAdministrationEnabled&&Boolean(pool),
 administrators:()=>grantService?grantService.administrators():Promise.resolve([])
});

async function handleApi(req,res,pathname){
 if(await communityHandler(req,res,pathname))return;
 if(await eventHandler(req,res,pathname))return;
 if(await grantHandler(req,res,pathname))return;
 if(await playerCountHandler(req,res,pathname))return;
 if(['/api/exploration/calendar','/api/exploration/season'].includes(pathname)&&req.method==='GET'){
  try{
   const now=Date.now(),runtime=eventService?await eventService.runtime({storageHealthy:backupsHealthy}):{calendar:explorationCalendar(now,seasonConfiguration?.startsAt??null),lifecycle:seasonLifecycle(now,seasonConfiguration)};
   return json(res,200,pathname.endsWith('/calendar')?runtime.calendar:runtime.lifecycle);
  }catch(error){return fail(res,error.status||503,error.status?error.message:'The event calendar is unavailable. No replacement schedule was issued; earned progress is unchanged.');}
 }
 if(pathname==="/api/health"&&req.method==="GET"){
  if(!pool)return json(res,200,{ok:true,accountsConfigured:false});
  await pool.query("SELECT 1");
  const status={ok:true,accountsConfigured:backupsHealthy(),storage:sqliteMode?"sqlite":"postgres"};
  if(sqliteMode){status.backupsHealthy=backupMonitor.healthy();status.lastBackupVerifiedAt=backupMonitor.lastSuccessAt()?new Date(backupMonitor.lastSuccessAt()).toISOString():null;}
  return json(res,200,status);
 }
 if(pathname==="/api/capabilities"&&req.method==="GET"){
  if(!pool)return json(res,200,{accounts:false,cloudSaves:false,pendingDatabaseConnection:true,warning:"Database connection must be configured."});
  if(!backupsHealthy())return json(res,200,{accounts:false,cloudSaves:false,pendingDatabaseConnection:false,backupsHealthy:false,
   warning:"Cloud accounts are paused until recent encrypted off-site backups are verified."});
  const storage=cloudStorageCapabilities({
   sqliteMode,
   temporaryDatabase:process.env.TEMP_DATABASE!=="false",
   recoveryWindowDays:process.env.DATABASE_RECOVERY_WINDOW_DAYS,
  });
  return json(res,200,{accounts:true,cloudSaves:true,
   ...(sqliteMode?{backupsHealthy:true,lastBackupVerifiedAt:new Date(backupMonitor.lastSuccessAt()).toISOString()}:{}),
   ...storage});
 }
 if(!pool||!backupsHealthy())return fail(res,503,sqliteMode?"Cloud accounts are protected until a recent verified off-site backup is available.":"Cloud accounts are not configured yet. Database connection required.");
 if(req.method==="POST"||req.method==="PUT"){
  if(!requireJson(req))return fail(res,415,"JSON content type required.");
  if(!safeOrigin(req.headers.origin,req.headers.host))return fail(res,403,"Invalid request origin.");
 }
 if(pathname==="/api/auth/register"&&req.method==="POST"){
  if(signupLimit("register:"+getIp(req)))return fail(res,429,"Too many registration attempts. Try again later.");
  const body=await readBody(req);
  const username=body?.username?.trim(),password=body?.password;
  if(!validUsername(username))return fail(res,400,"Username must be 3–24 characters, starting with a letter; letters, numbers and underscores only.");
  if(!validPassword(password))return fail(res,400,"Password must be 12–128 characters and not be a common password.");
  const hash=await hashPassword(password);
  const result=await pool.query("INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username",
   [newUserId(),username,normaliseUsername(username),hash]);
  if(!result.rowCount)return fail(res,409,"This username is already registered.");
  await issueSession(result.rows[0].id,res);
  return json(res,201,{user:publicUser(result.rows[0]),newAccount:true});
 }
 if(pathname==="/api/auth/login"&&req.method==="POST"){
  if(loginLimit("login:"+getIp(req)))return fail(res,429,"Too many login attempts. Try again later.");
  const body=await readBody(req);
  const username=body?.username?.trim(),password=body?.password;
  if(!validUsername(username)||typeof password!=="string"||password.length>128)return fail(res,401,"Invalid username or password.");
  const found=await pool.query("SELECT id,username,password_hash,failed_attempts,locked_until FROM pb_users WHERE username_lower=$1",[normaliseUsername(username)]);
  const u=found.rows[0];
  if(!u){return fail(res,401,"Invalid username or password.");}
  if(u.locked_until&&new Date(u.locked_until).getTime()>Date.now())return fail(res,429,"Account temporarily locked due to failed attempts. Try again later.");
  const verified=await checkPassword(password,u.password_hash);
  if(!verified){
   await pool.query("UPDATE pb_users SET failed_attempts=failed_attempts+1,locked_until=CASE WHEN failed_attempts+1>=8 THEN now()+interval '15 minutes' ELSE locked_until END WHERE id=$1",[u.id]);
   return fail(res,401,"Invalid username or password.");
  }
  await pool.query("UPDATE pb_users SET failed_attempts=0,locked_until=NULL WHERE id=$1",[u.id]);
  await issueSession(u.id,res);
  return json(res,200,{user:publicUser(u)});
 }
 if(pathname==="/api/auth/me"&&req.method==="GET"){
  const user=await getAuthenticated(req);
  return json(res,200,{user:user?publicUser(user):null});
 }
 if(pathname==="/api/auth/logout"&&req.method==="POST"){
  const token=tokenFromCookie(req.headers.cookie);
  if(token)await pool.query("DELETE FROM pb_sessions WHERE token_hash=$1",[hashSession(token)]);
  res.setHeader("Set-Cookie",clearSessionCookie());
  return json(res,200,{ok:true});
 }
 if(pathname==="/api/cloud-save"&&(req.method==="GET"||req.method==="PUT")){
  const user=await getAuthenticated(req);
  if(!user)return fail(res,401,"Sign in before accessing cloud saves.");
  if(req.method==="GET"){
   const result=await pool.query("SELECT save_data,revision,updated_at,last_device_label FROM pb_saves WHERE user_id=$1",[user.id]);
   const devices=await pool.query("SELECT device_id,label,last_revision,last_synced_at,sync_state FROM pb_save_devices WHERE user_id=$1 ORDER BY last_synced_at DESC LIMIT 8",[user.id]);
   const current=deviceRequestId(req);
   const row=result.rows[0];
   return json(res,200,row?{data:row.save_data,revision:row.revision,updatedAt:row.updated_at,deviceLabel:row.last_device_label||null,devices:publicDeviceList(devices.rows,current)}:{data:null,revision:0,updatedAt:null,deviceLabel:null,devices:publicDeviceList(devices.rows,current)});
  }
  const body=await readBody(req);
  if(!checkSaveRevision(body?.revision))return fail(res,400,"Invalid cloud save revision.");
  const device=readOptionalDevice(body);
  if(!device.ok)return fail(res,400,device.error);
  const problem=validateCloudSave(body.data);
  if(problem)return fail(res,400,problem);
  const committed=await persistCloudSave(user.id,body.revision,body.data,{device:device.device});
  if(committed?.blocked)return json(res,409,{error:committed.message,blocked:true,conflict:false});
  if(!committed)return json(res,409,{error:"This device and the cloud save have both changed. Choose which save to keep. Nothing was overwritten.",conflict:true});
  return json(res,200,{revision:committed.revision,updatedAt:committed.updated_at});
 }
 if(pathname==="/api/cloud-save/resolve"&&req.method==="POST"){
  const user=await getAuthenticated(req);
  if(!user)return fail(res,401,"Sign in before choosing a cloud save.");
  const body=await readBody(req);
  const resolved=await resolveSaveConflict(user.id,body);
  if(resolved.status!==200)return json(res,resolved.status,{error:resolved.error,conflict:Boolean(resolved.conflict),blocked:Boolean(resolved.blocked)});
  return json(res,200,{choice:resolved.choice,archived:resolved.archived,revision:resolved.revision,updatedAt:resolved.updatedAt,data:resolved.data});
 }
 if(pathname==="/api/cloud-save/devices"&&req.method==="POST"){
  const user=await getAuthenticated(req);
  if(!user)return fail(res,401,"Sign in before naming this device.");
  const body=await readBody(req);
  const noted=await noteSaveDevice(user.id,body);
  if(noted.status!==200)return json(res,noted.status,{error:noted.error,conflict:Boolean(noted.conflict)});
  return json(res,200,{revision:noted.revision,deviceLabel:noted.deviceLabel,devices:publicDeviceList(noted.devices,noted.devices.find(row=>row.device_id===body.deviceId)?.device_id||null)});
 }

 if(pathname==="/api/cloud-save/history"&&req.method==="GET"){
  const user=await getAuthenticated(req);
  if(!user)return fail(res,401,"Sign in before viewing cloud save history.");
  const rows=await listCloudHistory(pool,user.id);
   return json(res,200,{history:rows.rows.map(publicHistoryEntry)});
 }
 const historyBackup=pathname.match(/^\/api\/cloud-save\/history\/(\d+)$/);
 if(historyBackup&&req.method==="GET"){
  const user=await getAuthenticated(req);
  if(!user)return fail(res,401,"Sign in before downloading a cloud backup.");
  const backupRevision=Number(historyBackup[1]);
  if(!checkSaveRevision(backupRevision)||backupRevision===0)return fail(res,400,"Invalid cloud backup revision.");
  const historyUrl=new URL(req.url||"/","https://cloud.local");
  const archiveKind=historyUrl.searchParams.get("kind")==="device"?"device":"checkpoint";
  const archiveId=cleanArchiveId(historyUrl.searchParams.get("id"));
  if(archiveId===null)return fail(res,400,"That recovery copy is invalid.");
  const found=await selectArchivedSave(pool,user.id,backupRevision,archiveKind,archiveId);
  if(found.ambiguous)return json(res,409,{error:"Choose the recovery copy again. Nothing was changed.",conflict:false,blocked:false});
  if(!found.rowCount)return fail(res,404,"That cloud backup was not found.");
  const saved=found.rows[0].save_data;
  if(!saved||typeof saved!=="object"||Array.isArray(saved))return fail(res,409,"That backup cannot be downloaded as a Primalbound save.");
  return json(res,200,{data:saved,revision:backupRevision});
 }
 if(pathname==="/api/cloud-save/restore"&&req.method==="POST"){
  const user=await getAuthenticated(req);
  if(!user)return fail(res,401,"Sign in before restoring a cloud backup.");
  const body=await readBody(req);
  if(!checkSaveRevision(body?.revision)||!checkSaveRevision(body?.restoreRevision)||body.restoreRevision===0)return fail(res,400,"Invalid cloud recovery revision.");
  if(!Number.isSafeInteger(body?.clientSaveVersion)||body.clientSaveVersion<0||body.clientSaveVersion>ALLOWED_SAVE_VERSION)return fail(res,400,"Update Primalbound before restoring cloud history.");
  const archiveKind=body.archiveKind==="device"?"device":"checkpoint";
  const archiveId=cleanArchiveId(body.archiveId);
  if(archiveId===null)return fail(res,400,"That recovery copy is invalid.");
  const found=await selectArchivedSave(pool,user.id,body.restoreRevision,archiveKind,archiveId);
  if(found.ambiguous)return json(res,409,{error:"Choose the recovery copy again. Nothing was changed.",conflict:false,blocked:false});
  if(!found.rowCount)return fail(res,404,"That cloud backup was not found.");
  const saved=found.rows[0].save_data;
  const problem=validateCloudSave(saved,body.clientSaveVersion);
  if(problem)return fail(res,409,problem);
  const restored=await restoreArchivedCloudSave(pool,user.id,body.revision,saved,archiveKind);
  if(restored?.blocked)return json(res,409,{error:restored.message,blocked:true,conflict:false});
  if(!restored)return json(res,409,{error:"Cloud progress changed on another device. Reload before recovering.",conflict:true,blocked:false});
  return json(res,200,{data:saved,revision:restored.revision,updatedAt:restored.updated_at});
 }
 return fail(res,404,"API route not found.");
}
function serveStatic(req,res,pathname){
 if(req.method!=="GET"&&req.method!=="HEAD")return fail(res,405,"Method not allowed.");
 let filename=decodeURIComponent(pathname);
 if(filename==="/")filename="/index.html";
 const resolved=path.resolve(publicDir,"."+filename);
 if(!resolved.startsWith(publicDir+path.sep))return fail(res,403,"Forbidden.");
 let file=resolved;
 // A folder with its own index.html (for example /about/) is a real page, not the game.
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory()&&fs.existsSync(path.join(file,"index.html")))file=path.join(file,"index.html");
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){
  if(pathname.includes("."))return fail(res,404,"File not found.");
  file=path.join(publicDir,"index.html");
 }
 const type=contentTypes[path.extname(file).toLowerCase()]||"application/octet-stream";
 const headers={"Cache-Control":cacheControlFor(path.relative(publicDir,file).split(path.sep).join("/"))};
 // The page itself can be altered on staging, so only the other files carry a tag.
 if(path.basename(file)!=="index.html")headers.ETag=entityTag(file);
 if(headers.ETag&&isUnchanged(req.headers["if-none-match"],headers.ETag)){res.writeHead(304,headers);return res.end();}
 res.writeHead(200,{"Content-Type":type,...headers});
 if(req.method==="HEAD")return res.end();
 if(stagingOnly&&path.basename(file)==="index.html")return res.end(fs.readFileSync(file,"utf8").replace("<body>","<body><aside>STAGING — TEST ACCOUNTS ONLY. Separate temporary database; do not import real saves.</aside>"));
 fs.createReadStream(file).on("error",()=>res.destroy()).pipe(res);
}
const server=http.createServer(async(req,res)=>{
 secure(res);
 try{
  const url=new URL(req.url||"/","https://"+(req.headers.host||"localhost"));
  if(stagingOnly)res.setHeader("X-Robots-Tag","noindex, nofollow");
  const route=mountedGamePath(url.pathname,gameBase,stagingOnly);
  if(route.redirect){res.writeHead(302,{Location:route.redirect,"Cache-Control":"no-store"});return res.end();}
  if(route.missing)return fail(res,404,"Not found");
  if(route.path.startsWith("/api/"))return await handleApi(req,res,route.path);
  return serveStatic(req,res,route.path);
 }catch(error){
  if(!res.headersSent){
   const status=error.status||500;
   if(status===500)console.error("Request failed:",error?.message);
   return fail(res,status,status===500?"Unexpected server error.":error.message);
  }
  res.end();
 }
});
server.listen(port,"0.0.0.0",()=>console.log("Primalbound cloud preview listening on "+port));
process.on("SIGTERM",async()=>{
 await backupMonitor?.stop();
 server.close(async()=>{
  backingStore?.close?.();
  if(pool)await pool.end();
 });
 server.closeIdleConnections?.();
});
