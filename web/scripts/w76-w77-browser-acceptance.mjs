// Local HTTPS, disposable accounts, real SQL/session authentication and production community routes.
// No remote requests, production services, real accounts or player saves are used.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {fixture} from '../../server/tests/lib/community-fixture.mjs';
import {communityTestServer} from '../../server/tests/lib/community-test-server.mjs';
import {ACCOUNT_COOKIE} from '../../server/account-core.mjs';
import {newSave} from '../src/game.js';
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const out=new URL('../../evidence/',import.meta.url),key='primalbound-independent-v2',results=[];
fs.mkdirSync(out,{recursive:true});const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pb-community-https-'));
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',path.join(dir,'key.pem'),'-out',path.join(dir,'cert.pem'),'-subj','/CN=localhost','-days','1'],{stdio:'ignore'});
const tls={key:fs.readFileSync(path.join(dir,'key.pem')),cert:fs.readFileSync(path.join(dir,'cert.pem'))};
const protect=s=>Object.fromEntries(['bones','essence','shards','inventory','dinos','active','formation','hatchery'].map(k=>[k,s[k]]));
const stored=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
async function enter(page){
 const menu=page.getByRole('button',{name:'Open navigation',exact:true});if(await menu.isVisible())await menu.click();
 await page.getByRole('button',{name:'Expedition Journal',exact:true}).click();const section=page.getByLabel('Journal section',{exact:true});await section.waitFor({state:'attached'});
 if(await section.isVisible())await section.selectOption('community');else await page.getByRole('button',{name:'Community',exact:true}).click();
 const panel=page.getByRole('region',{name:'Community',exact:true});await panel.waitFor();return panel;
}
async function confirm(panel){await panel.getByRole('region',{name:'Community action review',exact:true}).getByRole('button',{name:'Confirm community change',exact:true}).click();await panel.getByRole('region',{name:'Community action review',exact:true}).waitFor({state:'detached'});}
async function switchAccount(context,host,who){await context.clearCookies();if(who!==null)await context.addCookies([{name:ACCOUNT_COOKIE,value:host.tokens[who],url:host.origin+'/',httpOnly:true,secure:true,sameSite:'Lax'}]);}
async function check(browser,label,viewport,name,prepare,run,{enabled=true}={}){
 const cleanup=[],f=await fixture({after:fn=>cleanup.push(fn)}),contexts=[],pages=[];
 let host;
 try{
  if(prepare)await prepare(f);host=await communityTestServer(f,{tls,enabled,staticDir:new URL('../dist/',import.meta.url).pathname});
  async function player(who){
   const context=await browser.newContext({viewport,ignoreHTTPSErrors:true});contexts.push(context);
   await context.route('**/*',route=>new URL(route.request().url()).origin===host.origin?route.continue():route.abort());
   const seed=newSave(Date.now());await context.addInitScript(({seed,key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{seed,key});
   await switchAccount(context,host,who);const page=await context.newPage(),errors=[];pages.push({page,errors});page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
   await page.goto(host.origin+'/web/',{waitUntil:'domcontentloaded'});const panel=await enter(page);return {context,page,panel,seed};
  }
  await run({f,host,player});for(const p of pages)assert.deepEqual(p.errors,[]);
  results.push({browser:label,test:name,ok:true});console.log('PASS '+label+' '+name);
 }catch(error){
  results.push({browser:label,test:name,ok:false,error:String(error)});
  for(let i=0;i<pages.length;i++){const page=pages[i].page;await page.screenshot({path:new URL(`${label}-${name}-${i}-failure.png`,out).pathname,fullPage:true});fs.writeFileSync(new URL(`${label}-${name}-${i}-failure.txt`,out),String(error.stack)+'\n'+await page.locator('body').innerText());}
  throw error;
 }finally{for(const c of contexts)await c.close();if(host)await host.close();for(const fn of cleanup.reverse())await fn();}
}
try{
 const configs=process.env.PB_BROWSER_CHROMIUM_ONLY==='true'?[['desktop',chromium,{width:1440,height:1000}],['narrow-chromium',chromium,{width:320,height:720}]]:[['desktop',chromium,{width:1440,height:1000}],['mobile',webkit,{width:390,height:844}],['narrow-mobile',webkit,{width:320,height:720}]];
 for(const [label,type,viewport] of configs){
  const browser=await type.launch(type===chromium&&process.env.PB_BROWSER_CHROMIUM_PATH?{executablePath:process.env.PB_BROWSER_CHROMIUM_PATH,args:['--no-sandbox']}:{});
  try{
   await check(browser,label,viewport,'guest-account-required',null,async({player})=>{
    const {page,panel}=await player(null);await panel.getByText(/Sign in using the game account control/).waitFor();assert.equal(await panel.getByRole('button',{name:'Review profile changes'}).count(),0);const before=await stored(page);await panel.getByRole('button',{name:'Refresh community',exact:true}).click();assert.deepEqual(protect(await stored(page)),protect(before));
   });
   await check(browser,label,viewport,'profile-cancel-publish-hide',async f=>{await f.cloud(0);},async({player,f,host})=>{
    const {page,panel,context}=await player(0);await panel.getByLabel('Community name',{exact:true}).fill('Explorer Zero');await panel.getByLabel('Profile bio',{exact:true}).fill('<script>window.unwanted=true</script>');
    await panel.getByLabel('Tyrannosaurus',{exact:true}).check();const before=await stored(page);
    await panel.getByRole('button',{name:'Review profile changes',exact:true}).click();await panel.getByRole('button',{name:'Cancel community change',exact:true}).click();assert.equal((await f.store.mine(f.users[0])).profile,null);
    await panel.getByRole('button',{name:'Review profile changes',exact:true}).click();await confirm(panel);let mine=await f.store.mine(f.users[0]);assert.equal(mine.profile.visibility,'private');assert.equal(await f.store.publicProfile(mine.profile.code),null);
    await panel.getByLabel('Share profile publicly',{exact:true}).check();await panel.getByRole('button',{name:'Review profile changes',exact:true}).click();await confirm(panel);
    await panel.getByRole('link',{name:'Open shared profile',exact:true}).waitFor();mine=await f.store.mine(f.users[0]);const publicPage=await context.newPage();
    const r=await publicPage.goto(host.origin+'/web/community/profiles/'+mine.profile.code);assert.equal(r.status(),200);assert.ok((await publicPage.locator('body').innerText()).includes('Tyrannosaurus'));assert.equal(await publicPage.evaluate(()=>window.unwanted),undefined);await publicPage.close();
    const box=await panel.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=viewport.width+1);assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Community controls overflow');
    await panel.scrollIntoViewIfNeeded();await page.screenshot({path:new URL(label+'-community-profile.png',out).pathname,fullPage:false});
    await panel.getByRole('button',{name:'Hide shared profile',exact:true}).click();await confirm(panel);assert.equal(await f.store.publicProfile(mine.profile.code),null);assert.deepEqual(protect(await stored(page)),protect(before));
   });
   await check(browser,label,viewport,'account-change-invalidates-review',async f=>{await f.profile(0);await f.profile(1);},async({player,f,host})=>{
    const {panel,context}=await player(0);await panel.getByLabel('Community name',{exact:true}).fill('Must Not Save');await panel.getByRole('button',{name:'Review profile changes',exact:true}).click();
    await switchAccount(context,host,1);await confirm(panel);await panel.getByText(/signed-in account changed/).waitFor();assert.equal((await f.store.mine(f.users[0])).profile.name,'Player 0');assert.equal((await f.store.mine(f.users[1])).profile.name,'Player 1');
   });
   await check(browser,label,viewport,'create-invite-accept-reload',async f=>{await f.profile(0);await f.profile(1);},async({player,f})=>{
    const owner=await player(0);await owner.panel.getByRole('button',{name:'My pack',exact:true}).click();await owner.panel.getByLabel('New pack name',{exact:true}).fill('Weekend Explorers');await owner.panel.getByLabel('New pack description',{exact:true}).fill('A private group for friends.');await owner.panel.getByRole('button',{name:'Review creating pack',exact:true}).click();await confirm(owner.panel);
    const target=(await f.store.mine(f.users[1])).profile.code;await owner.panel.getByLabel('Player invite code',{exact:true}).fill(target);await owner.panel.getByRole('button',{name:'Review invitation',exact:true}).click();await confirm(owner.panel);
    const member=await player(1);await member.panel.getByRole('button',{name:'My pack',exact:true}).click();await member.panel.getByRole('button',{name:'Review joining Weekend Explorers',exact:true}).click();await member.panel.getByRole('button',{name:'Cancel community change',exact:true}).click();assert.equal((await f.store.mine(f.users[1])).pack,null);
    await member.panel.getByRole('button',{name:'Review joining Weekend Explorers',exact:true}).click();await confirm(member.panel);assert.equal((await f.store.mine(f.users[1])).pack.role,'member');
    await member.page.reload({waitUntil:'domcontentloaded'});const panel=await enter(member.page);await panel.getByRole('button',{name:'My pack',exact:true}).click();await panel.getByText('2/24 members',{exact:false}).waitFor();assert.equal(await panel.getByRole('button',{name:'Review invitation',exact:true}).count(),0);assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await panel.scrollIntoViewIfNeeded();await member.page.screenshot({path:new URL(label+'-community-pack.png',out).pathname,fullPage:false});
   });
   await check(browser,label,viewport,'roles-stale-transfer-leave-disband',async f=>{await f.pack(0);await f.join(0,1);},async({player,f})=>{
    const owner=await player(0);await owner.panel.getByRole('button',{name:'My pack',exact:true}).click();await owner.panel.getByRole('button',{name:'Promote Player 1',exact:true}).click();await confirm(owner.panel);assert.equal((await f.store.mine(f.users[1])).pack.role,'officer');
    await owner.panel.getByRole('button',{name:'Transfer ownership to Player 1',exact:true}).click();const current=await f.store.mine(f.users[0]);await f.store.mutate(f.users[0],{action:'pack-update',revision:current.pack.revision,name:'Test Pack',description:'Changed in another tab'});await confirm(owner.panel);await owner.panel.getByText(/pack changed/).waitFor();assert.equal((await f.store.mine(f.users[0])).pack.role,'owner');
    await owner.panel.getByRole('button',{name:'Transfer ownership to Player 1',exact:true}).click();await confirm(owner.panel);assert.equal((await f.store.mine(f.users[1])).pack.role,'owner');await owner.panel.getByRole('button',{name:'Review leaving pack',exact:true}).click();await confirm(owner.panel);assert.equal((await f.store.mine(f.users[0])).pack,null);
    const next=await player(1);await next.panel.getByRole('button',{name:'My pack',exact:true}).click();assert.equal(await next.panel.getByRole('button',{name:'Review disbanding pack',exact:true}).isDisabled(),true);await next.panel.getByLabel('Pack name confirmation',{exact:true}).fill('Test Pack');await next.panel.getByRole('button',{name:'Review disbanding pack',exact:true}).click();await confirm(next.panel);assert.equal((await f.store.mine(f.users[1])).pack,null);
   });
   await check(browser,label,viewport,'reports-and-moderation',async f=>{await f.profile(0,{visibility:'public'});await f.profile(1);},async({player,f})=>{
    const viewer=await player(1),code=(await f.store.mine(f.users[0])).profile.code;await viewer.panel.getByRole('button',{name:'Find profile',exact:true}).click();await viewer.panel.getByLabel('Shared profile code',{exact:true}).fill(code);await viewer.panel.getByRole('region',{name:'Find a shared profile',exact:true}).getByRole('button',{name:'Find profile',exact:true}).click();await viewer.panel.getByLabel('Profile report details',{exact:true}).fill('Please review this profile.');await viewer.panel.getByRole('button',{name:'Review profile report',exact:true}).click();await confirm(viewer.panel);assert.equal(await viewer.panel.getByRole('button',{name:'Moderation',exact:true}).count(),0);
    const mod=await player(29);await mod.panel.getByRole('button',{name:'Moderation',exact:true}).click();await mod.panel.getByRole('button',{name:'Restrict Player 0',exact:true}).click();await confirm(mod.panel);assert.equal(await f.store.publicProfile(code),null);await mod.panel.getByRole('button',{name:'Restore access for Player 0',exact:true}).click();await confirm(mod.panel);assert.equal(await f.store.publicProfile(code),null);await mod.panel.getByRole('button',{name:'Close report',exact:true}).click();await confirm(mod.panel);assert.equal((await f.store.reports(f.users[29])).reports.length,0);
   });
   await check(browser,label,viewport,'disabled-community-keeps-game',null,async({player,f})=>{const {panel,page}=await player(0);await panel.getByText(/not enabled on this host/).waitFor();assert.equal((await f.store.mine(f.users[0])).profile,null);assert.equal((await stored(page)).version,33);},{enabled:false});
  }finally{await browser.close();}
 }
}finally{fs.rmSync(dir,{recursive:true,force:true});fs.writeFileSync(new URL('w76-w77-browser-results.json',out),JSON.stringify(results,null,2));}
