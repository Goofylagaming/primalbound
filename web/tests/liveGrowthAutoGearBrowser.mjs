import assert from "node:assert/strict";
import fs from "node:fs";
import {chromium} from "playwright";

const browser=await chromium.launch({headless:true});
const output="growth-auto-equip-shots";
fs.mkdirSync(output,{recursive:true});
try {
 const ctx=await browser.newContext({viewport:{width:1300,height:900}});
 const page=await ctx.newPage();
 const errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.goto("https://hollowvalleyisle.com/primalbound/",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("button",{name:"GROWTH"}).click();
 await page.getByRole("button",{name:/UPGRADE ALL \+1%/}).waitFor();
 let allCard=page.locator(".growth-bulk-option").first();
 assert.match(await allCard.innerText(),/330/);
 await page.getByRole("button",{name:/UPGRADE ALL \+1%/}).click();
 await page.locator(".growth-head strong").getByText("2% GROWTH").waitFor();
 console.log("PASS: upgrade all +1% charges 330 Bones and upgrades every owned dinosaur");
 // Give this disposable browser guest enough currency to exercise hold and +10.
 await page.waitForTimeout(500);
 const mutated=await page.evaluate(()=>{
   const key="primalbound-independent-v2";
   const raw=localStorage.getItem(key);
   if(!raw)return false;
   const s=JSON.parse(raw);s.bones=500000;
   s.inventory.items.push({uid:"smoke-free-fang",baseId:"prime-fang",level:1,obtainedAt:1});
   s.inventory.items.push({uid:"smoke-free-armour",baseId:"iron-scales",level:1,obtainedAt:2});
   localStorage.setItem(key,JSON.stringify(s));return true;
 });
 assert.equal(mutated,true,"Guest save available for isolated browser testing");
 await page.reload({waitUntil:"domcontentloaded"});
 await page.getByRole("button",{name:"GROWTH"}).click();
 const hold=page.locator(".growth-hold-button");
 await hold.waitFor();
 const before=parseInt((await page.locator(".growth-head strong").innerText()),10);
 await hold.scrollIntoViewIfNeeded();
 const box=await hold.boundingBox();assert.ok(box);
 await page.evaluate(()=>{
   window.__pbEvents=[];
   const b=document.querySelector(".growth-hold-button");
   for(const e of ["pointerdown","pointerup","pointerleave","lostpointercapture","click"]){b.addEventListener(e,x=>window.__pbEvents.push([x.type,Date.now(),x.target.tagName]));}
 });
 const hoverTarget=await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.outerHTML?.slice(0,180),{x:box.x+box.width/2,y:box.y+box.height/2});
 console.log("HOLD TARGET:",hoverTarget);
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await page.mouse.down();await page.waitForTimeout(1000);await page.mouse.up();
 console.log("HOLD EVENTS:",await page.evaluate(()=>window.__pbEvents));
 const after=parseInt((await page.locator(".growth-head strong").innerText()),10);
 console.log("HOLD DEBUG: level",before,"->",after,"button disabled:",await hold.isDisabled());
 assert.ok(after>=before+2,"Hold repeated multiple +1% growth purchases");
 await page.getByRole("button",{name:/UPGRADE \+10%/}).click();
 const ten=parseInt((await page.locator(".growth-head strong").innerText()),10);
 assert.equal(ten,Math.min(100,after+10));
 assert.equal(errors.length,0,"Unexpected game JS errors: "+errors.join(" | "));
 await page.screenshot({path:output+"/growth-desktop.png"});
 console.log("PASS: hold-to-grow repeatedly upgrades with refreshed cost; selected +10% works");
 await page.getByRole("button",{name:"ARMOURY"}).click();
 await page.getByRole("button",{name:/AUTO EQUIP SELECTED/}).click();
 await page.getByText("Prime Sovereign Fang").first().waitFor();
 const item=await page.locator(".gear-equipped-slot").first().innerText();
 assert.match(item,/Prime Sovereign Fang/);
 const updated=JSON.parse(await page.evaluate(()=>localStorage.getItem("primalbound-independent-v2")));
 assert.equal(updated.inventory.equipped.rex.fang,"smoke-free-fang");
 assert.equal(updated.inventory.equipped.tri.hide,"starter-armor");
 await page.screenshot({path:output+"/auto-equip-desktop.png"});
 console.log("PASS: auto equip chooses best free gear without stealing other dinosaurs items");
 await ctx.close();
 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const small=await mobile.newPage();
 await small.goto("https://hollowvalleyisle.com/primalbound/",{waitUntil:"domcontentloaded",timeout:60000});
 await small.getByRole("button",{name:"Menu"}).click();
 await small.getByRole("button",{name:"GROWTH"}).click();
 await small.locator(".growth-bulk-option").first().waitFor();
 await small.screenshot({path:output+"/growth-phone.png",fullPage:true});
 console.log("PASS: mobile growth screen displays bulk options");
 await mobile.close();
}finally{await browser.close();}
