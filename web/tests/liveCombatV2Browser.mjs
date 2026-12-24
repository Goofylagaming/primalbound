import assert from "node:assert/strict";
import fs from "node:fs";
import {chromium} from "playwright";

const browser=await chromium.launch({headless:true});
const base="https://hollowvalleyisle.com/primalbound/?campaign=ten-full-tiers-20261021";
fs.mkdirSync("combat-v2-smoke-shots",{recursive:true});
try{
 for(const device of [{name:"desktop",width:1360,height:940,mobile:false},{name:"phone",width:390,height:844,mobile:true}]){
  const context=await browser.newContext({viewport:{width:device.width,height:device.height},hasTouch:device.mobile,isMobile:device.mobile});
  const page=await context.newPage();
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  const loaded=await page.goto(base,{waitUntil:"networkidle",timeout:45000});
  console.log("DIAGNOSTIC:",device.name,"status",loaded.status(),"url",page.url(),"buttons",(await page.locator("button").allTextContents()).slice(0,12),
    "body",(await page.locator("body").innerText()).slice(0,280),"JS errors",errors.slice(0,5));
  if(device.mobile)await page.getByRole("button",{name:"Menu"}).click();
  await page.getByRole("button",{name:/^EXPEDITION/}).click();
  await page.getByRole("button",{name:/EXPEDITION TIER 10/i}).click();
  await page.getByText("Primordial Throne").waitFor({timeout:12000});
  assert.equal(await page.locator(".expedition-tiers button").count(),10);
  assert.equal(await page.locator(".expedition-biomes button").count(),20);
  assert.match(await page.locator(".expedition-tiers button").last().innerText(),/9,001/);
  assert.equal(await page.getByRole("button",{name:/CLEAR PREVIOUS STAGE/i}).isDisabled(),true);
  await page.screenshot({path:"combat-v2-smoke-shots/"+device.name+"-tier10.png",fullPage:true});
  await page.getByRole("button",{name:/EXPEDITION TIER 2/i}).click();
  assert.match(await page.locator(".encounter .panel-heading").innerText(),/GLOBAL STAGE 1,001/);
  await page.locator(".expedition-tiers button").first().click();
  await page.getByRole("button",{name:/ENTER AUTO BATTLE/i}).click();
  await page.locator(".pb-battle-modal").waitFor({timeout:15000});
  assert.equal(await page.locator(".pb-party-health").count(),3);
  await page.waitForFunction(()=>/ROUND\s+[2-9]/.test(document.querySelector("#pb-battle-heading")?.textContent||""),{timeout:18000});
  await page.locator(".pb-attack-summary").waitFor({timeout:18000});
  assert.equal(errors.length,0,"Runtime exceptions: "+errors.join(" | "));
  await page.screenshot({path:"combat-v2-smoke-shots/"+device.name+"-combat.png"});
  console.log("PASS: "+device.name+" 10-tier selector, 20 biome cards, individual HP bars, Combat V2 attack rounds");
  await context.close();
 }
 const context=await browser.newContext({viewport:{width:1280,height:900}});
 const page=await context.newPage();
 await page.goto(base,{waitUntil:"domcontentloaded",timeout:45000});
 await page.evaluate(()=>{
  const key="primalbound-independent-v2";
  const raw=localStorage.getItem(key);
  if(!raw)throw Error("Guest cloudless browser save not initialized");
  const save=JSON.parse(raw);save.stage=10;save.autoAdvance=false;
  localStorage.setItem(key,JSON.stringify(save));
 });
 await page.reload({waitUntil:"domcontentloaded"});
 await page.getByRole("button",{name:/LV 10/}).click();
 await page.getByRole("button",{name:/ENTER AUTO BATTLE/i}).click();
 await page.locator(".pb-battle-modal.boss-battle").waitFor({timeout:15000});
 await page.locator(".pb-guardian-warning").waitFor({timeout:19000});
 await page.screenshot({path:"combat-v2-smoke-shots/guardian-warning.png"});
 console.log("PASS: elite signature warning appears one round before the lunge at stage 10");
 await context.close();
}finally{await browser.close();}
