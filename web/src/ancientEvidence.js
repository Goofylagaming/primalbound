import {ANCIENT_HUNTS} from './ancientHuntCatalog.js';
import {freshAncientHunts} from './ancientHuntState.js';
/** Credit only a fully extracted regional survey or trail; old history stays untouched. */
export function ancientEvidenceAfterExtraction(save,op){
 if(!op||save.operations?.active?.id!==op.id||op.status!=='ready'||op.nodeStarted||op.nodes?.length!==op.cleared||op.cargo?.length!==op.cleared)return save.ancientHunts||freshAncientHunts();
 const id=ANCIENT_HUNTS.find(h=>h.biomeId===op.biomeId)?.id;if(!id||!['survey','recover','ancient-trail'].includes(op.typeId))return save.ancientHunts||freshAncientHunts();
 if(op.nodes.length!==(op.typeId==='ancient-trail'?5:3))return save.ancientHunts||freshAncientHunts();
 const state=save.ancientHunts||freshAncientHunts(),record=state.records?.[id]||{surveyed:false,trails:0,analyzed:false,attempts:0,clears:0};
 const updated=op.typeId==='ancient-trail'?{...record,trails:Math.min(1000000,record.trails+1)}:{...record,surveyed:true};
 return {...state,records:{...state.records,[id]:updated}};
}
