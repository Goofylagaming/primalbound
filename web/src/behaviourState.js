export const BEHAVIOURS=['instinctive','bold','watchful','nurturing','sentinel','finisher','triage','herbalist','excavator','quartermaster'];
export function savedBehaviour(dino){
 if(dino.behaviour===undefined)return {};
 if(!BEHAVIOURS.includes(dino.behaviour))throw Error('Invalid companion behaviour. The original save was kept.');
 return dino.behaviour==='instinctive'?{}:{behaviour:dino.behaviour};
}
