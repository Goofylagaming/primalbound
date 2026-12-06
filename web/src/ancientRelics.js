/** Blueprint-crafted natural Ancient relics. Never part of random loot pools. */
export const ANCIENT_RELICS=Object.freeze([
 ['moss','moss-crowned-colossus','Mossguard Sigil',1000,2,'Every fourth turn: heal a wounded living ally for 2.5% wearer maximum Health.'],
 ['ash','ashmaw','Ashen Heart',2500,3,'Deal 8% more damage during Guardian warnings.'],
 ['tidal','drowned-monarch','Monarch Pearl',4500,5,'Take 10% less retaliation damage while below 40% Health.'],
 ['storm','pale-thunderer','Stormcall Charm',6500,7,'Reveal Guardian warnings one round early.'],
 ['rift','riftback-sovereign','Riftback Compass',9000,10,'Centre: anchor Riftback pulses; deal 6% more damage to enraged bosses.']
].map(([effect,ancientId,name,unlock,tier,description])=>{const scale=Math.round(220*Math.pow(1.75,tier-2));return Object.freeze({id:'ancient-'+effect+'-relic',ancientId,name,slot:'relic',rarity:'Legendary',attack:Math.round(scale*.45),hp:Math.round(scale*1.15),unlock,icon:'✦',ancientEffect:effect,description});}));
export const ANCIENT_RELIC_RECIPES=ANCIENT_RELICS.map((gear,index)=>({id:gear.id+'-kit',name:gear.name,ancientId:gear.ancientId,level:20+index*5,stage:gear.unlock,seconds:360+index*60,xp:260+index*60,cost:{bones:12000*(index+1),herbs:60+index*20,stones:80+index*40,insight:3+index},gear:gear.id,description:'Hunt blueprint. '+gear.description}));
