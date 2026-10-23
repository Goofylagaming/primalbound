class_name MagicState
extends RangedState

var magic_xp:int=0
var aether:float=100.0
var spell_slots:Array[String]=["s01_0","s01_1","s01_2","s01_3"]
var spell_mastery:Dictionary={}
var spell_cooldowns:Dictionary={}
var ward_points:float=0.0
var arcane_meta:Dictionary={}

func _init()->void:
 super()
 gear["m01_wand"]=1
 gear["m01_grimoire"]=1
 for key in homesteads.keys():_ensure_arcane(str(key).to_int())

func _fresh_arcane()->Dictionary:return {"workers":[],"progress":0.0,"components":{}}
func _ensure_arcane(map_id:int)->Dictionary:
 var key:=str(map_id)
 if not arcane_meta.has(key):arcane_meta[key]=_fresh_arcane()
 return arcane_meta[key]

func _bind_record(map_id:int)->bool:
 var ok:=super._bind_record(map_id)
 if ok:_ensure_arcane(map_id)
 return ok

func arcane_components(map_id:int=active_homestead)->Dictionary:return (_ensure_arcane(map_id).components as Dictionary)
func arcanists(map_id:int=active_homestead)->Array:return (_ensure_arcane(map_id).workers as Array)
func arcanist_slots(map_id:int=active_homestead)->int:
 var level:=reputation_level(map_id)
 return 0 if level<2 else (1 if level<4 else 2)

func assign_arcanist(id:String,enabled:bool)->bool:
 if not villagers.has(id):return _fail("Recruit this resident locally first.")
 var workers:=arcanists()
 if enabled:
  if workers.has(id):return _fail("This resident is already an Arcanist.")
  if workers.size()>=arcanist_slots():return _fail("Raise local reputation to unlock another Arcanist slot.")
  var guards:=_ensure_siege(active_homestead).guards as Array
  if guards.has(id):guards.erase(id)
  var repairs:=repairers()
  if repairs.has(id):repairs.erase(id)
  var specs:=meta().specialists as Dictionary
  if specs.has(id):specs.erase(id)
  villagers[id]={"job":"idle","progress":0.0}
  workers.append(id)
  last_result="%s joined the Arcanist workshop."%id
 else:
  if not workers.has(id):return _fail("This resident is not an Arcanist.")
  workers.erase(id)
  last_result="%s left the Arcanist workshop."%id
 changed.emit()
 return true

func _remove_arcanist(id:String)->void:
 var workers:=arcanists()
 if workers.has(id):workers.erase(id)

func assign_guard(id:String,enabled:bool)->bool:
 if enabled:_remove_arcanist(id)
 return super.assign_guard(id,enabled)

func assign_job(id:String,job:String)->bool:
 _remove_arcanist(id)
 return super.assign_job(id,job)

func assign_specialist(id:String,role:String)->bool:
 _remove_arcanist(id)
 return super.assign_specialist(id,role)

func assign_repairer(id:String,enabled:bool)->bool:
 if enabled:_remove_arcanist(id)
 return super.assign_repairer(id,enabled)

func crafting_available(item:String)->int:
 if MagicCatalog.ARCANE_COMPONENTS.has(item):return int(arcane_components().get(item,0))
 return super.crafting_available(item)

func _spend_crafting(cost:Dictionary)->void:
 var normal:Dictionary={}
 var components:=arcane_components()
 for item in cost:
  if MagicCatalog.ARCANE_COMPONENTS.has(item):
   components[item]=int(components.get(item,0))-int(cost[item])
   if int(components[item])<=0:components.erase(item)
  else:normal[item]=cost[item]
 if not normal.is_empty():super._spend_crafting(normal)

func _tick_arcanists(delta:float)->bool:
 var produced:=false
 for key in homesteads.keys():
  var map_id:=str(key).to_int()
  var meta_arc:=_ensure_arcane(map_id)
  var workers:=meta_arc.workers as Array
  if workers.is_empty():continue
  meta_arc.progress=float(meta_arc.progress)+delta
  if float(meta_arc.progress)<MagicCatalog.ARCANIST_SECONDS:continue
  var recipe:=MagicCatalog.arcanist_recipe(map_id)
  var record:=homesteads[key] as Dictionary
  var inputs:=recipe.inputs as Dictionary
  var possible:=true
  for item in inputs:
   if int(record.stock.get(item,0))<int(inputs[item]):possible=false
  var components:=meta_arc.components as Dictionary
  var output:=str(recipe.output)
  if possible and int(components.get(output,0))<MagicCatalog.ARCANE_CAPACITY:
   for item in inputs:
    record.stock[item]=int(record.stock.get(item,0))-int(inputs[item])
    if int(record.stock[item])<=0:record.stock.erase(item)
   components[output]=int(components.get(output,0))+workers.size()
   meta_arc.progress=0.0
   add_reputation(map_id,1)
   produced=true
 return produced

func tick_village(delta:float)->void:
 super.tick_village(delta)
 if is_finite(delta) and delta>0 and delta<=300 and _tick_arcanists(delta):changed.emit()

func combat_class()->String:return str(main_item().get("class","melee"))
func magic_level()->int:return mini(100,1+int(sqrt(float(magic_xp)/24.0)))

func _magic_gear_stat(key:String)->float:
 var total:=0.0
 for slot in GearCatalog.SLOTS:
  var d:=GearCatalog.item(str(loadout.get(slot,"")))
  if not d.is_empty() and d.get("class","")=="magic":total+=float(d.get(key,0.0))
 return total

func max_aether()->float:return 100.0+_magic_gear_stat("aether_bonus")
func aether_regen()->float:return 4.0+_magic_gear_stat("regen_bonus")
func magic_power()->float:return 1.0+_magic_gear_stat("spell_power")+minf(0.50,float(magic_level()-1)*0.005)

func mastery_rank(spell_id:String)->int:
 return clampi(1+int(sqrt(float(spell_mastery.get(spell_id,0))/40.0)),1,5)

func spell_cost(spell_id:String)->float:
 var d:=MagicCatalog.spell(spell_id)
 if d.is_empty():return INF
 return maxf(1.0,float(d.cost)*(1.0-0.02*float(mastery_rank(spell_id)-1)))

func spell_damage(spell_id:String)->float:
 var d:=MagicCatalog.spell(spell_id)
 if d.is_empty():return 0.0
 return (7.0+float(d.tier)*3.5)*float(d.power)*magic_power()*(1.0+0.02*float(mastery_rank(spell_id)-1))

func spell_ready(spell_id:String)->bool:return float(spell_cooldowns.get(spell_id,0.0))<=0.0

func can_cast(spell_id:String)->bool:
 var d:=MagicCatalog.spell(spell_id)
 return not d.is_empty() and frontier>int(d.required) and spell_ready(spell_id) and aether>=spell_cost(spell_id)

func spend_cast(spell_id:String)->bool:
 if not can_cast(spell_id):return false
 var d:=MagicCatalog.spell(spell_id)
 aether=maxf(0.0,aether-spell_cost(spell_id))
 spell_cooldowns[spell_id]=float(d.cooldown)
 magic_xp=mini(100000000,magic_xp+5+int(d.tier))
 spell_mastery[spell_id]=mini(100000000,int(spell_mastery.get(spell_id,0))+4+int(d.tier))
 changed.emit()
 return true

func tick_magic(delta:float)->void:
 if not is_finite(delta) or delta<=0 or delta>5:return
 aether=minf(max_aether(),aether+aether_regen()*delta)
 for id in spell_cooldowns.keys():
  spell_cooldowns[id]=maxf(0.0,float(spell_cooldowns[id])-delta)
  if float(spell_cooldowns[id])<=0:spell_cooldowns.erase(id)

func equip_spell(slot:int,spell_id:String)->bool:
 var d:=MagicCatalog.spell(spell_id)
 if slot<0 or slot>=4 or d.is_empty() or frontier<=int(d.required):return false
 spell_slots[slot]=spell_id
 changed.emit()
 return true

func active_spell(slot:int=0)->String:
 return spell_slots[clampi(slot,0,3)] if spell_slots.size()==4 else "s01_0"

func add_ward(amount:float)->void:
 ward_points=minf(200.0,ward_points+maxf(0.0,amount))
 changed.emit()

func incoming_damage(amount:float)->float:
 var reduced:=super.incoming_damage(amount)
 if ward_points<=0:return reduced
 var absorbed:=minf(ward_points,reduced)
 ward_points-=absorbed
 return reduced-absorbed

func snapshot()->Dictionary:
 var d:=super.snapshot()
 d.arcane_meta=arcane_meta.duplicate(true)
 d.magic_xp=magic_xp
 d.aether=aether
 d.spell_slots=spell_slots.duplicate()
 d.spell_mastery=spell_mastery.duplicate(true)
 d.spell_cooldowns=spell_cooldowns.duplicate(true)
 d.ward_points=ward_points
 return d

func restore(data:Dictionary)->void:
 arcane_meta=data.get("arcane_meta",{}).duplicate(true)
 magic_xp=int(data.get("magic_xp",0))
 aether=float(data.get("aether",100.0))
 spell_slots=[]
 for id in data.get("spell_slots",["s01_0","s01_1","s01_2","s01_3"]):spell_slots.append(str(id))
 spell_mastery=data.get("spell_mastery",{}).duplicate(true)
 spell_cooldowns=data.get("spell_cooldowns",{}).duplicate(true)
 ward_points=float(data.get("ward_points",0.0))
 super.restore(data)
 for key in homesteads.keys():_ensure_arcane(str(key).to_int())
 aether=minf(aether,max_aether())
