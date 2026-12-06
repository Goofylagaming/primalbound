/** Mission cargo tradeoffs. These choices share the existing behaviour slot. */
export const FIELD_SPECIALISATIONS=['herbalist','excavator','quartermaster'];
export const specialisationSchema=choice=>FIELD_SPECIALISATIONS.includes(choice)?28:27;
export const validFieldRoles=(roles,members)=>Array.isArray(roles)&&roles.length===members.length&&roles.some(Boolean)&&roles.every(r=>r===null||FIELD_SPECIALISATIONS.includes(r));
