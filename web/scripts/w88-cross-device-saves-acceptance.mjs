// Exact-source W88 acceptance. Two browser contexts act as two devices.
// Disposable accounts only, against the mounted server and a disposable PostgreSQL schema.
// This script does not read production databases, production accounts, or Primalbound World saves.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import https from 'node:https';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave} from '../src/game.js';
import {encodeSave} from '../src/saveEncoding.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {cloudSyncDecision,WORLD_SAVE_NOTE} from '../src/saveConflictSummary.js';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
import {openSqlitePool} from '../../server/sqlite-pg-compat.mjs';
import {persistCloudSave} from '../../server/cloud-save-store.mjs';
import {resolveCloudConflict} from '../../server/cloud-save-conflict.mjs';

const require=createRequire(new URL('../../server/package.json',import.meta.url));
const pg=require('pg');
const SAVE_KEY='primalbound-independent-v2';
const out=new URL('../../evidence/',import.meta.url);
const FIELD='fieldtentdevice0001',KITCHEN='kitchentablet0001';

function campaign(stage,bones){
 const save=newSave(Date.now());
 save.stage=stage;save.bones=bones;save.version=SAVE_FORMAT_VERSION;
 assert.equal(validateCloudSave(save),null);
 return save;
}
function checkFixtures(){
 assert.equal(SAVE_FORMAT_VERSION,37);
 assert.equal(MAX_SAVE_BYTES,250_000);
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:1,sameSave:false}),'choose');
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:4,sameSave:false}),'choose');
 assert.match(WORLD_SAVE_NOTE,/Primalbound World/);
 const dir=fs.mkdtempSync(path.join(tmpdir(),'pb-w88-fixture-'));
 const pool=openSqlitePool(path.join(dir,'primalbound.sqlite'));
 return pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4)',['u1','Dino','dino','hash'])
  .then(async()=>{
   const cloud=campaign(41,800),local=campaign(13,100);
   assert.equal((await persistCloudSave(pool,'u1',0,cloud,{device:{id:FIELD,label:'Field tent'}})).revision,1);
   const stale=await persistCloudSave(pool,'u1',0,local);
   assert.equal(stale,null);
   const kept=await resolveCloudConflict(pool,'u1',{choice:'both',expectedRevision:1,data:local,deviceId:KITCHEN,deviceLabel:'Kitchen tablet'});
   assert.equal(kept.status,200);assert.equal(kept.archived,'both');
   const row=await pool.query('SELECT revision,save_data FROM pb_saves WHERE user_id=$1',['u1']);
   assert.equal(row.rows[0].revision,1);assert.equal(row.rows[0].save_data.stage,41);
   console.log('PASS W88 stale upload, keep both, format 37 and unchanged save cap');
  }).finally(async()=>{await pool.end();fs.rmSync(dir,{recursive:true,force:true});});
}

function isolatedDatabase(raw=process.env.CROSS_DEVICE_TEST_DATABASE_URL){
 if(!raw)throw Error('Set CROSS_DEVICE_TEST_DATABASE_URL to a disposable local PostgreSQL database.');
 const url=new URL(raw);
 assert.ok(['postgres:','postgresql:'].includes(url.protocol),'PostgreSQL test URL required');
 assert.ok(['postgres','127.0.0.1','localhost'].includes(url.hostname),'Refusing a non-test database host');
 assert.equal(url.pathname,'/primalbound_cross_device_test','Refusing a non-test database name');
 assert.equal(url.username,'pb_test','Use the dedicated CI test role');
 assert.equal(url.search,'','Test database URL must not override connection parameters');
 assert.equal(url.hash,'','Test database URL must not contain a fragment');
 return url;
}
async function unusedPort(){
 const socket=net.createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');
 const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));return port;
}
function requestJson(origin,pathname,{method='GET',cookie,body}={}){
 assert.match(origin,/^https:\/\/127\.0\.0\.1:\d+$/);
 const payload=body===undefined?null:JSON.stringify(body);
 return new Promise((resolve,reject)=>{
  const req=https.request(origin+pathname,{method,rejectUnauthorized:false,headers:{
   ...(cookie?{Cookie:cookie}:{}),
   ...(payload!==null?{'Content-Type':'application/json',Origin:origin,'Content-Length':Buffer.byteLength(payload)}:{}),
  }},res=>{
   let text='';res.on('data',chunk=>text+=chunk);
   res.on('end',()=>{let data;try{data=JSON.parse(text);}catch{data=text;}resolve({status:res.statusCode,data});});
  });
  req.setTimeout(15000,()=>req.destroy(Error('Isolated request timed out.')));
  req.on('error',reject);if(payload!==null)req.write(payload);req.end();
 });
}
async function startServer(){
 const database=isolatedDatabase(),schema='w88_'+randomUUID().replaceAll('-','');
 assert.match(schema,/^[a-z][a-z0-9_]{1,62}$/);
 const admin=new pg.Pool({connectionString:database.href,max:2});
 const directory=await mkdtemp(path.join(tmpdir(),'pb-w88-mounted-'));
 let pool=null,proxy=null,child=null,upstreamPort=null,log='',closed=false,origin=null;
 async function close(){
  if(closed)return;closed=true;
  if(proxy){proxy.closeAllConnections();await new Promise(resolve=>proxy.close(resolve));}
  if(child&&child.exitCode===null&&child.signalCode===null){
   const exited=once(child,'exit').catch(()=>{});child.kill('SIGTERM');
   const timer=setTimeout(()=>child.kill('SIGKILL'),5000);timer.unref();await exited;clearTimeout(timer);
  }
  if(pool)await pool.end();
  try{await admin.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE');}finally{await admin.end();await rm(directory,{recursive:true,force:true});}
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(new URL('w88-server.log',out),log);
 }
 try{
  await admin.query('CREATE SCHEMA '+schema);
  const scoped=new URL(database.href);scoped.searchParams.set('options','-c search_path='+schema);
  pool=new pg.Pool({connectionString:scoped.href,max:4});
  await pool.query(fs.readFileSync(new URL('../../server/schema.sql',import.meta.url),'utf8'));
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',path.join(directory,'key.pem'),'-out',path.join(directory,'cert.pem'),'-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-days','1'],{stdio:'ignore'});
  proxy=https.createServer({key:fs.readFileSync(path.join(directory,'key.pem')),cert:fs.readFileSync(path.join(directory,'cert.pem'))},(req,res)=>{
   if(!upstreamPort){res.writeHead(503);res.end('{"error":"starting"}');return;}
   const forward=http.request({hostname:'127.0.0.1',port:upstreamPort,path:req.url,method:req.method,headers:req.headers},incoming=>{res.writeHead(incoming.statusCode,incoming.headers);incoming.pipe(res);});
   forward.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end('{"error":"upstream"}');});
   req.pipe(forward);
  });
  proxy.listen(0,'127.0.0.1');await once(proxy,'listening');
  origin='https://127.0.0.1:'+proxy.address().port;
  const port=await unusedPort();
  child=spawn(process.execPath,['index.mjs'],{cwd:new URL('../../server/',import.meta.url),env:{
   PATH:process.env.PATH,LANG:'C.UTF-8',PORT:String(port),GAME_BASE_PATH:'/web',DATABASE_URL:scoped.href,
   PRIMALBOUND_DB_ENGINE:'postgres',DATABASE_SSL:'',STAGING_TEST_ONLY:'false',TEMP_DATABASE:'false',
   PRIMALBOUND_COMMUNITY_ENABLED:'false',PRIMALBOUND_EVENT_ADMIN_ENABLED:'false',PRIMALBOUND_SEASON_ZERO_START:'',PRIMALBOUND_SEASON_CONFIG:'',
  },stdio:['ignore','pipe','pipe']});
  child.stdout.on('data',value=>log+=value);child.stderr.on('data',value=>log+=value);
  let ready=false;
  for(let attempt=0;attempt<150;attempt++){
   if(child.exitCode!==null)break;
   try{if((await fetch('http://127.0.0.1:'+port+'/web/api/health')).ok){ready=true;break;}}catch{}
   await delay(100);
  }
  assert.ok(ready,'Mounted server did not start: '+log);
  upstreamPort=port;
  const capabilities=await requestJson(origin,'/web/api/capabilities');
  assert.equal(capabilities.status,200);assert.equal(capabilities.data.accounts,true);
  return {origin,base:origin+'/web/',pool,close};
 }catch(error){await close();throw error;}
}

async function openAccount(page){
 const dialog=page.getByRole('dialog',{name:'Primalbound player account',exact:true});
 if(!await dialog.isVisible())await page.locator('.account-launch').click();
 await dialog.waitFor();return dialog;
}
async function signUp(page,username,password){
 const dialog=await openAccount(page);
 await dialog.getByRole('button',{name:'CREATE ACCOUNT',exact:true}).click();
 await dialog.getByPlaceholder('ExplorerName',{exact:true}).fill(username);
 await dialog.getByLabel('PASSWORD',{exact:true}).fill(password);
 await dialog.getByRole('button',{name:'CREATE SECURE ACCOUNT',exact:true}).click();
 return dialog;
}
async function signIn(page,username,password){
 const dialog=await openAccount(page);
 await dialog.getByRole('button',{name:'SIGN IN',exact:true}).first().click();
 await dialog.getByPlaceholder('ExplorerName',{exact:true}).fill(username);
 await dialog.getByLabel('PASSWORD',{exact:true}).fill(password);
 await dialog.locator('button[type="submit"]').click();
 return dialog;
}
async function cookieHeader(context){
 const cookies=await context.cookies();
 const session=cookies.find(cookie=>cookie.name.includes('primalbound_session'));
 assert.ok(session,'Sign-in did not store a session cookie');
 return session.name+'='+session.value;
}
async function layout(page,name,viewport){
 const panel=page.getByRole('region',{name:'Choose a save',exact:true});
 await panel.waitFor();
 const box=await panel.boundingBox();
 assert.ok(box&&box.x>=-1&&box.x+box.width<=viewport.width+1,'Chooser exceeds the viewport');
 assert.equal(await panel.evaluate(element=>element.scrollWidth<=element.clientWidth+1),true,'Chooser overflows horizontally');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Document overflows horizontally');
 await page.screenshot({path:new URL('w88-'+name+'.png',out).pathname,fullPage:true});
}
function contextFor(browser,server,viewport,seed,deviceId,label){
 return browser.newContext({viewport,ignoreHTTPSErrors:true}).then(async context=>{
  await context.route('**/*',route=>new URL(route.request().url()).origin===server.origin?route.continue():route.abort());
  await context.addInitScript(({key,seed,deviceId,label})=>{
   localStorage.setItem(key,JSON.stringify(seed));
   localStorage.setItem('primalbound-device-id',deviceId);
   localStorage.setItem('primalbound-device-label',label);
  },{key:SAVE_KEY,seed,deviceId,label});
  return context;
 });
}

async function cloudRow(server,username){
 const found=await server.pool.query("SELECT s.revision,s.save_data->>'stage' AS stage,s.last_device_label AS label FROM pb_saves s JOIN pb_users u ON u.id=s.user_id WHERE u.username=$1",[username]);
 return found.rows[0]||null;
}
async function waitCloud(server,username,ready){
 let row=null;
 for(let attempt=0;attempt<50;attempt++){
  row=await cloudRow(server,username);
  if(row&&ready(row))return row;
  await delay(100);
 }
 assert.ok(row,'No cloud save was stored for '+username);
 assert.ok(ready(row),'Cloud save did not reach the expected state: '+JSON.stringify(row));
 return row;
}
async function runDesktop(browser,server){
 const username='W88'+randomUUID().replaceAll('-','').slice(0,8);
 const password='isolated-w88-pass';
 const viewport={width:1440,height:1000};
 const field=await contextFor(browser,server,viewport,campaign(41,800),FIELD,'Field tent');
 const page=await field.newPage();page.setDefaultTimeout(20000);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 let kitchen;
 try{
  await page.goto(server.base,{waitUntil:'domcontentloaded'});
  const dialog=await signUp(page,username,password);
  await dialog.getByLabel('Device name',{exact:true}).fill('Field tent');
  await dialog.getByRole('region',{name:'Link this device',exact:true}).waitFor();
  await dialog.getByText(WORLD_SAVE_NOTE,{exact:true}).first().waitFor();
  const uploaded=page.waitForResponse(response=>response.url().includes('/api/cloud-save')&&response.request().method()==='PUT');
  await dialog.getByRole('button',{name:"Link this device's save",exact:true}).click();
  const upload=await uploaded;assert.equal(upload.status(),200,await upload.text());
  await dialog.waitFor({state:'hidden'});
  const linked=await waitCloud(server,username,row=>row.revision===1&&row.stage==='41'&&row.label==='Field tent');
  assert.equal(linked.revision,1);
  kitchen=await contextFor(browser,server,viewport,campaign(13,100),KITCHEN,'Kitchen tablet');
  const other=await kitchen.newPage();other.setDefaultTimeout(20000);
  other.on('pageerror',error=>errors.push(error.message));
  await other.goto(server.base,{waitUntil:'domcontentloaded'});
  const chooser=await signIn(other,username,password);
  const choice=chooser.getByRole('region',{name:'Choose a save',exact:true});
  await choice.waitFor();
  await choice.getByText('Stage 40',{exact:true}).waitFor();
  await choice.getByText('Stage 12',{exact:true}).waitFor();
  await choice.getByText('Field tent',{exact:true}).waitFor();
  await choice.getByText('Kitchen tablet',{exact:true}).waitFor();
  await choice.getByText(/AEST/).first().waitFor();
  await choice.getByText(WORLD_SAVE_NOTE,{exact:true}).waitFor();
  await layout(other,'desktop-chooser',viewport);
  await choice.getByRole('button',{name:'Keep both',exact:true}).click();
  await chooser.getByText('Both saves are kept. The cloud save is unchanged, and this device\'s save is in recovery history.',{exact:true}).waitFor();
  const held=await server.pool.query("SELECT s.revision,s.save_data->>'stage' AS stage FROM pb_saves s JOIN pb_users u ON u.id=s.user_id WHERE u.username=$1",[username]);
  assert.equal(held.rows[0].revision,1);assert.equal(held.rows[0].stage,'41');
  const history=await server.pool.query("SELECT h.archive_kind FROM pb_save_history h JOIN pb_users u ON u.id=h.user_id WHERE u.username=$1",[username]);
  assert.deepEqual(history.rows.map(row=>row.archive_kind).sort(),['checkpoint','device']);
  const cookie=await cookieHeader(field);
  const stale=await requestJson(server.origin,'/web/api/cloud-save',{method:'PUT',cookie,body:{revision:1,data:encodeSave(campaign(42,900))}});
  assert.equal(stale.status,200,JSON.stringify(stale.data));assert.equal(stale.data.revision,2);
  await choice.getByRole('button',{name:'Keep this device',exact:true}).click();
  await chooser.getByRole('alert').getByText('Nothing was overwritten.',{exact:false}).waitFor();
  const unchanged=await server.pool.query("SELECT save_data->>'stage' AS stage,revision FROM pb_saves s JOIN pb_users u ON u.id=s.user_id WHERE u.username=$1",[username]);
  assert.equal(unchanged.rows[0].stage,'42');assert.equal(unchanged.rows[0].revision,2);
  const replacedResponse=other.waitForResponse(response=>response.url().includes('/api/cloud-save/resolve')&&response.request().method()==='POST');
  await choice.getByRole('button',{name:'Keep this device',exact:true}).click();
  const resolved=await replacedResponse;assert.equal(resolved.status(),200,await resolved.text());
  await chooser.waitFor({state:'hidden'});
  const replaced=await waitCloud(server,username,row=>row.revision===3&&row.stage==='13');
  assert.equal(replaced.revision,3);
  await page.reload({waitUntil:'domcontentloaded'});
  const again=await openAccount(page);
  await again.getByRole('region',{name:'Choose a save',exact:true}).waitFor();
  const keptCloud=page.waitForResponse(response=>response.url().includes('/api/cloud-save/resolve')&&response.request().method()==='POST');
  await again.getByRole('button',{name:'Keep cloud',exact:true}).click();
  const kept=await keptCloud;assert.equal(kept.status(),200,await kept.text());
  await again.waitFor({state:'hidden'});
  await page.waitForFunction(()=>Object.keys(localStorage).some(key=>{
   if(!key.startsWith('primalbound-cloud-local-')||key.endsWith('-saved-at'))return false;
   try{return JSON.parse(localStorage.getItem(key)).stage===13;}catch{return false;}
  }));
  const stillCloud=await waitCloud(server,username,row=>row.revision===3&&row.stage==='13');
  assert.equal(stillCloud.stage,'13');
  const devices=await openAccount(other);
  await devices.getByRole('region',{name:'Synced devices',exact:true}).getByText('Kitchen tablet',{exact:false}).waitFor();
  await devices.getByText('Field tent',{exact:false}).waitFor();
  assert.equal(await devices.getByText(FIELD,{exact:false}).count()+await devices.getByText(KITCHEN,{exact:false}).count(),0);
  assert.deepEqual(errors,[]);
  return {username,password};
 }finally{await kitchen?.close();await field.close();}
}
async function chooserLayout(browser,server,engine,viewport,account){
 const context=await contextFor(browser,server,viewport,campaign(20,50),'layouttablet00001','Layout tablet');
 const page=await context.newPage();page.setDefaultTimeout(20000);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(server.base,{waitUntil:'domcontentloaded'});
  await signIn(page,account.username,account.password);
  await layout(page,engine+'-'+viewport.width,viewport);
  assert.deepEqual(errors,[]);
 }finally{await context.close();}
}

async function main(){
 fs.mkdirSync(out,{recursive:true});
 assert.ok(fs.existsSync(new URL('../dist/index.html',import.meta.url)),'Build web/dist before the browser acceptance.');
 assert.ok(process.env.PLAYWRIGHT_MODULE,'PLAYWRIGHT_MODULE must point to the pinned Playwright package');
 const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
 const local=process.env.LOCAL_CHROMIUM;
 const server=await startServer();
 const results=[];
 try{
  const engine=chromium;
  const browser=await engine.launch(local?{executablePath:local,args:['--no-sandbox']}:{});
  try{
   const account=await runDesktop(browser,server);
   results.push({test:'two-devices',ok:true});
   for(const [name,viewport,kind] of [['mobile',{width:390,height:844},local?'chromium':'webkit'],['narrow-mobile',{width:320,height:720},local?'chromium':'webkit']]){
    const phone=kind==='webkit'?webkit:chromium;
    const phoneBrowser=phone===engine?browser:await phone.launch();
    try{await chooserLayout(phoneBrowser,server,name,viewport,account);results.push({test:name,ok:true});}
    finally{if(phoneBrowser!==browser)await phoneBrowser.close();}
   }
  }finally{await browser.close();}
  console.log('PASS W88 two-device chooser, stale rejection, keep both, keep device and keep cloud');
 }finally{
  await server.close();
  fs.writeFileSync(new URL('w88-browser-results.json',out),JSON.stringify({results},null,2));
 }
}

if(process.argv.includes('--check-fixtures'))await checkFixtures();else await main();
