import test from "node:test";
import assert from "node:assert/strict";
import {createBackupMonitor} from "../backup-monitor.mjs";

test("initial backup must verify before health opens and schedules later checks",async()=>{
 let now=1000,scheduled=null,delay=null,calls=0;
 const monitor=createBackupMonitor({intervalMs:100,staleAfterMs:300,now:()=>now,
  verify:async()=>{calls++;},schedule:(fn,ms)=>{scheduled=fn;delay=ms;return {unref(){}};},unschedule:()=>{}});
 assert.equal(monitor.healthy(),false);
 assert.equal(await monitor.start(),true);
 assert.equal(monitor.healthy(),true);assert.equal(monitor.lastSuccessAt(),1000);
 assert.equal(calls,1);assert.equal(delay,100);assert.equal(typeof scheduled,"function");
 await monitor.stop();
});

test("a failed scheduled backup retains the last verified snapshot only through its freshness window",async()=>{
 let now=1000,calls=0,fail=false,scheduled;
 const monitor=createBackupMonitor({intervalMs:100,staleAfterMs:300,now:()=>now,
  verify:async()=>{calls++;if(fail)throw Error("object store unavailable");},
  schedule:fn=>(scheduled=fn,{unref(){}}),unschedule:()=>{}});
 await monitor.start();now=1200;fail=true;
 assert.equal(await monitor.runNow(),false);assert.equal(monitor.healthy(),true);
 assert.equal(monitor.lastSuccessAt(),1000);assert.equal(calls,2);
 now=1301;assert.equal(monitor.healthy(),false);
 await monitor.stop();assert.equal(typeof scheduled,"function");
});

test("overlapping backup requests share one operation and shutdown waits for it",async()=>{
 let release,callCount=0,scheduled,cleared=false;
 const monitor=createBackupMonitor({intervalMs:100,now:()=>1000,
  verify:async()=>{callCount++;if(callCount===2)await new Promise(resolve=>release=resolve);},
  schedule:fn=>(scheduled=fn,{id:1,unref(){}}),unschedule:timer=>{cleared=timer.id===1;}});
 await monitor.start();
 const first=monitor.runNow(),second=monitor.runNow();
 assert.equal(first,second);assert.equal(monitor.running(),true);
 await Promise.resolve();assert.equal(callCount,2);
 const stopping=monitor.stop();assert.equal(cleared,true);
 release();await Promise.all([first,second,stopping]);
 assert.equal(monitor.running(),false);assert.equal(monitor.healthy(),true);
 assert.equal(typeof scheduled,"function");assert.equal(await monitor.runNow(),false);
});

test("invalid intervals and freshness windows are rejected",()=>{
 assert.throws(()=>createBackupMonitor({verify:()=>{},intervalMs:0}),/interval/);
 assert.throws(()=>createBackupMonitor({verify:()=>{},intervalMs:100,staleAfterMs:50}),/freshness/);
});
