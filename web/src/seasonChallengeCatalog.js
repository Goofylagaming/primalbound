import {SEASON_CHALLENGE_TARGETS} from './seasonChallengeState.js';

/** Reward presentation belongs to the on-demand discovery board. */
export const SEASON_CHALLENGE_RULES=Object.freeze([
 {cadence:'daily',name:'Daily discoveries',target:SEASON_CHALLENGE_TARGETS.daily,reward:Object.freeze({bones:300,herbs:3})},
 {cadence:'weekly',name:'Weekly discoveries',target:SEASON_CHALLENGE_TARGETS.weekly,reward:Object.freeze({bones:1200,essence:3,shards:2})}
].map(Object.freeze));
