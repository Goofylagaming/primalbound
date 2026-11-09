import {encounters} from './game.js';
import {formationOrder} from './packPresets.js';
import {createBattle} from './combatV2.js';

const fail=reason=>({ok:false,reason});
export const COMBAT_PROFILE_BASIS='campaign-combat-start';
export const COMBAT_PROFILE_NOTICE='Starting stats are not predicted damage or a win chance. Conditional abilities, critical hits, incoming damage and temporary run effects are shown separately or excluded.';

/**
 * Read-only W61 build-analysis foundation. Uses the live combat constructor,
 * never an independent power formula; never advances a battle or changes a save.
 * It describes the current campaign setup, not a frozen Rift/expedition snapshot.
 */
export function inspectCombatBuild(save,requested){
 if(!save||!Array.isArray(save.dinos)||!Number.isSafeInteger(save.stage)||save.stage<1)return fail('Load a valid game save before inspecting a combat build.');
 const crew=requested===undefined?formationOrder(save):requested;
 if(!Array.isArray(crew)||crew.length<1||crew.length>3||new Set(crew).size!==crew.length||!crew.every(id=>typeof id==='string'&&id.length>0&&id.length<=100))return fail('Choose one to three different companions in formation order.');
 const owned=new Map(save.dinos.filter(d=>d?.owned===true).map(d=>[d.id,d]));
 if(!crew.every(id=>owned.has(id)))return fail('Every inspected companion must still be owned.');
 const encounter=encounters[Math.min(encounters.length,save.stage)-1];
 try{
  const battle=createBattle(encounter,crew.map(id=>owned.get(id)),save);
  if(battle.units.length!==crew.length||battle.units.some(unit=>!Number.isFinite(unit.attack)||unit.attack<1||!Number.isFinite(unit.max)||unit.max<1))return fail('This build has invalid combat stats. No game state was changed.');
  const units=battle.units.map(unit=>({
   id:unit.id,name:unit.name,speciesId:unit.speciesId,role:unit.role,position:unit.position,
   ability:unit.ability,skill:unit.skill,behaviour:unit.behaviour||'instinctive',
   startingAttack:unit.attack,startingHealth:unit.max,
   positionBonus:unit.positionBonus?structuredClone(unit.positionBonus):null,
   equipmentSets:structuredClone(unit.setBonus?.sets||[])
  }));
  return {ok:true,profile:{
   version:1,basis:COMBAT_PROFILE_BASIS,notice:COMBAT_PROFILE_NOTICE,stage:save.stage,
   formation:[...crew],startingAttack:units.reduce((total,unit)=>total+unit.startingAttack,0),
   startingHealth:battle.heroMax,units,
   synergies:structuredClone(battle.synergies),
   formationSynergy:battle.formationSynergy?structuredClone(battle.formationSynergy):null
  }};
 }catch(error){return fail(error instanceof Error?error.message:'Unable to inspect this combat build. No game state was changed.');}
}

/** Compare two already validated setups without applying either one. */
export function compareCombatBuilds(beforeSave,afterSave){
 const before=inspectCombatBuild(beforeSave);if(!before.ok)return {ok:false,side:'before',reason:before.reason};
 const after=inspectCombatBuild(afterSave);if(!after.ok)return {ok:false,side:'after',reason:after.reason};
 return {ok:true,before:before.profile,after:after.profile,delta:{
  startingAttack:after.profile.startingAttack-before.profile.startingAttack,
  startingHealth:after.profile.startingHealth-before.profile.startingHealth
 }};
}
