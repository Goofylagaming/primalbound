import {id,opaque,shape,revision,integer,problem,text,DAY} from './community-rules.mjs';
import {decodeSave} from '../web/src/saveEncoding.js';
import {species} from '../web/src/game.js';
import {ITEMS,ORDERS,CAPACITY,UPGRADE_COSTS,RECIPES,ROUND_MS,MAX_ROUNDS,VAULT_STACK,freshLodge,freshExplorer,stats,add,amount,stackCount,stance,enemyHp,stepDungeon,rewardFor} from './shared-dungeon-rules.mjs';
const lodge=(tx,pack)=>tx.get('lodge',pack).then(x=>x||freshLodge());
const explorer=(tx,user)=>tx.get('expedition-explorer',user).then(x=>x||freshExplorer());
const putLodge=(tx,pack,l,now)=>{l.revision++;return tx.put('lodge',pack,l,'',pack,now);};
const putExplorer=(tx,user,e,now)=>{e.revision++;return tx.put('expedition-explorer',user,e,user,'',now);};
const putRun=(tx,r,now)=>tx.put('shared-dungeon',r.id,r,r.creator,r.packId,now);
const running=r=>r&&['lobby','active'].includes(r.status);
function spendPermission(m,l){if(m.role!=='owner'&&!l.stewards.includes(m.id))problem(403,'Only the owner or an explicitly appointed quartermaster may spend shared assets.');}
async function audit(tx,pack,user,action,detail,now){await tx.put('lodge-ledger',id(),{at:now,action,detail},user,pack,now);}
async function choices(tx,user){let s;try{s=decodeSave(await tx.saved(user));}catch{return [];}
 return (Array.isArray(s?.dinos)?s.dinos:[]).filter(d=>d?.owned===true&&!d.retired).flatMap(d=>{const def=species.find(s=>s.id===(d.speciesId||d.id));return def?[{id:d.id,name:typeof d.name==='string'?d.name.replace(/[<>\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,40):def.name,species:def.species,role:def.role==='Tank'?'guardian':def.role==='Support'?'support':def.role==='Scout'?'scout':'striker'}]:[];}).slice(0,192);
}
async function unlocked(tx,e){if(e.active&&running(await tx.get('shared-dungeon',e.active)))problem(409,'Finish or leave the prepared shared dungeon before changing this companion or equipment.');}
function runView(r,user,membership){if(!r)return null;return {id:r.id,revision:r.revision,status:r.status,route:r.route,room:Math.min(r.room+1,3),cleared:r.cleared,round:r.round,enemy:['Rootbound Hunter','Ironroot Sentinel','Heartwood Guardian'][Math.min(r.room,2)],enemyHp:r.enemyHp,nextAt:r.nextAt,expiresAt:r.expiresAt,stance:r.status==='active'?stance(r):null,log:r.log,settled:!!r.settled,leader:r.creator===user&&r.leaderMember===membership?.id,party:r.party.map(p=>({memberId:p.memberId,name:p.name,species:p.species,role:p.role,level:p.level,hp:p.hp,maxHp:p.maxHp,ready:p.ready,behaviour:p.behaviour,rations:p.supplies.rations,tonics:p.supplies.tonic,departed:p.departed,me:p.user===user,order:r.orders[p.memberId]||'auto'})),rewards:r.settled?r.reward:null};}
export async function lodgeView(service,tx,user){
 const e=await explorer(tx,user),m=await tx.get('member',user),pack=m?await tx.get('pack',m.packId):null,l=pack&&!pack.closed?await lodge(tx,pack.id):null;
 const own=e.active?await tx.get('shared-dungeon',e.active):null,shared=l?.active?await tx.get('shared-dungeon',l.active):null;
 const r=running(own)?own:running(shared)?shared:own||shared;
 const roster=[];if(l)for(const x of await tx.list('member',{group:pack.id,limit:25}))roster.push({id:x.id,name:await service.label(tx,x.user),role:x.role,me:x.user===user,quartermaster:l.stewards.includes(x.id)});
 return {serverTime:service.now(),accountId:user,items:ITEMS,recipes:RECIPES,upgradeCosts:UPGRADE_COSTS,choices:await choices(tx,user),explorer:{...e,...stats(e)},pack:l?{id:pack.id,name:pack.name,role:m.role,canSpend:m.role==='owner'||l.stewards.includes(m.id),...l,capacity:CAPACITY[l.storehouse],used:stackCount(l.items),roster,ledger:await tx.list('lodge-ledger',{group:pack.id,limit:30})}:null,run:runView(r,user,m)};
}
/** Terminal receipt and rewards commit in the SAME transaction; polling never pays twice. */
async function settle(tx,r,now){
 if(r.settled||running(r))return;
 const reward=rewardFor(r),l=await lodge(tx,r.packId);
 for(const p of r.party){const e=await explorer(tx,p.user);for(const key of ['ironroot','stone'])add(e.items,key,reward.personal[key]);e.xp+=reward.personal.xp;await putExplorer(tx,p.user,e,now);}
 l.credits+=reward.clan.credits;l.earned+=reward.clan.credits;
 for(const key of ['ironroot','stone']){const n=reward.clan[key],candidate={...l.items,[key]:l.items[key]+n};if(stackCount(candidate)<=CAPACITY[l.storehouse])add(l.items,key,n);else add(l.overflow,key,n);}
 r.reward=reward;r.settled=true;r.finishedAt=now;await putLodge(tx,r.packId,l,now);await putRun(tx,r,now);
 await audit(tx,r.packId,r.creator,'dungeon.settled',`${r.id}: ${r.status}, ${r.cleared}/3 checkpoints; ${reward.clan.credits} Clan Credits. Personal rewards kept by every committed participant.`,now);
}
async function catchUp(tx,r,now){
 if(r.status==='lobby'&&now>=r.expiresAt){r.status='cancelled';r.revision++;await putRun(tx,r,now);return r;}
 let count=0;while(r.status==='active'&&r.nextAt<=now&&count++<MAX_ROUNDS)r=stepDungeon(r);
 if(!running(r))await settle(tx,r,now);else if(count)await putRun(tx,r,now);return r;
}
/** Departures cannot steal rewards already committed by a ready participant. */
export async function detachSharedMember(tx,user,packId,now){
 const e=await explorer(tx,user),r=e.active?await tx.get('shared-dungeon',e.active):null;
 if(!running(r)||r.packId!==packId)return;
 if(r.status==='lobby'){r.party=r.party.filter(p=>p.user!==user);e.active=null;await putExplorer(tx,user,e,now);if(!r.party.length)r.status='cancelled';}
 else{const p=r.party.find(p=>p.user===user);if(p)p.departed=true;}
 r.revision++;await putRun(tx,r,now);
}
export async function requireNoSharedRun(tx,packId,now){const l=await lodge(tx,packId);if(!l.active)return;let r=await tx.get('shared-dungeon',l.active);if(r)r=await catchUp(tx,r,now);if(running(r))problem(409,'Finish or explicitly cancel the shared dungeon before dissolving the pack.');}
export async function lodgeAction(service,tx,user,action,p,now){
 if(action==='lodge.companion'){
  shape(p,['revision','sourceId']);const e=await explorer(tx,user);revision(p.revision,e.revision);await unlocked(tx,e);
  const c=(await choices(tx,user)).find(c=>c.id===p.sourceId);if(!c)problem(409,'Choose an owned, non-retired companion from your latest cloud save.');
  e.companion=c;await putExplorer(tx,user,e,now);return {message:'Expedition companion registered. Name and species retained; co-op power comes only from server-earned progression.'};
 }
 if(action==='dungeon.sync'){
  shape(p,['id']);let r=await tx.get('shared-dungeon',opaque(p.id));if(!r)problem(404,'Shared dungeon not found.');const m=await tx.get('member',user);
  if(!r.party.some(x=>x.user===user)&&m?.packId!==r.packId)problem(403,'This shared dungeon is private to its participants and pack.');
  r=await catchUp(tx,r,now);return {message:running(r)?'Elapsed shared rounds resolved.':'Shared dungeon settled; rewards cannot repeat.',status:r.status};
 }
 const {m,pack}=await service.member(tx,user),l=await lodge(tx,pack.id),e=await explorer(tx,user);
 if(action==='lodge.transfer'){
  shape(p,['revision','explorerRevision','item','quantity','direction']);revision(p.revision,l.revision);revision(p.explorerRevision,e.revision);const n=amount(p.quantity);
  if(!Object.hasOwn(ITEMS,p.item)||!['deposit','withdraw'].includes(p.direction))problem(400,'Choose a supported co-op item and transfer direction.');
  const source=p.direction==='deposit'?e.items:l.items,target=p.direction==='deposit'?l.items:e.items;
  if(p.direction==='withdraw'){
   if(!['rations','tonic'].includes(p.item))spendPermission(m,l);
   else if(m.role!=='owner'&&!l.stewards.includes(m.id)){
    const key=pack.id+':'+user+':'+Math.floor(now/DAY),used=await tx.get('lodge-withdrawal',key)||{count:0};if(used.count+n>4)problem(409,'Members can withdraw four common supplies per UTC day.');used.count+=n;await tx.put('lodge-withdrawal',key,used,user,pack.id,now);
   }
  }
  if(source[p.item]<n)problem(409,'Not enough verified items. No transfer occurred.');
  if(p.direction==='deposit'&&stackCount({...l.items,[p.item]:l.items[p.item]+n})>CAPACITY[l.storehouse])problem(409,'Vault is full. Keep your items or expand the Storehouse.');
  add(source,p.item,-n);add(target,p.item,n);await putExplorer(tx,user,e,now);await putLodge(tx,pack.id,l,now);await audit(tx,pack.id,user,'vault.'+p.direction,`${n} ${ITEMS[p.item]}`,now);return {message:'Verified items transferred once. Solo inventory and imported backups were not changed.'};
 }
 if(action==='lodge.upgrade'){
  shape(p,['revision','facility']);revision(p.revision,l.revision);spendPermission(m,l);if(!Object.hasOwn(UPGRADE_COSTS,p.facility))problem(400,'Unknown lodge facility.');
  const cost=UPGRADE_COSTS[p.facility][l[p.facility]];if(!cost)problem(409,'This facility is fully upgraded.');if(l.credits<cost.credits||l.items.ironroot<cost.ironroot)problem(409,'The treasury or vault cannot cover this upgrade.');
  l.credits-=cost.credits;add(l.items,'ironroot',-cost.ironroot);l[p.facility]++;await putLodge(tx,pack.id,l,now);await audit(tx,pack.id,user,'lodge.upgrade',`${p.facility} level ${l[p.facility]}: ${cost.credits} Credits, ${cost.ironroot} timber.`,now);return {message:'Lodge upgraded. Earned reputation and weekly scores were not spent.'};
 }
 if(action==='lodge.quartermaster'){
  shape(p,['revision','memberId','enabled']);revision(p.revision,l.revision);if(m.role!=='owner')problem(403,'Only the owner can appoint a quartermaster.');if(typeof p.enabled!=='boolean')problem(400,'Permission must be explicit.');
  const target=(await tx.list('member',{group:pack.id,limit:25})).find(x=>x.id===opaque(p.memberId));if(!target)problem(404,'Member not found.');
  l.stewards=l.stewards.filter(x=>x!==target.id);if(p.enabled)l.stewards.push(target.id);await putLodge(tx,pack.id,l,now);await audit(tx,pack.id,user,'lodge.permission',`Quartermaster ${p.enabled?'granted':'revoked'} for membership ${target.id.slice(0,6)}.`,now);return {message:'Shared spending permission updated. Invitation rank alone does not grant treasury access.'};
 }
 if(action==='lodge.overflow'){
  shape(p,['revision','item']);revision(p.revision,l.revision);if(!Object.hasOwn(ITEMS,p.item))problem(400,'Unknown item.');const n=l.overflow[p.item];if(!n)problem(409,'No overflow waiting.');
  if(stackCount({...l.items,[p.item]:l.items[p.item]+n})>CAPACITY[l.storehouse])problem(409,'Make enough space before collecting overflow.');
  add(l.items,p.item,n);l.overflow[p.item]=0;await putLodge(tx,pack.id,l,now);await audit(tx,pack.id,user,'vault.overflow',`${n} ${ITEMS[p.item]} recovered.`,now);return {message:'Protected overflow moved into the vault without loss.'};
 }
 if(action==='lodge.craft'){
  shape(p,['revision','explorerRevision','recipe','shared']);revision(p.revision,l.revision);revision(p.explorerRevision,e.revision);if(typeof p.shared!=='boolean'||!Object.hasOwn(RECIPES,p.recipe))problem(400,'Choose a supported recipe and ownership.');
  const recipe=RECIPES[p.recipe];if(!l.workshop)problem(409,'Build the Workshop first.');if(recipe.gear){if(p.shared)problem(400,'Equipment is personal and account-bound.');await unlocked(tx,e);if(e.gear[recipe.gear])problem(409,'You already own this equipment.');}
  if(p.shared)spendPermission(m,l);const stock=p.shared?l.items:e.items;for(const [k,n] of Object.entries(recipe.cost))if(stock[k]<n)problem(409,'Not enough materials.');
  for(const [k,n] of Object.entries(recipe.cost))add(stock,k,-n);if(recipe.gear)e.gear[recipe.gear]=true;else for(const [k,n] of Object.entries(recipe.output))add(stock,k,n);
  if(p.shared&&stackCount(l.items)>CAPACITY[l.storehouse])problem(409,'Crafting would exceed vault capacity.');await putExplorer(tx,user,e,now);await putLodge(tx,pack.id,l,now);await audit(tx,pack.id,user,'workshop.craft',`${recipe.name} for ${p.shared?'the pack':'personal ownership'}.`,now);return {message:'Recipe crafted once with the reviewed owner. No solo resources were used.'};
 }
 if(action==='dungeon.create'){
  shape(p,['route']);if(!['safe','dangerous'].includes(p.route))problem(400,'Choose a route.');await unlocked(tx,e);if(!e.companion)problem(409,'Register your expedition companion first.');
  if(l.active){const old=await tx.get('shared-dungeon',l.active);if(running(old))problem(409,'A shared dungeon is already prepared.');}
  await service.quota(tx,'lodge:'+pack.id,'shared-dungeon',6);const run={version:1,id:id(),packId:pack.id,creator:user,leaderMember:m.id,route:p.route,seed:id(),revision:1,status:'lobby',party:[],room:0,cleared:0,round:0,enemyHp:0,orders:{},log:[],nextAt:0,expiresAt:now+30*60000,createdAt:now,settled:false};
  run.party.push(participant(user,m,e));e.active=run.id;l.active=run.id;await putExplorer(tx,user,e,now);await putLodge(tx,pack.id,l,now);await putRun(tx,run,now);return {message:'Shared dungeon prepared. Two or three members must join and approve their own supplies.',runId:run.id};
 }
 if(action.startsWith('dungeon.')){
  const fields={join:['id','revision'],ready:['id','revision','behaviour','rations','tonic'],start:['id','revision'],order:['id','revision','order'],cancel:['id','revision'],leave:['id','revision']}[action.slice(8)];if(!fields)problem(404,'Unknown dungeon action.');shape(p,fields);
  const r=await tx.get('shared-dungeon',opaque(p.id));if(!r||r.packId!==pack.id)problem(404,'Shared dungeon not found.');revision(p.revision,r.revision);
  const mine=r.party.find(x=>x.user===user&&x.memberId===m.id&&!x.departed);
  if(action==='dungeon.join'){
   if(r.status!=='lobby'||now>=r.expiresAt||r.party.length>=3||r.party.some(x=>x.user===user))problem(409,'This party cannot accept another companion.');await unlocked(tx,e);if(!e.companion)problem(409,'Register a companion first.');r.party.push(participant(user,m,e));e.active=r.id;await putExplorer(tx,user,e,now);
  }else if(action==='dungeon.ready'){
   if(!mine||r.status!=='lobby'||now>=r.expiresAt)problem(409,'Join the active lobby first.');if(!['balanced','guardian','scout','support'].includes(p.behaviour))problem(400,'Choose a supported automatic behaviour.');integer(p.rations,0,2);integer(p.tonic,0,2);
   if(e.items.rations<p.rations||e.items.tonic<p.tonic)problem(409,'You do not have the selected personal provisions.');mine.behaviour=p.behaviour;mine.supplies={rations:p.rations,tonic:p.tonic};mine.ready=true;
  }else if(action==='dungeon.start'){
   if(!(r.creator===user&&r.leaderMember===m.id)&&m.role!=='owner'&&m.role!=='officer')problem(403,'The party leader or a pack officer must start.');
   if(r.status!=='lobby'||now>=r.expiresAt||r.party.length<2||r.party.some(x=>!x.ready))problem(409,'Two or three joined companions must explicitly be ready.');
   for(const x of r.party){const current=await tx.get('member',x.user);if(current?.packId!==pack.id||current.id!==x.memberId)problem(409,'Party membership changed.');const owned=await explorer(tx,x.user);if(owned.active!==r.id)problem(409,'Companion reservation changed.');for(const [k,n] of Object.entries(x.supplies)){if(owned.items[k]<n)problem(409,'A player no longer has the approved supplies. Nobody was charged.');add(owned.items,k,-n);}await putExplorer(tx,x.user,owned,now);x.maxHp+=x.supplies.rations*15;x.hp=x.maxHp;x.tonics=x.supplies.tonic;}
   r.status='active';r.startedAt=now;r.nextAt=now+ROUND_MS;r.expiresAt=now+MAX_ROUNDS*ROUND_MS;r.enemyHp=enemyHp(r);
  }else if(action==='dungeon.order'){
   if(!mine||r.status!=='active'||now>=r.nextAt)problem(409,'This round closed or your participation changed. Refresh the elapsed rounds.');if(!ORDERS.includes(p.order))problem(400,'Unknown tactical order.');r.orders[m.id]=p.order;
  }else if(action==='dungeon.leave'){
   if(!mine||r.status!=='lobby')problem(409,'After departure, the committed companion continues with approved offline behaviour.');r.party=r.party.filter(x=>x.user!==user);e.active=null;await putExplorer(tx,user,e,now);if(!r.party.length)r.status='cancelled';
  }else{
   if(!(r.creator===user&&r.leaderMember===m.id)&&m.role!=='owner')problem(403,'Only the party leader or owner may cancel.');if(!running(r))problem(409,'This run already ended.');if(r.status==='active')problem(409,'A dispatched run cannot be cancelled by someone else. Approved offline orders finish it automatically.');r.status='cancelled';
  }
  r.revision++;await putRun(tx,r,now);return {message:r.status==='active'?'Shared dungeon updated. Offline orders apply at the server deadline.':'Party preparation updated; supplies are spent only when all ready members depart.'};
 }
 problem(404,'Unknown lodge action.');
}
function participant(user,m,e){const s=stats(e);return {user,memberId:m.id,name:e.companion.name,species:e.companion.species,role:e.companion.role,...s,hp:s.maxHp,ready:false,behaviour:'balanced',supplies:{rations:0,tonic:0},tonics:0,departed:false};}
