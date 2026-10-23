class_name FrontierStrongholdState
extends FrontierSiegeState

var stronghold_meta:Dictionary={}

func _init()->void:
 super()
 for key in homesteads.keys():_ensure_stronghold(str(key).to_int())

func _fresh_stronghold()->Dictionary:return {"walls":[],"towers":[],"guard_posts":0,"repairers":[]}
func _ensure_stronghold(map_id:int)->Dictionary:
 var key:=str(map_id)
 if not stronghold_meta.has(key):stronghold_meta[key]=_fresh_stronghold()
 return stronghold_meta[key]
func _bind_record(map_id:int)->bool:
 var ok:=super._bind_record(map_id)
 if ok:_ensure_stronghold(map_id)
 return ok
func wall_count(map_id:int=active_homestead)->int:return (_ensure_stronghold(map_id).walls as Array).size()
func tower_count(map_id:int=active_homestead)->int:return (_ensure_stronghold(map_id).towers as Array).size()
func guard_posts(map_id:int=active_homestead)->int:return int(_ensure_stronghold(map_id).guard_posts)
func repairers(map_id:int=active_homestead)->Array:return (_ensure_stronghold(map_id).repairers as Array)
func stronghold_cost_available(cost:Dictionary)->bool:
 for item in cost:
  if crafting_available(item)<int(cost[item]):return false
 return true
func _spend_stronghold(cost:Dictionary)->bool:
 if not stronghold_cost_available(cost):return false
 _spend_crafting(cost);return true
func build_wall(index:int)->bool:
 if index<0 or index>=FrontierStrongholdCatalog.WALL_SLOTS:return _fail("Unknown wall position.")
 var m:=_ensure_stronghold(active_homestead);var walls:=m.walls as Array
 if walls.has(index):return _fail("That wall section is already built.")
 if not _spend_stronghold(FrontierStrongholdCatalog.WALL_COST):return _fail("Need "+FrontierStrongholdCatalog.cost_text(FrontierStrongholdCatalog.WALL_COST)+" across village stock + pack.")
 walls.append(index);walls.sort();add_reputation(active_homestead,8);last_result="Built stronghold wall section %d/%d."%[walls.size(),FrontierStrongholdCatalog.WALL_SLOTS];changed.emit();return true
func build_tower(index:int)->bool:
 if index<0 or index>=FrontierStrongholdCatalog.TOWER_SLOTS:return _fail("Unknown tower position.")
 var m:=_ensure_stronghold(active_homestead);var towers:=m.towers as Array
 if towers.has(index):return _fail("That watchtower is already built.")
 if wall_count()<2:return _fail("Build at least two wall sections before raising a watchtower.")
 if not _spend_stronghold(FrontierStrongholdCatalog.TOWER_COST):return _fail("Need "+FrontierStrongholdCatalog.cost_text(FrontierStrongholdCatalog.TOWER_COST)+" across village stock + pack.")
 towers.append(index);towers.sort();add_reputation(active_homestead,12);last_result="Built watchtower %d/%d."%[towers.size(),FrontierStrongholdCatalog.TOWER_SLOTS];changed.emit();return true
func build_guard_post()->bool:
 var m:=_ensure_stronghold(active_homestead);var level:=int(m.guard_posts)
 if level>=FrontierStrongholdCatalog.MAX_GUARD_POSTS:return _fail("Guard posts are already fully upgraded.")
 if not _spend_stronghold(FrontierStrongholdCatalog.GUARD_POST_COST):return _fail("Need "+FrontierStrongholdCatalog.cost_text(FrontierStrongholdCatalog.GUARD_POST_COST)+" across village stock + pack.")
 m.guard_posts=level+1;add_reputation(active_homestead,10);last_result="Guard-post network upgraded to level %d."%int(m.guard_posts);changed.emit();return true
func assign_repairer(id:String,enabled:bool)->bool:
 if not villagers.has(id):return _fail("Recruit this resident locally first.")
 var crew:=repairers()
 if enabled:
  if crew.has(id):return _fail("This resident is already on the repair crew.")
  if crew.size()>=FrontierStrongholdCatalog.MAX_REPAIRERS:return _fail("Repair crew is full.")
  var guards:=_ensure_siege(active_homestead).guards as Array;if guards.has(id):guards.erase(id)
  var specs:=meta().specialists as Dictionary;if specs.has(id):specs.erase(id)
  villagers[id]={"job":"idle","progress":0.0};crew.append(id);last_result="%s joined the repair crew."%id
 else:
  if not crew.has(id):return _fail("This resident is not on the repair crew.")
  crew.erase(id);last_result="%s left the repair crew."%id
 changed.emit();return true
func assign_guard(id:String,enabled:bool)->bool:
 if enabled:
  var crew:=repairers();if crew.has(id):crew.erase(id)
 return super.assign_guard(id,enabled)
func assign_job(id:String,job:String)->bool:
 var crew:=repairers();if crew.has(id):crew.erase(id)
 return super.assign_job(id,job)
func assign_specialist(id:String,role:String)->bool:
 var crew:=repairers();if crew.has(id):crew.erase(id)
 return super.assign_specialist(id,role)
func guard_capacity(map_id:int=active_homestead)->int:return super.guard_capacity(map_id)+guard_posts(map_id)*2
func defense_score(map_id:int=active_homestead)->int:return super.defense_score(map_id)+wall_count(map_id)*5+tower_count(map_id)*14+guard_posts(map_id)*8+repairers(map_id).size()*4
func defense_volley_damage(map_id:int=active_homestead)->float:return super.defense_volley_damage(map_id)+tower_count(map_id)*4.0+guard_posts(map_id)*1.5
func raid_breach_damage(map_id:int=active_homestead)->int:return maxi(5,super.raid_breach_damage(map_id)-wall_count(map_id)*2-tower_count(map_id)*2)
func repair_amount(map_id:int=active_homestead)->int:return repairers(map_id).size()*FrontierStrongholdCatalog.REPAIR_RATE
func snapshot()->Dictionary:
 var data:=super.snapshot();data.stronghold_meta=stronghold_meta.duplicate(true);return data
func restore(data:Dictionary)->void:
 super.restore(data);stronghold_meta=data.get("stronghold_meta",{}).duplicate(true)
 for key in homesteads.keys():_ensure_stronghold(str(key).to_int())
 changed.emit()
