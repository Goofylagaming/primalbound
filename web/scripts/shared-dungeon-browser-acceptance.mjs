// Built UI with actual isolated HTTPS sessions and SQLite; no mocked success responses.
import assert from 'node:assert/strict';import fs from 'node:fs';import {pathToFileURL} from 'node:url';import {randomUUID} from 'node:crypto';
import {communityFixture,fixtureRequest} from '../../server/tests/fixtures/community-fixture.mjs';
const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),local=!!process.env.LOCAL_CHROMIUM;
const out=new URL('../../evidence/',import.meta.url);fs.mkdirSync(out,{recursive:true});const results=[];
const cases=process.env.ONLY_DESKTOP?[['desktop',chromium,{width:1440,height:1000}]]:[['desktop',chromium,{width:1440,height:1000}],['mobile',local?chromium:webkit,{width:390,height:844}],['narrow-mobile',local?chromium:webkit,{width:320,height:720}]];
for(const [label,engine,viewport] of cases){
 const f=await communityFixture(),browser=await engine.launch(local?{executablePath:'/usr/bin/chromium',args:['--no-sandbox','--ignore-certificate-errors']}:{}),contexts=[];let now=Date.now(),current;f.service.now=()=>now;const errors=[];
 const check=async(name,fn)=>{try{await fn();results.push({browser:label,test:name,ok:true});console.log('PASS',label,name);}catch(e){results.push({browser:label,test:name,ok:false,error:String(e)});if(current){await current.screenshot({path:new URL(label+'-shared-'+name+'-failure.png',out).pathname,fullPage:true});fs.writeFileSync(new URL(label+'-shared-'+name+'-failure.txt',out),String(e.stack)+'\n'+await current.locator('body').innerText());}throw e;}};
 const api=async(actor,resource='lodge')=>{const r=await fixtureRequest(f.origin,'/web/api/community/'+resource,{actor});assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
 const action=(actor,name,payload)=>f.service.mutate(actor.user,{requestId:randomUUID(),action:name,payload});
 async function navigate(page){const menu=page.getByRole('button',{name:'Open navigation',exact:true});await menu.waitFor({state:'visible'});const scene=page.locator('dialog.os-scene[open]');await scene.waitFor({state:'visible',timeout:2500}).catch(()=>{});for(let i=0;i<8&&await scene.count();i++){await scene.getByRole('button',{name:/^(Skip \d+ more|Not yet)$/}).click();await page.waitForTimeout(150);}await menu.click();await page.getByRole('button',{name:'Community',exact:true}).click();await page.getByRole('button',{name:'Shared Dungeons & Lodge',exact:true}).click();await page.getByRole('heading',{name:'Shared Dungeons & Pack Lodge',exact:true}).waitFor();}
 async function pageFor(actor){const c=await browser.newContext({viewport,ignoreHTTPSErrors:true});contexts.push(c);await c.route('**/*',r=>new URL(r.request().url()).origin===f.origin?r.continue():r.abort());await c.addCookies([actor.cookie]);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);await p.goto(f.base,{waitUntil:'domcontentloaded'});await p.getByRole('button',{name:'Close account panel',exact:true}).click();await navigate(p);return p;}
 const tab=(page,name)=>page.getByRole('navigation',{name:'Lodge sections',exact:true}).getByRole('button',{name,exact:true}).click();
 async function confirm(page){const review=page.getByRole('region',{name:'Shared co-op action review',exact:true});await review.getByRole('button',{name:'Yes, do it',exact:true}).click();await review.waitFor({state:'detached'});assert.deepEqual(await page.locator('.shared-dungeon').getByRole('alert').allTextContents(),[]);}
 async function refresh(page){const before=await api(page===a?alice:bob);await page.getByRole('button',{name:'Refresh dungeon',exact:true}).click();await page.waitForTimeout(100);return before;}
 let a,b,alice,bob;
 try{
  alice=await f.createUser('SharedAlice'+label.replace('-',''));bob=await f.createUser('SharedBob'+label.replace('-',''));
  await action(alice,'pack.create',{name:'Dungeon Test Pack',tag:'DEPTHS',description:'Isolated gameplay test',listed:false});const profile=await action(bob,'profile.save',{revision:0,visibility:'unlisted',fields:[],displayName:'Second Explorer',bio:''});let state=await api(alice,'state');const invitation=await action(alice,'pack.invite',{revision:state.pack.revision,profileId:profile.profileId});await action(bob,'invite.respond',{id:invitation.inviteId,decision:'accept'});
  await check('named-companions-and-reviewed-preparation',async()=>{
   a=current=await pageFor(alice);b=await pageFor(bob);
   for(const [page,value] of [[a,'rex'],[b,'tri']]){current=page;await tab(page,'My Dungeon Dinosaur');await page.getByLabel('Dungeon companion',{exact:true}).selectOption(value);await page.getByRole('button',{name:'Use this dinosaur',exact:true}).click();await confirm(page);}
   current=a;await tab(a,'Shared Dungeon');await a.getByRole('button',{name:'Set up a dungeon',exact:true}).click();await confirm(a);
   current=b;await tab(b,'Shared Dungeon');await refresh(b);await b.getByRole('button',{name:'Join party',exact:true}).click();await confirm(b);
   for(const page of [b,a]){current=page;await refresh(page);await page.getByRole('button',{name:'I am ready',exact:true}).click();await confirm(page);}
   assert.equal((await api(alice)).pack.credits,0);assert.equal((await api(alice)).run.party.length,2);
  });
  await check('shared-health-offline-behaviour-and-exact-payout',async()=>{
   current=a;await refresh(a);await a.getByRole('button',{name:'Start dungeon',exact:true}).click();await confirm(a);const started=await api(alice);assert.equal(started.run.status,'active');
   await b.close();now+=30000;await refresh(a);await a.getByText(/round 2\./).waitFor();const partial=await api(alice);assert.equal(partial.run.round,2);assert.equal(partial.pack.credits,0);assert.equal(partial.explorer.xp,0);
   now+=15*60000;await refresh(a);await a.getByText('Dungeon — won',{exact:true}).waitFor();const finished=await api(alice);assert.equal(finished.pack.credits,10);assert.equal(finished.pack.items.ironroot,6);assert.equal(finished.explorer.xp,3);assert.equal((await api(bob)).explorer.xp,3);await refresh(a);assert.equal((await api(alice)).pack.credits,10);
   b=await pageFor(bob);await tab(b,'My Dungeon Dinosaur');assert.match(await b.locator('.shared-dungeon').innerText(),/3 experience/);
  });
  await check('clan-upgrade-unlocks-personal-crafting-and-vault-donations',async()=>{
   current=a;await tab(a,'Lodge & Workshop');await a.getByRole('button',{name:'Upgrade workshop',exact:true}).click();await confirm(a);assert.equal((await api(alice)).pack.workshop,1);assert.equal((await api(alice)).pack.earned,10);
   current=b;await refresh(b);await tab(b,'Lodge & Workshop');assert.equal(await b.getByRole('button',{name:'Upgrade storehouse',exact:true}).isDisabled(),true);
   await b.getByRole('button',{name:'Craft rations for me',exact:true}).click();await confirm(b);await tab(b,'Pack Vault');await b.getByLabel('Vault item',{exact:true}).selectOption('rations');await b.getByLabel('Vault quantity',{exact:true}).fill('2');await b.getByRole('button',{name:'Put in vault',exact:true}).click();await confirm(b);assert.equal((await api(bob)).explorer.items.rations,0);assert.equal((await api(bob)).pack.items.rations,2);
   current=a;await refresh(a);await tab(a,'Pack Vault');await a.getByLabel('Vault item',{exact:true}).selectOption('rations');await a.getByRole('button',{name:'Take from vault',exact:true}).click();await confirm(a);assert.equal((await api(alice)).explorer.items.rations,1);assert.equal((await api(alice)).pack.items.rations,1);
  });
  await check('reload-layout-account-isolation-and-unchanged-solo-saves',async()=>{
   current=a;await a.reload({waitUntil:'domcontentloaded'});await a.getByRole('button',{name:'Close account panel',exact:true}).click();await navigate(a);
   for(const name of ['Shared Dungeon','My Dungeon Dinosaur','Pack Vault','Lodge & Workshop']){await tab(a,name);const panel=a.locator('.shared-dungeon');await panel.scrollIntoViewIfNeeded();const box=await panel.boundingBox();assert.ok(box.x>=-1&&box.x+box.width<=viewport.width+1,'Panel exceeds viewport');assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Horizontal overflow');}
   await tab(a,'Shared Dungeon');await a.getByRole('region',{name:'Shared dungeon party',exact:true}).scrollIntoViewIfNeeded();await a.screenshot({path:new URL(label+'-shared-dungeon.png',out).pathname,fullPage:false});await tab(a,'Lodge & Workshop');await a.screenshot({path:new URL(label+'-shared-lodge.png',out).pathname,fullPage:false});
   for(const actor of [alice,bob]){const saved=(await f.pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',[actor.user.id])).rows[0];assert.deepEqual(saved.save_data,actor.save);assert.equal(saved.revision,1);}assert.deepEqual(errors,[]);
  });
  await check('retired-default-and-changed-session-review',async()=>{
   const third=await f.createUser('RetiredStarter'+label.replace('-',''));
   third.save.dinos.find(d=>d.id==='rex').retired=true;
   await f.pool.query('UPDATE pb_saves SET save_data=$3,revision=revision+1,updated_at=now() WHERE user_id=$1 AND revision=$2 RETURNING revision,updated_at',[third.user.id,1,JSON.stringify(third.save)]);
   const c=current=await pageFor(third);await tab(c,'My Dungeon Dinosaur');
   const expected=(await api(third)).choices[0].id;assert.notEqual(expected,'rex');assert.equal(await c.getByLabel('Dungeon companion',{exact:true}).inputValue(),expected);
   await c.getByRole('button',{name:'Use this dinosaur',exact:true}).click();await confirm(c);assert.equal((await api(third)).explorer.companion.id,expected);
   await c.getByRole('button',{name:'Use this dinosaur',exact:true}).click();
   const beforeAlice=(await api(alice)).explorer,beforeThird=(await api(third)).explorer;
   await c.context().addCookies([alice.cookie]);
   await c.getByRole('region',{name:'Shared co-op action review',exact:true}).getByRole('button',{name:'Yes, do it',exact:true}).click();
   await c.locator('.shared-dungeon').getByRole('alert').filter({hasText:/account changed/i}).waitFor();
   assert.deepEqual((await api(alice)).explorer,beforeAlice);assert.deepEqual((await api(third)).explorer,beforeThird);
   await c.context().addCookies([third.cookie]);await c.reload({waitUntil:'domcontentloaded'});await c.getByRole('button',{name:'Close account panel',exact:true}).click();await navigate(c);await tab(c,'My Dungeon Dinosaur');
   await c.getByRole('button',{name:'Use this dinosaur',exact:true}).click();await confirm(c);
   assert.equal((await api(third)).explorer.revision,beforeThird.revision+1);assert.deepEqual(errors,[]);
  });
 }finally{for(const c of contexts)await c.close();await browser.close();await f.close();fs.writeFileSync(new URL('shared-dungeon-browser-results.json',out),JSON.stringify({engine:local?'system Chromium only':'Chromium and WebKit',results},null,2));}
}
