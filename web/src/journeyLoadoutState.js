import {normalizeJourneyLimits} from './journeyAutomationState.js';
const percent=value=>Number.isInteger(value)&&value>=1&&value<=100?value:0;
export function normalizeJourneyLoadout(value){
 if(!Array.isArray(value?.members)||value.members.length<1||value.members.length>3||new Set(value.members).size!==value.members.length||!value.members.every(id=>typeof id==='string'&&id.length>0&&id.length<=100))return null;
 return {...normalizeJourneyLimits(value),members:[...value.members],guardianStop:value.guardianStop===true,tierStop:value.tierStop===true,storageStop:value.storageStop===true,staminaStop:percent(value.staminaStop),healthStop:percent(value.healthStop),autoMode:value.autoMode==='continuous'?'continuous':'cautious',autoAdvance:value.autoAdvance!==false};
}
