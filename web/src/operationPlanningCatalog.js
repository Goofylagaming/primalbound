/** Canonical read-only route and research catalog shared with preparation views. */
export const OPERATION_TYPES=[
 {id:"survey",name:"Survey",nodes:3,modifier:1,reward:1,description:"Map a region and recover evidence."},
 {id:"hunt",name:"Hunt",nodes:3,modifier:1.08,reward:1.12,description:"Track dangerous wildlife for a richer haul."},
 {id:"recover",name:"Recover",nodes:3,modifier:.94,reward:.96,description:"Search old sites for fossils and lost supplies."},
 {id:"escort",name:"Escort",nodes:3,modifier:1.04,reward:1.08,description:"Protect a field team through hostile ground."},
 {id:"explore",name:"Explore",nodes:3,modifier:1,reward:1.02,description:"Follow signs of unfamiliar species."},
 {id:"camp-expedition",name:"Survey Camp Expedition",nodes:2,modifier:1.08,reward:1.12,description:"Follow a surveyed trail through two local encounters and return with fossils and regional standing."},
 {id:"deep-route",name:"Deep Route",nodes:5,modifier:1.18,reward:1.28,description:"Push farther with a prepared crew."},
 {id:"ancient-trail",name:"Ancient Trail",nodes:5,modifier:1.28,reward:1.42,description:"Follow a fossil trail to a regional Trail Warden."}
];

export const OPERATION_MODIFIERS=[
 {id:"none",name:"Clear weather",power:1,reward:1,herbs:0,stones:0},
 {id:"scarce-recovery",name:"Scarce Recovery",power:1.06,reward:.92,herbs:0,stones:0},
 {id:"guardian-presence",name:"Guardian Presence",power:1.16,reward:1.12,herbs:0,stones:1},
 {id:"predator-density",name:"Predator Density",power:1.12,reward:1.1,herbs:0,stones:0},
 {id:"harsh-weather",name:"Harsh Weather",power:1.1,reward:1.06,herbs:1,stones:0},
 {id:"limited-supplies",name:"Limited Supplies",power:1.08,reward:1.16,herbs:0,stones:0},
 {id:"mutant-activity",name:"Mutant Activity",power:1.18,reward:1.18,herbs:1,stones:0},
 {id:"prime-territory",name:"Prime Territory",power:1.22,reward:1.24,herbs:1,stones:1}
];

export const RESEARCH_BRANCHES=[
 {id:"biology",name:"Biology",costs:[5,12,24],description:"Improves fossil analysis and opens rare specimen finds."},
 {id:"logistics",name:"Logistics",costs:[5,12,24],description:"Unlocks five-node Deep Routes and better field planning."},
 {id:"craftsmanship",name:"Craftsmanship",costs:[5,12,24],description:"Unlocks prepared kits and safer recovery operations."},
 {id:"guardian-studies",name:"Guardian Studies",costs:[5,12,24],description:"Reveals Guardian Presence routes and their extra cargo."},
 {id:"ancient-studies",name:"Ancient Studies",costs:[8,18,36],description:"Unlocks Ancient Trail operations and the first Ancient Hunt."}
];
