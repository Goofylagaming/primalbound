import {lodgeAction,lodgeView,detachSharedMember,requireNoSharedRun} from './shared-dungeon-service.mjs';
import {COMMUNITY_LIMITS as LIMITS,DAY,WEEK,OBJECTIVES,MISSIONS,problem,id,digest,weekAt,weekStart,shape,integer,text,opaque,revision,showcaseOptions,profileSnapshot,newAttempt,resolveTurn,attemptView} from './community-rules.mjs';
const FIELDS=['displayName','milestones','collection','builds'];
const canManage=m=>m&&['owner','officer'].includes(m.role);
const memberKey=(pack,user)=>digest(pack+':'+user);
const invitationsAllowed=p=>!p?.hidden&&(typeof p?.allowInvites==='boolean'?p.allowInvites:Boolean(p&&p.visibility!=='private'));
const privateProfile=()=>({revision:0,visibility:'private',fields:[],displayName:'',bio:'',snapshot:{},shareId:null,inviteCode:null,hidden:false});
export class CommunityService {
 constructor(store,{now=Date.now,moderators=[]}={}){this.store=store;this.now=now;this.moderators=new Set(moderators);}
 async actor(user){if(!user||typeof user.id!=='string'||!user.id)problem(401,'Sign in to your Primalbound account first.');return user.id;}
 async blocked(tx,a,b){return a&&b&&Boolean(await tx.get('block',memberKey(a,b))||await tx.get('block',memberKey(b,a)));}
 async profileByLink(tx,link){const record=await tx.get('profile-link',opaque(link));return record?tx.get('profile',record.user):null;}
 async invitationCurrent(tx,i){const p=await tx.get('profile',i.target);return invitationsAllowed(p)&&(i.inviteEpoch||0)===(p?.inviteEpoch||0);}
 async label(tx,user){const p=await tx.get('profile',user);return p&&!p.hidden&&p.visibility!=='private'&&p.fields.includes('displayName')?p.displayName:'Private explorer';}
 async member(tx,user,manager=false){
  const m=await tx.get('member',user);if(!m)problem(403,'Join a pack first.');
  const pack=await tx.get('pack',m.packId);if(!pack||pack.closed)problem(404,'Pack not found.');
  if(manager&&!canManage(m))problem(403,'Only the pack owner or an officer can do that.');return {m,pack};
 }
 async publicProfile(tx,p,viewer){
  if(!p||p.visibility==='private'||p.hidden||await this.blocked(tx,viewer,p.user))return null;
  const honours=(await tx.get('honours',p.user))?.items||[];
  return {id:p.shareId,displayName:p.fields.includes('displayName')?p.displayName:'Explorer '+p.shareId.slice(0,6),bio:p.bio,snapshot:p.snapshot,soloStats:'Player-save showcase; not verified competitive progress',honours:p.fields.includes('milestones')?honours.map(h=>({title:h.title,key:h.key})):[]};
 }
 packSummary(p){return {id:p.id,name:p.name,tag:p.tag,description:p.description,listed:p.listed,members:p.members,restricted:!!p.restricted};}
 async packView(tx,user){
  const own=await tx.get('member',user);if(!own)return null;const p=await tx.get('pack',own.packId);if(!p||p.closed)return null;
  const members=[];for(const m of await tx.list('member',{group:p.id,limit:25}))members.push({id:m.id,name:await this.label(tx,m.user),role:m.role,me:m.user===user,joinedAt:m.joinedAt});
  const invites=[];if(canManage(own))for(const i of await tx.list('invite',{group:p.id,limit:50}))if(i.status==='pending'&&i.expiresAt>this.now()&&await this.invitationCurrent(tx,i))invites.push({id:i.id,name:await this.label(tx,i.target),expiresAt:i.expiresAt});
  const runs=[];for(const r of await tx.list('run',{group:p.id,limit:8}))runs.push(await this.runView(tx,r,user));
  const weeks=(await tx.list('week',{group:p.id,limit:12})).map(w=>({week:w.week,startsAt:weekStart(w.week),assignments:w.assignments,expeditions:w.expeditions,explorers:w.people.length,score:w.score,claims:w.claims,objectives:OBJECTIVES}));
  return {...this.packSummary(p),revision:p.revision,role:own.role,roster:members,invites,runs,weeks,badges:p.badges||[]};
 }
 async runView(tx,r,user){
  const attempts=(await tx.list('attempt',{owner:user,limit:100})).filter(a=>a.runId===r.id);
  const latest=attempts.find(a=>a.status==='active'&&a.expiresAt>this.now())||attempts[0]||null;
  const currentMember=await tx.get('member',user);
  const contributions=[];for(const [u,n] of Object.entries(r.counts))contributions.push({name:await this.label(tx,u),count:n});
  return {id:r.id,name:MISSIONS.find(m=>m.id===r.mission).name,status:r.status,revision:r.revision,expiresAt:r.expiresAt,createdAt:r.createdAt,completedAt:r.completedAt||null,target:4,distinctTarget:2,total:Object.values(r.counts).reduce((a,b)=>a+b,0),distinct:Object.keys(r.counts).length,ownCredits:r.counts[user]||0,eligible:r.roster.includes(user)&&currentMember?.packId===r.packId&&r.memberIds[user]===currentMember?.id,contributions,attempt:latest?attemptView(latest,r):null};
 }
 async ownState(tx,user){
  const p=await tx.get('profile',user)||privateProfile(),invites=[];
  for(const i of await tx.list('invite',{owner:user,limit:50})){
   if(i.status!=='pending'||i.expiresAt<=this.now()||!await this.invitationCurrent(tx,i)||await this.blocked(tx,user,i.sender))continue;
   const pack=await tx.get('pack',i.packId);if(pack&&!pack.closed&&!pack.restricted)invites.push({id:i.id,pack:this.packSummary(pack),expiresAt:i.expiresAt});
  }
  const honours=(await tx.get('honours',user))?.items||[];
  const blocks=(await tx.list('block',{owner:user,limit:100})).map(b=>({id:b.id,name:b.name}));
  return {accountId:user,profile:{revision:p.revision,visibility:p.visibility,fields:p.fields,displayName:p.displayName,bio:p.bio,snapshot:p.snapshot,shareId:p.shareId,inviteCode:p.inviteCode||null,allowInvites:invitationsAllowed(p),hidden:p.hidden},pack:await this.packView(tx,user),invitations:invites,honours,blocks,options:showcaseOptions(await tx.saved(user),honours),moderator:this.moderators.has(user),serverTime:this.now(),limits:LIMITS,missions:MISSIONS.map(({id,name})=>({id,name}))};
 }
 async read(user,resource,param){
  return this.store.transaction(async tx=>{
   const viewer=user?.id||null;
   if(resource==='lodge')return lodgeView(this,tx,await this.actor(user));
   if(resource==='state')return this.ownState(tx,await this.actor(user));
   if(resource==='profile'){const p=await this.publicProfile(tx,await this.profileByLink(tx,param),viewer);if(!p)problem(404,'Profile not found.');return {profile:p};}
   if(resource==='profiles'){
    const profiles=[];for(const p of await tx.list('profile',{group:'public',limit:100})){const shown=await this.publicProfile(tx,p,viewer);if(shown)profiles.push(shown);if(profiles.length===30)break;}return {profiles};
   }
   if(resource==='packs')return {packs:(await tx.list('pack',{group:'public',limit:100})).filter(p=>!p.closed&&!p.restricted).slice(0,30).map(p=>this.packSummary(p))};
   if(resource==='feed'){
    const posts=[];
    for(const post of await tx.list('post',{group:'visible',limit:200})){
     const p=await tx.get('profile',post.user);
     if(post.deleted||post.hidden||p?.visibility!=='public')continue;
     const profile=await this.publicProfile(tx,p,viewer);if(!profile)continue;
     posts.push({id:post.id,revision:post.revision,author:profile.displayName,profileId:profile.id,kind:post.kind,title:post.title,caption:post.caption,card:post.card,createdAt:post.createdAt,mine:post.user===viewer});if(posts.length===LIMITS.feed)break;
    }return {posts};
   }
   if(resource==='leaderboard'){
    const week=weekAt(this.now()),rows=[];
    for(const w of await tx.list('week',{owner:String(week),limit:500})){
     const p=await tx.get('pack',w.packId);if(p?.listed&&!p.closed&&!p.restricted)rows.push({...this.packSummary(p),score:w.score,expeditions:w.expeditions,assignments:w.assignments});
    }
    rows.sort((a,b)=>b.score-a.score||b.expeditions-a.expeditions||a.id.localeCompare(b.id));
    return {week,startsAt:weekStart(week),endsAt:weekStart(week)+WEEK,rows:rows.slice(0,30),basis:'Server-resolved community expeditions only; solo saves never count.'};
   }
   if(resource==='moderation'){
    await this.actor(user);if(!this.moderators.has(viewer))problem(403,'Moderator access required.');
    const reports=[];
    for(const r of await tx.list('report',{limit:50})){
     let target;if(r.targetKind==='post'){const p=await tx.get('post',r.targetId);target=p?{title:p.title,caption:p.caption,hidden:p.hidden,deleted:p.deleted}:null;}
     else if(r.targetKind==='pack'){const p=await tx.get('pack',r.targetId);target=p?{name:p.name,description:p.description,restricted:!!p.restricted,closed:p.closed}:null;}
     else {const p=await tx.get('profile',r.targetUser);target=p?{displayName:p.displayName,bio:p.bio,hidden:p.hidden}:null;}
     reports.push({id:r.id,revision:r.revision||1,reason:r.reason,note:r.note,targetKind:r.targetKind,status:r.status,target,snapshot:r.snapshot||null,history:(await tx.list('report-event',{group:r.id,limit:50})).map(e=>({snapshot:e.snapshot,reason:e.reason,note:e.note,at:e.at})),createdAt:r.createdAt});
    }return {reports,audit:(await tx.list('audit',{limit:30})).map(a=>({at:a.at,action:a.action,reportId:a.reportId,note:a.note}))};
   }
   problem(404,'Community route not found.');
  });
 }
 async quota(tx,user,category,max,period=DAY){
  const now=this.now(),key=digest(user+':'+category+':'+Math.floor(now/period)),q=await tx.get('quota',key)||{count:0};
  if(q.count>=max)problem(429,'This activity limit has been reached. Try again after the server window resets.');
  await tx.put('quota',key,{count:q.count+1},user,category,now);
 }
 async mutate(user,envelope){
  const actor=await this.actor(user);shape(envelope,['requestId','action','payload']);
  if(typeof envelope.requestId!=='string'||!/^[A-Za-z0-9_-]{16,80}$/.test(envelope.requestId)||typeof envelope.action!=='string')problem(400,'A valid request ID and action are required.');
  const fingerprint=digest({action:envelope.action,payload:envelope.payload}),key=digest(actor+':'+envelope.requestId),now=this.now();
  return this.store.transaction(async tx=>{
   const receipt=await tx.get('receipt',key);
   if(receipt){if(receipt.fingerprint!==fingerprint)problem(409,'This request ID belongs to different terms.');return {...receipt.result,replayed:true};}
   await this.quota(tx,actor,'actions',120,60000);await this.quota(tx,actor,'actions-day',1500);
   const result=await this.action(tx,actor,envelope.action,envelope.payload,now);
   const response={ok:true,...result};await tx.put('receipt',key,{fingerprint,result:response},actor,'',now);
   await tx.prune('receipt',now-7*DAY);await tx.prune('quota',now-8*DAY);
   return response;
  });
 }
 async cancelAssignments(tx,user,packId,now){
  await detachSharedMember(tx,user,packId,now);
  for(const a of await tx.list('attempt',{owner:user,limit:100}))if(a.packId===packId&&a.status==='active'){a.status='cancelled';a.revision++;await tx.put('attempt',a.id,a,user,a.runId,now);}
 }
 async bumpPack(tx,p,now){p.revision++;await tx.put('pack',p.id,p,p.creator,p.listed&&!p.closed&&!p.restricted?'public':'private',now);}
 async honour(tx,user,key,title,now){const record=await tx.get('honours',user)||{items:[]};if(record.items.some(h=>h.key===key))return;record.items=[...record.items,{key,title,at:now}];await tx.put('honours',user,record,user,'',now);}
 async action(tx,user,action,p,now){
  // Restriction freezes new pack activity, not membership escape or already committed settlement.
  const restrictedActions=['pack.edit','pack.invite','pack.member','run.create','attempt.start','objective.claim','lodge.transfer','lodge.upgrade','lodge.quartermaster','lodge.overflow','lodge.craft','dungeon.create','dungeon.join','dungeon.ready','dungeon.start'];
  if(restrictedActions.includes(action)){const m=await tx.get('member',user),pack=m&&await tx.get('pack',m.packId);if(pack?.restricted)problem(403,'This pack is restricted by moderation. Leaving, dissolving and finishing committed runs remain available.');}
  if(action.startsWith('lodge.')||action.startsWith('dungeon.'))return lodgeAction(this,tx,user,action,p,now);
  if(action==='profile.save'){
   shape(p,['revision','visibility','fields','displayName','bio'],['allowInvites']);
   if(p.allowInvites!==undefined&&typeof p.allowInvites!=='boolean')problem(400,'Invitation choice must be explicit.');
   if(!['private','unlisted','public'].includes(p.visibility)||!Array.isArray(p.fields)||p.fields.length>4||p.fields.some(f=>!FIELDS.includes(f))||new Set(p.fields).size!==p.fields.length)problem(400,'Choose valid profile visibility and fields.');
   const old=await tx.get('profile',user)||privateProfile();revision(p.revision,old.revision);
   if(old.hidden&&p.visibility!=='private')problem(403,'This profile is hidden by moderation.');
   const displayName=text(p.displayName,p.visibility==='private'?0:2,40,'Display name'),bio=text(p.bio,0,240,'Biography');
   const fields=p.visibility==='private'?[]:p.fields;
   let shareId=old.shareId;
   if(p.visibility==='private'&&shareId){await tx.remove('profile-link',shareId);shareId=null;}
   if(p.visibility!=='private'&&!shareId){shareId=id();await tx.put('profile-link',shareId,{user},user,'',now);}
   const allowInvites=!old.hidden&&(p.allowInvites??(p.visibility==='private'?false:old.allowInvites??true));
   let inviteCode=old.inviteCode||null;
   if(!allowInvites){
    if(inviteCode)await tx.remove('invite-code',inviteCode);inviteCode=null;
    for(const i of await tx.list('invite',{owner:user,limit:500}))if(i.status==='pending'){i.status='declined';await tx.put('invite',i.id,i,user,i.packId,now);}
   }else if(!inviteCode){inviteCode=id();await tx.put('invite-code',inviteCode,{user},user,'',now);}
   const inviteEpoch=(old.inviteEpoch||0)+(allowInvites?0:1);
   const next={user,shareId,inviteCode,allowInvites,inviteEpoch,revision:old.revision+1,visibility:p.visibility,fields,displayName,bio,snapshot:profileSnapshot(await tx.saved(user),fields),hidden:old.hidden};
   await tx.put('profile',user,next,user,p.visibility,now);
   return {message:p.visibility==='private'?'Profile hidden and old sharing link revoked.':'Profile settings saved. Only the reviewed fields are shared.',profileId:shareId};
  }
  if(action==='pack.create'){
   shape(p,['name','tag','description','listed']);if(await tx.get('member',user))problem(409,'Leave your existing pack before creating another.');
   const name=text(p.name,3,40,'Pack name'),tag=text(p.tag,2,6,'Pack tag').toUpperCase(),description=text(p.description,0,240,'Description');
   if(!/^[A-Z0-9]{2,6}$/.test(tag)||typeof p.listed!=='boolean')problem(400,'Use a 2–6 character alphanumeric tag and explicit listing choice.');
   if(await tx.get('tag',tag))problem(409,'That pack tag is already in use.');await this.quota(tx,user,'pack-create',2,WEEK);
   const pack={id:id(),name,tag,description,listed:p.listed,creator:user,members:1,revision:1,createdAt:now,closed:false,badges:[]};
   await tx.put('tag',tag,{packId:pack.id},user,'',now);await tx.put('pack',pack.id,pack,user,p.listed?'public':'private',now);
   await tx.put('member',user,{id:id(),user,packId:pack.id,role:'owner',joinedAt:now},user,pack.id,now);
   return {message:'Pack created. Invite another explorer to begin cooperative expeditions.',packId:pack.id};
  }
  if(action==='pack.edit'){
   shape(p,['revision','name','description','listed']);const {m,pack}=await this.member(tx,user,true);revision(p.revision,pack.revision);
   if(m.role!=='owner')problem(403,'Only the owner may change pack visibility.');if(typeof p.listed!=='boolean')problem(400,'Listing choice must be explicit.');
   pack.name=text(p.name,3,40,'Pack name');pack.description=text(p.description,0,240,'Description');pack.listed=p.listed;await this.bumpPack(tx,pack,now);return {message:'Pack settings updated.'};
  }
  if(action==='pack.invite'){
   shape(p,['revision','profileId']);const {pack}=await this.member(tx,user,true);revision(p.revision,pack.revision);
   const code=await tx.get('invite-code',opaque(p.profileId));
   const target=code?await tx.get('profile',code.user):await this.profileByLink(tx,p.profileId);
   if(!target||!invitationsAllowed(target)||await this.blocked(tx,user,target.user))problem(404,'Explorer is not available for an invitation.');
   if(target.user===user||await tx.get('member',target.user))problem(409,'That explorer already belongs to a pack.');
   if(pack.members>=24)problem(409,'This pack is full.');
   const pending=[];for(const i of await tx.list('invite',{group:pack.id,limit:500}))if(i.status==='pending'&&i.expiresAt>now&&await this.invitationCurrent(tx,i))pending.push(i);
   if(pending.some(i=>i.target===target.user))problem(409,'An invitation is already waiting.');if(pending.length>=24)problem(409,'Resolve pending invitations first.');
   await this.quota(tx,user,'invite',24);const invitation={id:id(),packId:pack.id,target:target.user,inviteEpoch:target.inviteEpoch||0,sender:user,status:'pending',createdAt:now,expiresAt:now+7*DAY};
   await tx.put('invite',invitation.id,invitation,target.user,pack.id,now);return {message:'Invitation sent. It expires in seven days.',inviteId:invitation.id};
  }
  if(action==='invite.respond'){
   shape(p,['id','decision']);const invite=await tx.get('invite',opaque(p.id));
   if(!invite||invite.target!==user)problem(404,'Invitation not found.');if(!['accept','decline'].includes(p.decision))problem(400,'Choose accept or decline.');
   if(invite.status!=='pending'||now>=invite.expiresAt)problem(409,'That invitation is no longer active.');
   const pack=await tx.get('pack',invite.packId),sender=await tx.get('member',invite.sender);
   if(!pack||pack.closed||pack.restricted||!await this.invitationCurrent(tx,invite)||sender?.packId!==pack.id||!canManage(sender)||await this.blocked(tx,user,invite.sender))problem(409,'That invitation is no longer valid.');
   if(p.decision==='accept'){
    if(await tx.get('member',user))problem(409,'You already belong to a pack.');if(pack.members>=24)problem(409,'That pack is full.');
    await tx.put('member',user,{id:id(),user,packId:pack.id,role:'member',joinedAt:now},user,pack.id,now);pack.members++;await this.bumpPack(tx,pack,now);
   }
   invite.status=p.decision==='accept'?'accepted':'declined';await tx.put('invite',invite.id,invite,user,pack.id,now);return {message:p.decision==='accept'?'You joined the pack.':'Invitation declined.'};
  }
  if(action==='invite.revoke'){
   shape(p,['id']);const {pack}=await this.member(tx,user,true),i=await tx.get('invite',opaque(p.id));if(!i||i.packId!==pack.id)problem(404,'Invitation not found.');
   i.status='revoked';await tx.put('invite',i.id,i,i.target,pack.id,now);return {message:'Invitation revoked.'};
  }
  if(action==='pack.member'){
   shape(p,['revision','memberId','operation']);const {m,pack}=await this.member(tx,user,true);revision(p.revision,pack.revision);
   const target=(await tx.list('member',{group:pack.id,limit:25})).find(x=>x.id===opaque(p.memberId));if(!target)problem(404,'Pack member not found.');
   if(!['promote','demote','remove','transfer'].includes(p.operation))problem(400,'Unknown member action.');
   if(target.user===user)problem(400,'Use Leave Pack rather than changing your own role.');
   if(m.role!=='owner'&&(p.operation!=='remove'||target.role!=='member'))problem(403,'Only the owner can manage officers or transfer ownership.');
   if(target.role==='owner')problem(403,'The owner must transfer ownership first.');
   if(p.operation==='remove'){await this.cancelAssignments(tx,target.user,pack.id,now);await tx.remove('member',target.user);pack.members--;}
   else {
    target.role=p.operation==='transfer'?'owner':p.operation==='promote'?'officer':'member';
    await tx.put('member',target.user,target,target.user,pack.id,now);
    if(p.operation==='transfer'){m.role='member';await tx.put('member',user,m,user,pack.id,now);}
   }
   await this.bumpPack(tx,pack,now);return {message:'Pack membership updated. Existing earned contribution credit is retained.'};
  }
  if(action==='pack.leave'||action==='pack.dissolve'){
   shape(p,['revision'],action==='pack.dissolve'?['confirmName']:[]);const {m,pack}=await this.member(tx,user);revision(p.revision,pack.revision);
   if(action==='pack.leave'){
    if(m.role==='owner')problem(409,'Transfer ownership or explicitly dissolve the pack first.');await this.cancelAssignments(tx,user,pack.id,now);await tx.remove('member',user);pack.members--;await this.bumpPack(tx,pack,now);return {message:'You left the pack. Earned pack credit stays with the pack; unfinished assignments cannot continue.'};
   }
   if(m.role!=='owner')problem(403,'Only the owner may dissolve a pack.');
   if(p.confirmName!==pack.name)problem(400,'Type the exact current pack name to dissolve it.');
   await requireNoSharedRun(tx,pack.id,now);
   for(const member of await tx.list('member',{group:pack.id,limit:25})){await this.cancelAssignments(tx,member.user,pack.id,now);await tx.remove('member',member.user);}
   for(const r of await tx.list('run',{group:pack.id,limit:100}))if(r.status==='active'){r.status='cancelled';await tx.put('run',r.id,r,r.creator,pack.id,now);}
   pack.closed=true;pack.members=0;pack.listed=false;await tx.remove('tag',pack.tag);await this.bumpPack(tx,pack,now);return {message:'Pack dissolved. Personal co-op honours are retained.'};
  }
  if(action==='run.create'){
   shape(p,['revision','mission']);const {pack}=await this.member(tx,user,true);revision(p.revision,pack.revision);
   if(!MISSIONS.some(m=>m.id===p.mission))problem(400,'Choose a supported expedition.');
   if(pack.members<2)problem(409,'At least two pack members are required.');
   if((await tx.list('run',{group:pack.id,limit:20})).some(r=>r.status==='active'&&r.expiresAt>now))problem(409,'Finish or cancel your active pack expedition first.');
   await this.quota(tx,'pack:'+pack.id,'run-create',1);
   const frozen=await tx.list('member',{group:pack.id,limit:25}),roster=frozen.map(m=>m.user),memberIds=Object.fromEntries(frozen.map(m=>[m.user,m.id]));
   const run={id:id(),packId:pack.id,mission:p.mission,creator:user,roster,memberIds,counts:{},revision:1,status:'active',createdAt:now,expiresAt:now+DAY,week:weekAt(now)};
   await tx.put('run',run.id,run,user,pack.id,now);return {message:'Co-op expedition launched: four successful assignments from at least two frozen-roster members.',runId:run.id};
  }
  if(action==='run.cancel'){
   shape(p,['id','revision']);const {pack}=await this.member(tx,user,true),r=await tx.get('run',opaque(p.id));if(!r||r.packId!==pack.id)problem(404,'Expedition not found.');revision(p.revision,r.revision);
   if(r.status!=='active')problem(409,'This expedition has ended.');r.status='cancelled';r.revision++;for(const a of await tx.list('attempt',{group:r.id,limit:200}))if(a.status==='active'){a.status='cancelled';a.revision++;await tx.put('attempt',a.id,a,a.user,r.id,now);}await tx.put('run',r.id,r,r.creator,pack.id,now);return {message:'Expedition cancelled. Earned contribution credit is retained; no solo resources were spent.'};
  }
  if(action==='attempt.start'){
   shape(p,['runId','formation']);const {m,pack}=await this.member(tx,user),r=await tx.get('run',opaque(p.runId));
   if(!r||r.packId!==pack.id||(!r.roster.includes(user)||r.memberIds[user]!==m.id))problem(403,'Only the frozen expedition roster may participate.');
   if(r.status!=='active'||now>=r.expiresAt)problem(409,'This expedition is no longer accepting assignments.');
   if((r.counts[user]||0)>=2)problem(409,'You have earned both of your contributions for this expedition.');
   const attempts=await tx.list('attempt',{owner:user,limit:100});
   if(attempts.some(a=>a.status==='active'&&a.expiresAt>now))problem(409,'Finish or abandon your active assignment first.');
   const same=attempts.filter(a=>a.runId===r.id);if(same.length>=6)problem(409,'Six attempts per member and expedition have been used.');
   const a=newAttempt(r,user,p.formation,now);await tx.put('attempt',a.id,a,user,r.id,now);return {message:'Assignment started. Your solo dinosaurs and currency are unchanged.',attemptId:a.id};
  }
  if(action==='attempt.order'||action==='attempt.abandon'){
   shape(p,action==='attempt.order'?['id','revision','order']:['id','revision']);
   const {m,pack}=await this.member(tx,user),a=await tx.get('attempt',opaque(p.id));if(!a||a.user!==user||a.packId!==pack.id)problem(404,'Assignment not found.');revision(p.revision,a.revision);
   const r=await tx.get('run',a.runId);if(!r||r.status==='cancelled'||!r.roster.includes(user)||r.memberIds[user]!==m.id)problem(409,'This assignment is no longer available.');
   if(a.status!=='active')problem(409,'This assignment has already ended.');
   let next;
   if(action==='attempt.abandon')next={...a,revision:a.revision+1,status:'abandoned'};else next=resolveTurn(a,p.order,now);
   await tx.put('attempt',a.id,next,user,r.id,now);
   if(next.status==='won'){
    if((r.counts[user]||0)>=2)problem(409,'Contribution cap reached.');r.counts[user]=(r.counts[user]||0)+1;r.revision++;
    const weekId=r.packId+':'+r.week,w=await tx.get('week',weekId)||{week:r.week,packId:r.packId,assignments:0,expeditions:0,people:[],score:0,claims:[]};
    w.assignments++;w.score+=10;if(!w.people.includes(user))w.people.push(user);
    const total=Object.values(r.counts).reduce((a,b)=>a+b,0);
    if(r.status==='active'&&total>=4&&Object.keys(r.counts).length>=2){r.status='completed';r.completedAt=now;w.expeditions++;w.score+=30;}
    if(r.status==='completed')for(const contributor of Object.keys(r.counts))await this.honour(tx,contributor,'mission:'+r.mission,MISSIONS.find(m=>m.id===r.mission).name+' Pathfinder',now);
    await tx.put('week',weekId,w,String(r.week),r.packId,now);await tx.put('run',r.id,r,r.creator,r.packId,now);
   }
   return {message:next.status==='won'?'Assignment won. Your contribution was recorded once.':next.status==='lost'?'Assignment lost. No solo resources were consumed.':next.status==='abandoned'?'Assignment abandoned.':'Server turn resolved.',attempt:attemptView(next,r)};
  }
  if(action==='objective.claim'){
   shape(p,['week','index']);const {pack}=await this.member(tx,user,true);integer(p.week,0,100000,'Week');integer(p.index,0,2,'Objective');
   const key=pack.id+':'+p.week,w=await tx.get('week',key),goal=OBJECTIVES[p.index];if(!w)problem(404,'Objective record not found.');
   if(w.claims.includes(p.index))problem(409,'This objective has already been claimed.');const value=goal.metric==='explorers'?w.people.length:w[goal.metric];if(value<goal.target)problem(409,'Objective not completed yet.');
   w.claims.push(p.index);w.score+=goal.score;await tx.put('week',key,w,String(w.week),pack.id,now);
   pack.badges=[...pack.badges,{week:w.week,title:goal.name}].slice(-60);await this.bumpPack(tx,pack,now);return {message:'Pack objective claimed once. The permanent weekly record and server score were updated.'};
  }
  if(action==='post.create'){
   shape(p,['kind','key','title','caption']);const profile=await tx.get('profile',user);if(!profile||profile.visibility!=='public'||profile.hidden)problem(403,'Choose a public profile before posting to the community feed.');
   await this.quota(tx,user,'post',5);
   const choices=showcaseOptions(await tx.saved(user),(await tx.get('honours',user))?.items||[]),card=choices.find(c=>c.kind===p.kind&&c.key===p.key);if(!card)problem(409,'That showcase item is not in your latest cloud save or verified honours.');
   const post={id:id(),user,revision:1,kind:card.kind,title:text(p.title,2,80,'Post title'),caption:text(p.caption,0,400,'Caption'),card:{title:card.title,detail:card.detail,verified:card.verified},hidden:false,deleted:false,createdAt:now};
   await tx.put('post',post.id,post,user,'visible',now);return {message:'Showcase published. Solo-save cards are labelled separately from verified co-op achievements.',postId:post.id};
  }
  if(action==='post.delete'){
   shape(p,['id','revision']);const post=await tx.get('post',opaque(p.id));if(!post||post.user!==user)problem(404,'Post not found.');revision(p.revision,post.revision);
   post.deleted=true;post.caption='';post.card={};post.revision++;await tx.put('post',post.id,post,user,'deleted',now);return {message:'Your post was removed.'};
  }
  if(action==='block.add'){
   shape(p,['profileId']);const target=await this.profileByLink(tx,p.profileId);if(!target||target.visibility==='private'||target.user===user)problem(404,'Explorer not found.');
   const key=memberKey(user,target.user);if((await tx.list('block',{owner:user,limit:100})).length>=100&&!await tx.get('block',key))problem(409,'Block list is full.');
   await tx.put('block',key,{id:key,target:target.user,name:await this.label(tx,target.user)},user,'',now);return {message:'Explorer blocked from your signed-in feed, directory and invitations.'};
  }
  if(action==='block.remove'){
   shape(p,['id']);if(typeof p.id!=='string'||!/^[a-f0-9]{64}$/.test(p.id))problem(400,'Invalid block record.');const block=(await tx.list('block',{owner:user,limit:100})).find(b=>b.id===p.id);if(!block)problem(404,'Block record not found.');await tx.remove('block',p.id);return {message:'Explorer unblocked.'};
  }
  if(action==='report.create'){
   shape(p,['kind','id','reason','note']);if(!['profile','post','pack'].includes(p.kind)||!['spam','harassment','inappropriate','cheating','other'].includes(p.reason))problem(400,'Choose a supported report reason.');
   let targetUser,snapshot;
   if(p.kind==='profile'){
    const target=await this.profileByLink(tx,p.id),shown=await this.publicProfile(tx,target,user);if(!shown)problem(404,'Profile not found.');targetUser=target.user;snapshot={name:shown.displayName,text:shown.bio};
   }else if(p.kind==='pack'){
    const target=await tx.get('pack',opaque(p.id)),member=await tx.get('member',user);
    if(!target||target.closed||(!target.listed&&member?.packId!==target.id))problem(404,'Pack not found.');
    targetUser=target.creator;snapshot={name:target.name,text:target.description};
   }else {
    const target=await tx.get('post',opaque(p.id));if(!target||target.deleted||target.hidden)problem(404,'Post not found.');const author=await tx.get('profile',target.user);
    if(author?.visibility!=='public'||!await this.publicProfile(tx,author,user))problem(404,'Post not found.');targetUser=target.user;snapshot={name:target.title,text:target.caption};
   }
   if(p.kind!=='pack'&&targetUser===user)problem(400,'Use your own privacy or deletion controls.');
   // Stable profile identity prevents privacy-link rotation bypassing duplicate protection.
   const key=digest(user+':'+p.kind+':'+(p.kind==='profile'?targetUser:p.id)),old=await tx.get('report',key),fingerprint=digest(snapshot);
   if(old&&old.snapshotHash===fingerprint)problem(409,'You already reported this version of the content.');
   await this.quota(tx,user,'report',10);
   const report={id:key,revision:(old?(old.revision||1):0)+1,targetKind:p.kind,targetId:p.id,targetUser,reason:p.reason,note:text(p.note,0,400,'Report note'),snapshot,snapshotHash:fingerprint,createdAt:old?.createdAt||now,updatedAt:now,status:'open'};
   // Each accepted report keeps immutable report-time evidence, including after edits or deletion.
   await tx.put('report-event',id(),{snapshot,reason:report.reason,note:report.note,at:now},user,key,now);
   await tx.put('report',key,report,user,'open',now);return {message:'Report sent to the moderation queue. Reporting does not automatically delete content.'};
  }

  if(action==='moderate'){
   shape(p,['reportId','reportRevision','resolution','note']);if(!this.moderators.has(user))problem(403,'Moderator access required.');if(!['hide','dismiss','restore'].includes(p.resolution))problem(400,'Unknown moderation outcome.');
   const r=await tx.get('report',p.reportId);if(!r)problem(404,'Report not found.');revision(p.reportRevision,r.revision||1);const note=text(p.note,2,400,'Moderation note');
   if(p.resolution!=='dismiss'){
    const kind=r.targetKind,key=kind==='profile'?r.targetUser:r.targetId,target=await tx.get(kind,key);if(!target||target.deleted)problem(404,'Content no longer available.');
    if(kind==='pack'){target.restricted=p.resolution==='hide';await this.bumpPack(tx,target,now);}
    else {target.hidden=p.resolution==='hide';target.revision++;
    await tx.put(kind,key,target,r.targetUser,kind==='post'?(target.hidden?'hidden':'visible'):target.visibility,now);}
   }
   r.status='resolved';r.revision=(r.revision||1)+1;await tx.put('report',r.id,r,'','resolved',now);const audit={at:now,action:p.resolution,reportId:r.id,note};await tx.put('audit',id(),audit,user,'',now);return {message:'Moderation decision recorded.'};
  }
  problem(404,'Unknown community action.');
 }
}
