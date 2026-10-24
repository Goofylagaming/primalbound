class_name MissionLodgeState
extends WorldResourcesState

const MAX_TIME := 4102444800000.0
const MAX_COUNT := 100000000
const MAX_OFFLINE_PRODUCTION_SECONDS := 24.0 * 60.0 * 60.0
var creature_wallet:Dictionary=empty_wallet()
var mission_lodge:Dictionary=empty_lodge()
var shared_stockpile:Dictionary={}

func _init()->void:
 super()
 shared_stockpile=_merge_legacy_storage(bank,homesteads)
 _link_shared_storage()

static func _merge_legacy_storage(global_bank:Variant,records:Variant)->Dictionary:
 var merged:Dictionary={}
 if global_bank is Dictionary:
  for item in global_bank:merged[item]=int(merged.get(item,0))+int(global_bank[item])
 if records is Dictionary:
  for record in records.values():
   if not record is Dictionary or not record.get("stock") is Dictionary:continue
   for item in record.stock:merged[item]=int(merged.get(item,0))+int(record.stock[item])
 return merged

static func _record_capacity(record:Dictionary)->int:
 var store_levels:=0
 for building in record.get("buildings",[]):
  if building is Dictionary and str(building.get("kind",""))=="store":store_levels+=int(building.get("level",1))
 return 400+600*store_levels+int(record.get("storage_bonus",0))

static func shared_capacity_for(homes:Variant)->int:
 var total:=FrontierState.BANK_CAPACITY
 if homes is Dictionary:
  for record in homes.values():
   if record is Dictionary:total+=_record_capacity(record)
 return total

func _link_shared_storage()->void:
 bank=shared_stockpile
 for key in homesteads:
  var record:=homesteads[key] as Dictionary
  record.stock=shared_stockpile
 if homesteads.has(str(active_homestead)):village_stock=shared_stockpile

func _bind_record(map_id:int)->bool:
 var ok:=super._bind_record(map_id)
 if ok:_link_shared_storage()
 return ok

func shared_storage_used()->int:
 var total:=0
 for amount in shared_stockpile.values():total+=int(amount)
 return total

func shared_storage_capacity()->int:return shared_capacity_for(homesteads)
func stock_capacity()->int:return shared_storage_capacity()
func _record_stock_capacity(_record:Dictionary)->int:return shared_storage_capacity()
func _record_stock_used(_record:Dictionary)->int:return shared_storage_used()
func total_local_stock()->int:return shared_storage_used()
func stock_summary_name()->String:return "Shared stockpile"
func stock_network_description()->String:return "Workers produce during active play and while you are away, up to 24 hours per offline period. Plots, housing and residents stay per map; their materials enter this shared stockpile, which gains capacity from every visited map."
func offline_production_cap_seconds()->float:return MAX_OFFLINE_PRODUCTION_SECONDS
func storage_access_note()->String:return "Construction, recruitment and local stock transfers require this map's Homestead Board. Plots, houses and residents stay per map; storage is shared across every map and town."
func regional_bonus_storage_note()->String:return "The regional bonus enters the shared stockpile."
func bank_used()->int:return shared_storage_used()
func storage_used(_destination:String)->int:return shared_storage_used()
func storage_capacity(_destination:String)->int:return shared_storage_capacity()
func storage_goods(_destination:String)->Array:return FrontierState.GOODS
func storage_display_name(_destination:String)->String:return "Shared stockpile"

func transfer(item:String,quantity:Variant,deposit:bool)->String:
 if not FrontierState.GOODS.has(item) or not FrontierState.quantity_ok(quantity):return "Invalid storage request."
 var amount:=int(quantity)
 if deposit:
  if count(item)<amount:return "Not enough items in your pack."
  if shared_storage_used()+amount>shared_storage_capacity():return "Shared stockpile is full."
  inventory[item]=count(item)-amount
  shared_stockpile[item]=int(shared_stockpile.get(item,0))+amount
 else:
  if int(shared_stockpile.get(item,0))<amount:return "Not enough items in the shared stockpile."
  if used()+amount>capacity():return "Your pack is full."
  shared_stockpile[item]=int(shared_stockpile[item])-amount
  inventory[item]=count(item)+amount
 if int(shared_stockpile.get(item,0))==0:shared_stockpile.erase(item)
 changed.emit()
 return ("Stored " if deposit else "Withdrew ")+"%d %s %s."%[amount,item,"in the shared stockpile" if deposit else "from the shared stockpile"]

func transfer_materials(destination:String,item:String,amount:Variant,deposit:bool,all_items:bool=false)->bool:
 if destination not in ["bank","village"]:return _fail("Unknown storage destination.")
 var all_quantity:bool=amount is String and amount=="all"
 if not all_quantity and (not amount is int or amount<1 or amount>1000000):return _fail("Enter a positive whole-number quantity.")
 if all_items and not all_quantity:return _fail("Whole-inventory transfers require All.")
 if not all_items and not FrontierState.GOODS.has(item):return _fail("This item cannot be stored here.")
 var source:Dictionary=inventory if deposit else shared_stockpile
 var target:Dictionary=shared_stockpile if deposit else inventory
 var room:=shared_storage_capacity()-shared_storage_used() if deposit else capacity()-used()
 var plan:Dictionary={}
 for key in FrontierState.GOODS if all_items else [item]:
  var available:=int(source.get(key,0))
  var take:=mini(available,room) if all_quantity else int(amount)
  if not all_quantity and (available<take or room<take):return _fail("Not enough items or destination space. Nothing moved.")
  if take<=0:continue
  plan[key]=take;room-=take
 if plan.is_empty():return _fail("Nothing moved: no eligible items or destination is full.")
 var moved:=0
 for key in plan:
  var take:=int(plan[key]);source[key]=int(source[key])-take
  if int(source[key])==0:source.erase(key)
  target[key]=int(target.get(key,0))+take;moved+=take
 last_result="%s %d material units %s the shared stockpile. Any excess stays where it was."%["Stored" if deposit else "Withdrew",moved,"in" if deposit else "from"]
 changed.emit();return true

func storage_upgrade_scope_text()->String:return "This expansion adds capacity to the shared stockpile across every map."
func crafting_storage_note()->String:return "Shared stockpile was used before your pack."

func buy_storage_upgrade()->bool:
 var ok:=super.buy_storage_upgrade()
 if ok:last_result="Purchased +%d shared stockpile capacity. The network now holds %d material units."%[FrontierSiegeCatalog.STORAGE_STEP,shared_storage_capacity()]
 return ok

static func empty_wallet()->Dictionary:return {"bones":0,"prime_essence":0,"mutation_shards":0}
static func empty_lodge()->Dictionary:return {"edition":1,"next_id":1,"completed_total":0,"route_completions":{},"jobs":[],"last_clock_ms":0.0}
static func integer(value:Variant, low:int, high:int)->bool:
 return (value is int or value is float) and is_finite(float(value)) and float(value)==floor(float(value)) and value>=low and value<=high
static func timestamp(value:Variant)->bool:
 return (value is int or value is float) and is_finite(float(value)) and value>=0 and value<=MAX_TIME
static func normalize_wallet(raw:Variant)->Dictionary:
 var out:=empty_wallet()
 if raw is Dictionary:
  for key in out:
   if integer(raw.get(key),0,MissionLodgeCatalog.WALLET_CAPS[key]):out[key]=int(raw[key])
 return out

static func same(a:Variant,b:Variant)->bool:
 return JSON.parse_string(JSON.stringify(a,"",true,true))==JSON.parse_string(JSON.stringify(b,"",true,true))

static func valid_job(job:Variant)->bool:
 if not job is Dictionary or job.size()!=9:return false
 if not job.get("id") is String or not job.id.begins_with("mission-"):return false
 var suffix:String=job.id.trim_prefix("mission-")
 if not suffix.is_valid_int() or str(int(suffix))!=suffix or not integer(int(suffix),1,MAX_COUNT):return false
 if job.get("edition")!=1 or not job.get("route_id") is String or not MissionLodgeCatalog.valid_route(job.route_id):return false
 var members:Variant=job.get("members")
 if not members is Array or members.size()<1 or members.size()>2:return false
 var seen:Array=[]
 for id in members:
  if not id in MissionLodgeCatalog.LEGACY_TAGS or id in seen:return false
  seen.append(id)
 if not timestamp(job.get("started_at")) or not timestamp(job.get("ready_at")):return false
 var duration:int=MissionLodgeCatalog.route(job.route_id).duration_seconds
 if job.get("duration_seconds")!=duration or job.ready_at-job.started_at!=duration*1000.0:return false
 var bonus:Variant=job.get("bonus_snapshot")
 if not bonus is Dictionary or bonus.size()!=5:return false
 if not integer(bonus.get("growth"),0,20) or int(bonus.growth)%5!=0:return false
 if not integer(bonus.get("role"),0,members.size()*5) or int(bonus.role)%5!=0:return false
 var expected_role:=0
 for id in members:
  for tag in MissionLodgeCatalog.LEGACY_TAGS[id]:
   if tag in MissionLodgeCatalog.preferred_tags(job.route_id):expected_role+=5;break
 if bonus.role!=expected_role:return false
 if bonus.get("team")!=(10 if members.size()==2 else 0):return false
 if not integer(bonus.get("mastery"),0,15) or int(bonus.mastery)%5!=0:return false
 if bonus.get("total")!=bonus.growth+bonus.role+bonus.team+bonus.mastery:return false
 # Edition-one terms are immutable. Future balancing must add a new edition.
 return same(job.get("reward_snapshot"),MissionLodgeCatalog.reward(job.route_id,int(bonus.total)))

static func normalize_lodge(raw:Variant, owned:Array=[], active:String="")->Dictionary:
 var out:=empty_lodge()
 if not raw is Dictionary or raw.get("edition")!=1:return out
 if integer(raw.get("completed_total"),0,MAX_COUNT):out.completed_total=int(raw.completed_total)
 if integer(raw.get("next_id"),1,MAX_COUNT+1):out.next_id=int(raw.next_id)
 if timestamp(raw.get("last_clock_ms")):out.last_clock_ms=float(raw.last_clock_ms)
 if raw.get("route_completions") is Dictionary:
  for id in MissionLodgeCatalog.IDS:
   var runs:Variant=raw.route_completions.get(id,0)
   if integer(runs,0,out.completed_total) and runs>0:out.route_completions[id]=int(runs)
 var slots:=1+int(out.completed_total>=5)+int(out.completed_total>=20)
 var seen:Array=[];var crew:Array=[]
 if not raw.get("jobs") is Array:return out
 for job in raw.jobs.slice(0,30):
  if not valid_job(job):continue
  out.next_id=maxi(out.next_id,int(job.id.trim_prefix("mission-"))+1)
  if job.started_at>out.last_clock_ms:continue
  if job.id in seen or out.jobs.size()>=slots:continue
  var eligible:=true
  for id in job.members:
   if id in crew or id==active or (not owned.is_empty() and not id in owned):eligible=false
  if not eligible:continue
  seen.append(job.id);crew.append_array(job.members);out.jobs.append(job.duplicate(true))
 return out

func effective_now(system_now:float=-1)->float:
 var value:=now_ms() if system_now==-1 else system_now
 if not timestamp(value):return float(mission_lodge.last_clock_ms)
 mission_lodge.last_clock_ms=maxf(float(mission_lodge.last_clock_ms),value)
 return float(mission_lodge.last_clock_ms)
func apply_offline_homestead_production(system_now:float=-1)->Dictionary:
 var value:=now_ms() if system_now==-1 else system_now
 if not timestamp(value):return {"seconds":0.0,"produced":false,"changed":false}
 var previous:=float(mission_lodge.last_clock_ms)
 if previous<=0:
  mission_lodge.last_clock_ms=value
  changed.emit()
  return {"seconds":0.0,"produced":false,"changed":true}
 var elapsed:=minf(maxf(0.0,value-previous)/1000.0,offline_production_cap_seconds())
 mission_lodge.last_clock_ms=maxf(previous,value)
 var produced:=false
 if elapsed>0:
  for key in homesteads.keys():
   var map_id:=str(key).to_int()
   var record:=homesteads[key] as Dictionary
   if _tick_record(map_id,record,elapsed):produced=true
 if value>previous:changed.emit()
 return {"seconds":elapsed,"produced":produced,"changed":value>previous}
func mission_slots()->int:return 1+int(mission_lodge.completed_total>=5)+int(mission_lodge.completed_total>=20)
func mission_mastery(route_id:String)->Dictionary:
 var runs:=int(mission_lodge.route_completions.get(route_id,0))
 var rank:=int(runs>=5)+int(runs>=15)+int(runs>=30)
 return {"runs":runs,"rank":rank,"bonus":rank*5}
func mission_away_ids()->Array[String]:
 var out:Array[String]=[]
 for job in mission_lodge.jobs:
  for id in job.members:out.append(id)
 return out
func mission_crew_reason(id:String,_now:float=-1)->String:
 if not id in MissionLodgeCatalog.LEGACY_TAGS or not id in unlocked_companions:return "Recruit this companion first."
 if id==active_companion:return "Travelling with you. Choose a reserve companion."
 if id in mission_away_ids():return "Assigned to an Away or Ready mission."
 return ""
func select_companion(id:String)->String:
 if id in mission_away_ids():return "Collect or recall this companion at the Lodge first."
 return super.select_companion(id)
func wallet_count(kind:String)->int:return int(creature_wallet.get(kind,0))
func add_wallet(kind:String,amount:int)->bool:
 if not kind in MissionLodgeCatalog.WALLET_CAPS or amount<=0 or amount>MissionLodgeCatalog.WALLET_CAPS[kind]-wallet_count(kind):return false
 creature_wallet[kind]=wallet_count(kind)+amount;changed.emit();return true
func _mission_error(reason:String)->Dictionary:return {"ok":false,"reason":reason}
func quote_mission(route_id:String,members:Array,_now:float=-1)->Dictionary:
 if not MissionLodgeCatalog.valid_route(route_id):return _mission_error("Unknown route.")
 if not MissionLodgeCatalog.route_unlocked(self,route_id):return _mission_error("Campaign frontier or completed missions requirement not met.")
 if mission_lodge.jobs.size()>=mission_slots():return _mission_error("All mission slots are occupied.")
 if mission_lodge.next_id>MAX_COUNT:return _mission_error("Mission identity limit reached.")
 if members.size()<1 or members.size()>2:return _mission_error("Choose one or two reserve companions.")
 var ids:Array=members.duplicate();var seen:Array=[];var profiles:Array=[];var growth:=0.0;var role:=0
 for id in ids:
  if not id is String or id in seen:return _mission_error("Duplicate or invalid crew.")
  var reason:=mission_crew_reason(id)
  if not reason.is_empty():return _mission_error(reason)
  seen.append(id)
 ids.sort()
 for id in ids:
  var g:=clampf(companion_level(id)/20.0*100.0,0,100);growth+=g
  var tags:Array=MissionLodgeCatalog.LEGACY_TAGS[id]
  for tag in tags:
   if tag in MissionLodgeCatalog.preferred_tags(route_id):role+=5;break
  profiles.append({"id":id,"name":CompanionCatalog.profile(id).name,"roles":tags,"growth":g})
 var mastery:=mission_mastery(route_id)
 var bonus:Dictionary={"growth":int(floor(growth/ids.size()/25.0))*5,"role":role,"team":10 if ids.size()==2 else 0,"mastery":mastery.bonus}
 bonus.total=bonus.growth+bonus.role+bonus.team+bonus.mastery
 var reward:=MissionLodgeCatalog.reward(route_id,bonus.total)
 var occupied:Array=[]
 for job in mission_lodge.jobs:occupied.append(job.id)
 occupied.sort()
 var terms:Dictionary={"route":route_id,"members":profiles,"bonus":bonus,"runs":mastery.runs,"completed":mission_lodge.completed_total,"next_id":mission_lodge.next_id,"occupied":occupied,"slots":mission_slots(),"reward":reward,"duration":MissionLodgeCatalog.route(route_id).duration_seconds}
 return {"ok":true,"reason":"","token":JSON.stringify(terms).sha256_text(),"members":ids,"bonus":bonus,"reward":reward,"duration_seconds":terms.duration}
func dispatch_mission(route_id:String,members:Array,expected_token:String,now:float=-1)->Dictionary:
 if now!=-1 and not timestamp(now):return _mission_error("Invalid device clock.")
 var quote:=quote_mission(route_id,members,now)
 if not quote.ok:return quote
 if quote.token!=expected_token:return _mission_error("Review changed. Check the new quote before dispatch.")
 var time:=effective_now(now)
 if time+quote.duration_seconds*1000.0>MAX_TIME:return _mission_error("Device time is outside the mission range.")
 var job:Dictionary={"id":"mission-%d"%mission_lodge.next_id,"edition":1,"route_id":route_id,"members":quote.members.duplicate(),"started_at":time,"ready_at":time+quote.duration_seconds*1000.0,"duration_seconds":quote.duration_seconds,"reward_snapshot":quote.reward.duplicate(true),"bonus_snapshot":quote.bonus.duplicate(true)}
 mission_lodge.next_id+=1;mission_lodge.jobs.append(job);changed.emit()
 return {"ok":true,"job":job.duplicate(true),"reason":"Crew dispatched."}
func mission_job_token(job:Dictionary)->String:return JSON.stringify(job,"",true,true).sha256_text()
func mission_job(id:String)->Dictionary:
 for job in mission_lodge.jobs:
  if job.id==id:return job.duplicate(true)
 return {}
func recall_mission(job_id:String,expected_token:String,now:float=-1)->Dictionary:
 var job:=mission_job(job_id)
 if job.is_empty() or not valid_job(job):return _mission_error("Mission no longer exists or has invalid terms.")
 if expected_token!=mission_job_token(job):return _mission_error("Mission review changed.")
 if effective_now(now)>=job.ready_at:return _mission_error("Ready missions must be collected.")
 mission_lodge.jobs.erase(job);changed.emit();return {"ok":true,"reason":"Crew recalled. No rewards awarded."}
func collect_mission(job_id:String,now:float=-1)->Dictionary:
 var job:=mission_job(job_id)
 if job.is_empty() or not valid_job(job):return _mission_error("Mission no longer exists or has invalid terms.")
 # Inspect time without advancing persisted state on a failed atomic transaction.
 var clock:=float(mission_lodge.last_clock_ms)
 var system:=now_ms() if now==-1 else now
 if timestamp(system):clock=maxf(clock,system)
 if clock<job.ready_at:return _mission_error("Crew is still Away.")
 var record:Dictionary=homesteads.get("0",_fresh_record())
 var room:=maxi(0,_record_stock_capacity(record)-_record_stock_used(record))
 var pack_room:=maxi(0,capacity()-used());var needed:=0
 for amount in job.reward_snapshot.cargo.values():needed+=int(amount)
 if needed>room+pack_room:return _mission_error("Cargo requires %d units; %d free (%d shared stockpile, %d pack)."%[needed,room+pack_room,room,pack_room])
 if job.reward_snapshot.bones>MissionLodgeCatalog.WALLET_CAPS.bones-wallet_count("bones"):return _mission_error("Bones wallet is full.")
 if mission_lodge.completed_total>=MAX_COUNT:return _mission_error("Mission completion limit reached.")
 # Preflight above; no callbacks until all cargo, currency and ledger changes commit.
 if not homesteads.has("0"):homesteads["0"]=record
 for item in job.reward_snapshot.cargo:
  var amount:=int(job.reward_snapshot.cargo[item]);var take:=mini(room,amount)
  if take>0:record.stock[item]=int(record.stock.get(item,0))+take
  if amount>take:inventory[item]=count(item)+amount-take
  room-=take
 creature_wallet.bones+=job.reward_snapshot.bones
 mission_lodge.completed_total+=1
 mission_lodge.route_completions[job.route_id]=int(mission_lodge.route_completions.get(job.route_id,0))+1
 mission_lodge.jobs.erase(job);mission_lodge.last_clock_ms=clock;changed.emit()
 return {"ok":true,"reason":"Cargo delivered to the shared stockpile and pack. Bones collected.","reward":job.reward_snapshot}
func snapshot()->Dictionary:
 var data:=super.snapshot()
 data.creature_wallet=creature_wallet.duplicate(true);data.mission_lodge=mission_lodge.duplicate(true)
 data.shared_stockpile=shared_stockpile.duplicate(true)
 data.bank={};data.village_stock={}
 for key in data.homesteads:(data.homesteads[key] as Dictionary).stock={}
 return data
func restore(data:Dictionary)->void:
 creature_wallet=normalize_wallet(data.get("creature_wallet"))
 mission_lodge=normalize_lodge(data.get("mission_lodge"),data.get("unlocked_companions",[]),str(data.get("active_companion","ember")))
 shared_stockpile=data.get("shared_stockpile",_merge_legacy_storage(data.get("bank",{}),data.get("homesteads",{}))).duplicate(true)
 super.restore(data)
 _link_shared_storage()
