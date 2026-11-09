/** Optional W65 progress. Normal campaign saves need no new fields or migration. */
export const DIFFICULTY_LADDER_STAGES=10000;
export function readDifficultyLadder(value,frontier){
 if(value===undefined)return {version:1,veteran:0,apex:0};
 if(!value||Array.isArray(value)||value.version!==1||
    !Number.isSafeInteger(value.veteran)||!Number.isSafeInteger(value.apex)||
    value.apex<0||value.veteran<value.apex||value.veteran>DIFFICULTY_LADDER_STAGES||
    !Number.isSafeInteger(frontier)||frontier<1||value.veteran>frontier-1)
  throw Error('Difficulty Ladder progress is invalid or unsupported. The original save was kept.');
 return {version:1,veteran:value.veteran,apex:value.apex};
}
