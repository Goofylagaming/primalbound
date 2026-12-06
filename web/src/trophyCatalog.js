/** Read-only exhibits backed by existing campaign, collection and individual ledgers. */
import {biomes,speciesForDino,EXPEDITION_TIERS} from './game.js';
import {DUNGEONS} from './dungeonCatalog.js';
import {ANCIENT_HUNTS} from './ancientHuntCatalog.js';
import {PRIME_TRIALS} from './primeTrials.js';
import {PRIME_FRONTIER_HUNTS} from './primeFrontier.js';
import {CHALLENGE_EXPEDITIONS} from './expeditionOperations.js';
import {ACCOLADES,earnedAccolades} from './companionChronicle.js';
export const TROPHY_CATEGORIES=Object.freeze([
 {id:'campaign',name:'Campaign banners',icon:'banner'},
 {id:'dungeons',name:'Dungeon seals',icon:'shield'},
 {id:'titans',name:'Titan sigils',icon:'sword'},
 {id:'ancients',name:'Ancient crests',icon:'crest'},
 {id:'trials',name:'Prime Trials',icon:'crown'},
 {id:'frontier',name:'Frontier marks',icon:'compass'},
 {id:'challenges',name:'Challenge medals',icon:'medal'},
 {id:'companions',name:'Companion honours',icon:'pack'}
]);
const deeds={campaign:['campaign victory','campaign victories'],guardians:['fought Guardian victory','fought Guardian victories'],sweeps:['sweep victory','sweep victories'],missions:['collected mission','collected missions'],routes:['fully extracted route','fully extracted routes'],dungeons:['collected dungeon victory','collected dungeon victories'],ancients:['collected Ancient victory','collected Ancient victories'],trials:['Prime Trial victory','Prime Trial victories'],frontier:['Frontier Hunt victory','Frontier Hunt victories'],titans:['Titan victory','Titan victories']};
const count=value=>Number.isSafeInteger(value)&&value>0?Math.min(value,1000000):0;
export function trophyCatalog(save){
 const rows=[],add=(id,title,category,wins,requirement,destination,details=[])=>rows.push({id,title,category,count:wins,earned:wins>0,requirement,destination,details});
 for(let tier=1;tier<=10;tier++)add('campaign:tier-'+tier,EXPEDITION_TIERS[tier-1].title+' Banner','campaign',Number.isSafeInteger(save.stage)&&save.stage>tier*1000?1:0,'Clear campaign stage '+(tier*1000).toLocaleString('en-AU')+'.',{tab:'world',stage:tier*1000},['Campaign Tier '+tier+' completion display']);
 for(const dungeon of DUNGEONS)add('dungeon:'+dungeon.id,dungeon.name+' Seal','dungeons',count(save.dungeons?.clears?.[dungeon.id]),'Clear all five floors of '+dungeon.name+' and collect the completed run.',{tab:'dungeons'},['Entry unlocks at stage '+dungeon.minStage.toLocaleString('en-AU')]);
 for(const biome of biomes)add('titan:'+biome.id,biome.name+' Titan Sigil','titans',count(save.titans?.clears?.[biome.id]),'Defeat the Titan in '+biome.name+'.',{tab:'hunts'},[biome.name]);
 for(const hunt of ANCIENT_HUNTS)add('ancient:'+hunt.id,hunt.trophy,'ancients',count(save.ancientHunts?.records?.[hunt.id]?.clears),'Defeat '+hunt.name+' and collect the victory.',{tab:'operations',view:'ancients',huntId:hunt.id},[hunt.name]);
 for(const trial of PRIME_TRIALS)add('trial:'+trial.id,trial.name,'trials',count(save.primeTrials?.clears?.[trial.id]),'Win '+trial.name+'.',{tab:'forge'},['Prime Trial rank '+trial.rank]);
 for(const [index,hunt] of PRIME_FRONTIER_HUNTS.entries())add('frontier:'+hunt.id,hunt.name,'frontier',Number.isSafeInteger(save.primeFrontier)&&save.primeFrontier>=0&&save.primeFrontier<=31&&(save.primeFrontier&(1<<index))?1:0,'Win '+hunt.name+'.',{tab:'forge'},['Prime Frontier rank '+hunt.rank]);
 for(const challenge of CHALLENGE_EXPEDITIONS)add('challenge:'+challenge.id,challenge.medal,'challenges',save.challengeExpeditions?.records?.[challenge.id]?.cleared===true?1:0,'Complete and fully extract '+challenge.name+'.',{tab:'operations',view:'challenges'},[challenge.name,challenge.rule]);
 const owned=(Array.isArray(save.dinos)?save.dinos:[]).filter(d=>d?.owned&&typeof d.id==='string'&&speciesForDino(d));
 for(const accolade of ACCOLADES){
  const members=owned.filter(d=>earnedAccolades(save.companionChronicle?.records?.[d.id]).some(a=>a.id===accolade.id));
  add('accolade:'+accolade.id,accolade.name,'companions',members.length,'One companion must record '+accolade.at+' '+deeds[accolade.kind][accolade.at===1?0:1]+'.',members.length?{tab:'roster',profileId:members[0].id}:{tab:'roster'},[...members.slice(0,3).map(d=>d.name||speciesForDino(d)?.name||'Companion'),...(members.length>3?[(members.length-3)+' more companions']:[])]);
 }
 return rows;
}
