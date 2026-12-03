import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMPAIGN_STAGES,encounters} from '../src/game.js';
import {aggregateRun,appendClear,campaignBlock,campaignRunFromStage,campaignRunResolution,campaignStageReceipt} from '../src/campaignRun.js';

const receipt=(global,extra={})=>({global,bones:0,essence:0,shards:0,dna:0,loot:[],...extra});
function clear(run,global,extra){return appendClear(run,receipt(global,extra));}

test('trail blocks are 10 stages through the campaign cap',()=>{
 assert.deepEqual([campaignBlock(1).start,campaignBlock(1).end,campaignBlock(10).index],[1,10,10]);
 assert.deepEqual([campaignBlock(11).start,campaignBlock(50).end,campaignBlock(51).levelStart],[11,50,1]);
 assert.equal(campaignBlock(1000).end,1000);
 assert.equal(campaignBlock(1001).start,1001);
 assert.deepEqual([campaignBlock(9991).start,campaignBlock(10000).end,campaignBlock(10000).index],[9991,10000,10]);
 assert.equal(campaignBlock(10000).stage,CAMPAIGN_STAGES);
});

test('a full block win has no modal on stages 1-9 and one modal on stage 10',()=>{
 let run=campaignRunFromStage(1),modals=0;
 for(let stage=1;stage<=10;stage++){
  const encounter=encounters[stage-1];
  run=appendClear(run,campaignStageReceipt(encounter,{firstClear:true,drops:stage===4?[{baseId:'flint-fangs'},{baseId:'flint-fangs'},{baseId:'stone-hide'}]:[],dna:stage===10?3:0}));
  const step=campaignRunResolution({run,stage,victory:true,frontier:true,autoAdvance:false,autoNext:null});
  if(step.modal)modals++;
  if(stage<10){
   assert.equal(step.modal,false,stage);
   assert.equal(step.chain,true);
   assert.equal(step.chainIndex,stage+1);
   assert.equal(step.toast,`Stage ${stage}/10 cleared`);
  }else{
   assert.equal(step.modal,true);
   assert.equal(step.chain,false);
   assert.equal(step.summary.headline,'Cleared 10/10');
   assert.equal(step.summary.outcome,'victory');
   assert.equal(step.autoNext,null);
  }
 }
 assert.equal(modals,1);
 assert.equal(run.entries.length,10);
 const totals=aggregateRun(run.entries);
 assert.equal(stepTotals(run),totals.bones);
 assert.ok(totals.shards>0);
 assert.equal(totals.dna,3);
 assert.deepEqual(totals.loot,[{baseId:'flint-fangs',count:2},{baseId:'stone-hide',count:1}]);
 assert.equal(totals.essence,run.entries.reduce((sum,entry)=>sum+entry.essence,0));
});

function stepTotals(run){return run.entries.reduce((sum,entry)=>sum+entry.bones,0);}

test('a mid-block loss keeps only the cleared stages and every reward type',()=>{
 let run=campaignRunFromStage(1);
 const kinds=[{bones:10,essence:1,shards:0,dna:0,loot:[{baseId:'a',count:1}]},{bones:20,essence:2,shards:0,dna:1,loot:[{baseId:'a',count:1}]},{bones:30,essence:0,shards:4,dna:0,loot:[{baseId:'b',count:2}]}];
 for(let stage=1;stage<=6;stage++)run=clear(run,stage,kinds[(stage-1)%kinds.length]);
 const lost=campaignRunResolution({run,stage:7,victory:false,frontier:true});
 assert.equal(lost.modal,true);
 assert.equal(lost.chain,false);
 assert.equal(lost.summary.headline,'Defeated on stage 7. Cleared 6/10');
 assert.equal(lost.summary.totals.bones,10+20+30+10+20+30);
 assert.equal(lost.summary.totals.essence,1+2+0+1+2+0);
 assert.equal(lost.summary.totals.shards,4+4);
 assert.equal(lost.summary.totals.dna,1+1);
 assert.deepEqual(lost.summary.totals.loot,[{baseId:'a',count:4},{baseId:'b',count:4}]);
 assert.equal(appendClear(run,receipt(3,{bones:999})).entries.length,6);
});

test('a run resumed at stage 5 covers that stage through the block end',()=>{
 let run=campaignRunFromStage(5),modals=[];
 for(let stage=5;stage<=10;stage++){
  run=clear(run,stage,{bones:stage*10,essence:1,shards:stage===10?2:0,dna:stage===10?4:0,loot:stage===6?[{baseId:'relic',count:1}]:[]});
  const step=campaignRunResolution({run,stage,victory:true,frontier:true,autoAdvance:false,autoNext:null});
  if(step.modal)modals.push(stage);
  if(stage<10)assert.equal(step.modal,false);
 }
 assert.deepEqual(modals,[10]);
 assert.equal(run.entries.length,6);
 const step=campaignRunResolution({run,stage:10,victory:true,frontier:true,autoAdvance:false,autoNext:null});
 assert.equal(step.summary.headline,'Cleared 6/6');
 assert.equal(step.summary.runStages,'5–10');
 assert.equal(step.summary.levels,'LV 1–10');
 assert.equal(step.summary.totals.bones,[5,6,7,8,9,10].reduce((sum,stage)=>sum+stage*10,0));
 assert.equal(step.summary.totals.shards,2);
 assert.equal(step.summary.totals.dna,4);
 assert.deepEqual(step.summary.totals.loot,[{baseId:'relic',count:1}]);
 const partial=appendClear(appendClear(campaignRunFromStage(5),receipt(5,{bones:5})),receipt(6,{bones:6}));
 const defeat=campaignRunResolution({run:partial,stage:7,victory:false,frontier:true});
 assert.equal(defeat.summary.headline,'Defeated on stage 7. Cleared 2/6');
 assert.equal(defeat.summary.totals.bones,11);
});

test('the last block and the campaign cap stop after stage 10000',()=>{
 let run=campaignRunFromStage(9991);
 for(let stage=9991;stage<=10000;stage++){
  run=clear(run,stage,{bones:1});
  const step=campaignRunResolution({run,stage,victory:true,frontier:true,autoAdvance:true,autoNext:stage===10000?null:stage+1});
  if(stage<10000)assert.equal(step.modal,false);
  else{assert.equal(step.modal,true);assert.equal(step.summary.headline,'Cleared 10/10');assert.equal(step.summary.campaignComplete,true);assert.equal(step.autoNext,null);}
 }
 const late=appendClear(appendClear(campaignRunFromStage(9998),receipt(9998,{bones:8,loot:[{baseId:'cap',count:1}]})),receipt(9999,{bones:9,essence:2}));
 const lost=campaignRunResolution({run:late,stage:10000,victory:false,frontier:true});
 assert.equal(lost.summary.headline,'Defeated on stage 10000. Cleared 2/3');
 assert.equal(lost.summary.totals.bones,17);
 assert.equal(lost.summary.totals.essence,2);
 assert.equal(lost.summary.campaignComplete,false);
});

test('auto-advance can cross a block end and can still stop inside a block',()=>{
 let early=campaignRunFromStage(1);
 for(let stage=1;stage<=4;stage++)early=clear(early,stage,{bones:stage});
 const paused=campaignRunResolution({run:early,stage:4,victory:true,frontier:true,autoAdvance:true,autoNext:null,reason:'Paused before the next Elite or boss.'});
 assert.equal(paused.modal,true);
 assert.equal(paused.chain,false);
 assert.equal(paused.summary.headline,'Paused after stage 4. Cleared 4/10');
 assert.equal(paused.summary.reason,'Paused before the next Elite or boss.');
 let run=campaignRunFromStage(1);
 for(let stage=1;stage<=10;stage++)run=clear(run,stage,{bones:1});
 const done=campaignRunResolution({run,stage:10,victory:true,frontier:true,autoAdvance:true,autoNext:11});
 assert.equal(done.modal,true);
 assert.equal(done.chain,false);
 assert.equal(done.autoNext,11);
 const replay=campaignRunResolution({run,stage:3,victory:true,frontier:false,autoAdvance:true,autoNext:null});
 assert.equal(replay.modal,true);
 assert.equal(replay.summary,null);
 assert.equal(replay.chain,false);
});
