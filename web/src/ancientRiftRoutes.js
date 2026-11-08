const ROUTES=['battle','elite','rest','fossil','event'];
export const RIFT_PERKS=['fury','ward','renewal'];
export const RIFT_TITLES=[
 {depth:5,title:'Rift Delver'},
 {depth:15,title:'Rift Vanguard'},
 {depth:30,title:'Rift Legend'},
];

function mix(seed,depth){
 let value=(seed^Math.imul(depth,0x9e3779b1))>>>0;
 value=Math.imul(value^(value>>>16),0x21f0aaad);
 return (value^(value>>>15))>>>0;
}

export function riftRoutes(seed,depth){
 const next=depth+1;
 if(next%5===0)return ['guardian'];
 const roll=mix(seed,next);
 const first=roll%ROUTES.length;
 return [ROUTES[first],ROUTES[(first+1+((roll>>>8)%(ROUTES.length-1)))%ROUTES.length]];
}

export function riftThreat(depth,route){
 const multiplier=route==='guardian'?1.35:route==='elite'?1.18:1;
 const deepScaling=1+Math.max(0,depth-250)/250;
 return 1.06**Math.min(depth,250)*deepScaling*multiplier;
}
