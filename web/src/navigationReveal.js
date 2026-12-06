/** Late-game activities stay tucked away until the player has pushed past the opening stages. */
export const EARLY_HIDDEN=['rift','forge','genetics','mutations','talents','profile','community'];
export const EARLY_STAGE=6;
export function navigationHidden(save,tab,showAll){
 return showAll||(save.stage||1)>=EARLY_STAGE?[]:EARLY_HIDDEN.filter(id=>id!==tab);
}
