import {CAMPAIGN_STAGES,biomes,campaignPosition} from './game.js';

/** Expedition trail groups are 10 global stages. The run lives on the battle, never in the save. */
export const TRAIL_BLOCK_SIZE=10;

const whole=n=>Number.isFinite(n)?Math.max(0,Math.floor(n)):0;

export function campaignBlock(global){
 const stage=Math.min(CAMPAIGN_STAGES,Math.max(1,Math.floor(Number(global))||1));
 const start=Math.floor((stage-1)/TRAIL_BLOCK_SIZE)*TRAIL_BLOCK_SIZE+1;
 const end=Math.min(CAMPAIGN_STAGES,start+TRAIL_BLOCK_SIZE-1);
 const first=campaignPosition(start),last=campaignPosition(end);
 return {stage,start,end,index:stage-start+1,size:end-start+1,
  biomeName:biomes[first.biome].name,levelStart:first.level,levelEnd:last.level};
}

export function campaignRunFromStage(global){
 const block=campaignBlock(global);
 return {start:block.stage,blockStart:block.start,blockEnd:block.end,entries:[]};
}

export function campaignRunForBattle(existing,global){
 const block=campaignBlock(global);
 if(!existing||existing.blockStart!==block.start||existing.blockEnd!==block.end||!Number.isInteger(existing.start)||existing.start<block.start||existing.start>block.end)return campaignRunFromStage(global);
 return {start:existing.start,blockStart:block.start,blockEnd:block.end,entries:Array.isArray(existing.entries)?existing.entries.filter(entry=>entry&&Number.isInteger(entry.global)&&entry.global>=existing.start&&entry.global<=block.end):[]};
}

function addLoot(list,baseId,count){
 if(typeof baseId!=='string'||!baseId||count<1)return;
 const found=list.find(item=>item.baseId===baseId);
 if(found)found.count+=count;
 else list.push({baseId,count});
}

/** Display receipt. Amounts mirror awardCampaignVictory; nothing here is paid again. */
export function campaignStageReceipt(encounter,{firstClear=false,spotlightBones=0,drops=[],dna=0}={}){
 const bonus=firstClear&&encounter?.firstClear?encounter.firstClear:{bones:0,essence:0,shards:0};
 const loot=[];
 for(const drop of drops||[])addLoot(loot,drop?.baseId,1);
 return {global:encounter.global,bones:whole(encounter.reward)+whole(bonus.bones)+whole(spotlightBones),
  essence:whole(encounter.essence)+whole(bonus.essence),shards:whole(encounter.shards)+whole(bonus.shards),dna:whole(dna),loot};
}

export function appendClear(run,receipt){
 if(!receipt||!Number.isInteger(receipt.global)||run.entries.some(entry=>entry.global===receipt.global))return run;
 return {...run,entries:[...run.entries,receipt]};
}

export function aggregateRun(entries){
 const totals={bones:0,essence:0,shards:0,dna:0,loot:[]};
 for(const entry of entries||[]){
  totals.bones+=whole(entry?.bones);
  totals.essence+=whole(entry?.essence);
  totals.shards+=whole(entry?.shards);
  totals.dna+=whole(entry?.dna);
  for(const item of entry?.loot||[])addLoot(totals.loot,item?.baseId,whole(item?.count)||1);
 }
 return totals;
}

function summaryView(run,{outcome,stage,reason=null}){
 const block=campaignBlock(run.blockStart);
 const length=run.blockEnd-run.start+1,cleared=run.entries.length;
 const headline=outcome==='defeat'?`Defeated on stage ${stage}. Cleared ${cleared}/${length}`
  :outcome==='paused'?`Paused after stage ${stage}. Cleared ${cleared}/${length}`
  :`Cleared ${cleared}/${length}`;
 return {outcome,title:outcome==='defeat'?'DEFEAT':outcome==='paused'?'TRAIL PAUSED':'VICTORY',
  trail:'Expedition trail',levels:`LV ${block.levelStart}–${block.levelEnd}`,biome:block.biomeName,
  runStages:`${run.start}–${run.blockEnd}`,headline,reason,campaignComplete:outcome==='victory'&&stage>=CAMPAIGN_STAGES,
  stagesCleared:cleared,runLength:length,totals:aggregateRun(run.entries)};
}

/**
 * Frontier clears chain through the current 10-stage trail with no victory modal.
 * The modal appears once, on the last stage of that run, or when the run stops.
 */
export function campaignRunResolution({run,stage,victory,frontier,autoAdvance=false,autoNext=null,reason=null}){
 if(!victory){
  if(!frontier)return {modal:true,chain:false,chainIndex:null,toast:null,summary:null,autoNext:null,replay:true};
  return {modal:true,chain:false,chainIndex:null,toast:null,summary:summaryView(run,{outcome:'defeat',stage}),autoNext:null,replay:false};
 }
 if(!frontier)return {modal:true,chain:false,chainIndex:null,toast:null,summary:null,autoNext:null,replay:true};
 const next=stage+1,atEnd=stage>=run.blockEnd,autoAllows=!autoAdvance||autoNext===next;
 if(!atEnd&&next<=run.blockEnd&&autoAllows){
  const block=campaignBlock(stage);
  return {modal:false,chain:true,chainIndex:next,toast:`Stage ${block.index}/${block.size} cleared`,
   summary:summaryView(run,{outcome:'paused',stage}),autoNext:next,replay:false};
 }
 if(!atEnd)return {modal:true,chain:false,chainIndex:null,toast:null,summary:summaryView(run,{outcome:'paused',stage,reason}),autoNext:null,replay:false};
 const follow=autoAdvance&&autoNext===next&&next<=CAMPAIGN_STAGES?next:null;
 return {modal:true,chain:false,chainIndex:null,toast:null,summary:summaryView(run,{outcome:'victory',stage}),autoNext:follow,replay:false};
}
