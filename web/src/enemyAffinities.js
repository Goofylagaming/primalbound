const affinities={
 "iron-carapace":{weakness:"Poison",resistance:"Bleed"},
 "venom-flood":{weakness:"Bleed",resistance:"Poison"},
 "frost-howl":{weakness:"Poison",resistance:"Bleed"},
};

export function enemyAffinity(encounter){
 if(encounter.riftGuardian)return encounter.riftGuardian;
 return Object.hasOwn(affinities,encounter.mutation?.special)?affinities[encounter.mutation.special]:null;
}

export function statusAffinityMultiplier(affinity,status){
 if(affinity?.weakness===status)return 1.5;
 if(affinity?.resistance===status)return .5;
 return 1;
}
