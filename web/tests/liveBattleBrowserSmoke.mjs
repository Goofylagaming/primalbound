import assert from "node:assert/strict";
import fs from "node:fs";
import {chromium} from "playwright";

const output="battle-smoke-shots";
fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true});
try {
 for(const device of [
   {name:"desktop",width:1280,height:830},
   {name:"phone",width:390,height:844}
 ]){
  const page=await browser.newPage({viewport:{width:device.width,height:device.height},deviceScaleFactor:1});
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.goto("https://hollowvalleyisle.com/primalbound/",{waitUntil:"domcontentloaded",timeout:60000});
  await page.getByRole("button",{name:/ENTER AUTO BATTLE/i}).click({timeout:20000});
  await page.locator(".pb-battle-modal").waitFor({state:"visible",timeout:15000});
  assert.equal(await page.locator(".pb-team-hud").count(),1);
  assert.equal(await page.locator(".pb-enemy-hud").count(),1);
  assert.ok(await page.locator(".pb-actor").count()>=2);
  await page.waitForFunction(()=>/ROUND\s+[2-9]/.test(document.querySelector("#pb-battle-heading")?.textContent||""),{timeout:18000});
  await page.screenshot({path:output+"/"+device.name+"-battle.png"});
  assert.equal(errors.length,0,"Unexpected runtime JS errors: "+errors.join(" | "));
  console.log("PASS "+device.name+" battle arena, actors, health, first resolved hit, and screenshot");
  await page.close();
 }
} finally {await browser.close();}
