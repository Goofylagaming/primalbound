/** Play the live game as a new guest on desktop and phone. Never signs in or uses a real account. */
import assert from "node:assert/strict";
import fs from "node:fs";
import {chromium} from "playwright";

const base="https://primalboundgame.com/web/",saveKey="primalbound-independent-v2";
const notes=JSON.parse(fs.readFileSync(new URL("../update-notes.json",import.meta.url),"utf8"));

// The site updates a few minutes after a push. Wait for this build, so an older one is never tested.
async function waitForRelease(){
 for(let attempt=1;attempt<=40;attempt++){
  let state="not reachable";
  try{
   const response=await fetch(base+"release-info.json?at="+Date.now(),{signal:AbortSignal.timeout(15000)});
   const info=response.ok?await response.json():null;
   if(info?.manifest_sha256===notes.gameplay_manifest_sha256){console.log("Live build",info.version);return;}
   state=info?"still on "+info.version:"HTTP "+response.status;
  }catch(error){state=error.message;}
  console.log(`Waiting for the live update (${attempt}/40): ${state}`);
  if(attempt<40)await new Promise(resolve=>setTimeout(resolve,15000));
 }
 throw new Error("The live site is not running this build.");
}

// A new game opens on a story scene. Close it the way a player would.
async function closeStory(page){
 const scene=page.locator("dialog.os-scene[open]");
 await scene.waitFor({timeout:15000});
 for(let left=5;left>0&&await scene.isVisible();left--){
  await scene.getByRole("button",{name:/^(Skip \d+ more|Not yet)$/}).click();
  await page.waitForTimeout(400);
 }
 await scene.waitFor({state:"hidden",timeout:8000});
}

async function waitForAttackRound(page){
 await page.locator(".pb-battle-modal").waitFor({timeout:15000});
 assert.equal(await page.locator(".pb-party-health").count(),3);
 await page.waitForFunction(()=>/ROUND\s+[2-9]/.test(document.querySelector("#pb-battle-heading")?.textContent||""),null,{timeout:18000});
 await page.locator(".pb-attack-summary").first().waitFor({timeout:18000});
}

await waitForRelease();
fs.mkdirSync("combat-v2-smoke-shots",{recursive:true});
const browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||undefined});
const shot=(page,name)=>page.screenshot({path:"combat-v2-smoke-shots/"+name+".png"});
const open=async(options)=>{
 const context=await browser.newContext(options),page=await context.newPage(),errors=[];
 page.setDefaultTimeout(12000);
 page.on("pageerror",error=>errors.push(error.message));
 return {context,page,errors};
};

async function newGame(device){
 const {context,page,errors}=await open({viewport:{width:device.width,height:device.height},hasTouch:device.mobile,isMobile:device.mobile});
 try{
  await page.goto(base,{waitUntil:"domcontentloaded",timeout:45000});
  await closeStory(page);

  // Trail map and sea chart: all ten islands, with the later ones still closed.
  await page.locator(".tm-map").waitFor();
  await page.getByRole("button",{name:"Sea chart",exact:true}).click();
  await page.locator(".sea-spot").first().waitFor();
  assert.equal(await page.locator(".sea-spot").count(),10);
  assert.match(await page.getByRole("button",{name:/^Tier 10,/}).getAttribute("aria-label"),/Not reached yet/);
  await page.getByRole("button",{name:"Close the sea chart"}).click();

  // Expedition page: ten tiers of twenty regions, and locked stages cannot be fought.
  await page.getByRole("button",{name:"Expedition",exact:true}).click();
  const tier=page.getByLabel("Expedition tier",{exact:true}),record=page.locator("#expedition-encounter");
  await tier.waitFor();
  assert.equal(await tier.locator("option").count(),10);
  assert.equal(await page.getByLabel("Expedition biome browser").getByRole("button").count(),20);
  await tier.selectOption("9");
  await record.getByText(/GLOBAL STAGE 9,001/).waitFor();
  assert.equal(await record.getByRole("button",{name:/CLEAR PREVIOUS STAGE/i}).isDisabled(),true);
  await tier.selectOption("1");
  await record.getByText(/GLOBAL STAGE 1,001/).waitFor();
  await shot(page,device.name+"-expedition");

  await tier.selectOption("0");
  await record.getByRole("button",{name:/ENTER AUTO BATTLE/i}).click();
  await waitForAttackRound(page);
  await shot(page,device.name+"-combat");
  assert.deepEqual(errors,[]);
  console.log("PASS: "+device.name+" story, sea chart, 10 tiers, 20 regions, locked stages and a live battle");
 }catch(error){await shot(page,device.name+"-failed").catch(()=>{});throw error;}
 finally{await context.close();}
}

async function eliteWarning(){
 const {context,page,errors}=await open({viewport:{width:1280,height:900}});
 try{
  await page.goto(base,{waitUntil:"domcontentloaded",timeout:45000});
  await page.waitForFunction(key=>localStorage.getItem(key),saveKey);
  const save=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),saveKey));
  save.stage=10;save.autoAdvance=false;
  // Set before the game starts, so its own save on leaving the page cannot replace it.
  await page.addInitScript(([key,value])=>localStorage.setItem(key,value),[saveKey,JSON.stringify(save)]);
  await page.reload({waitUntil:"domcontentloaded"});
  await closeStory(page);
  await page.getByRole("button",{name:/^\s*Fight stage 10$/}).click();
  await page.locator(".pb-battle-modal.boss-battle").waitFor({timeout:15000});
  await page.locator(".pb-guardian-warning").waitFor({timeout:19000});
  await shot(page,"guardian-warning");
  assert.deepEqual(errors,[]);
  console.log("PASS: the elite's warning appears before its special attack at stage 10");
 }catch(error){await shot(page,"guardian-failed").catch(()=>{});throw error;}
 finally{await context.close();}
}

try{
 const results=await Promise.allSettled([
  newGame({name:"desktop",width:1360,height:940,mobile:false}),
  newGame({name:"phone",width:390,height:844,mobile:true}),
  eliteWarning()
 ]);
 const failed=results.filter(result=>result.status==="rejected");
 for(const result of failed)console.error(result.reason);
 if(failed.length)process.exitCode=1;
}finally{await browser.close();}
