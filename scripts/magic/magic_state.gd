class_name MagicState
extends RangedState

var magic_xp:int=0
var aether:float=100.0
var spell_slots:Array[String]=["s01_0","s01_1","s01_2","s01_3"]
var spell_mastery:Dictionary={}
var spell_cooldowns:Dictionary={}
var ward_points:float=0.0

func _init()->void:
 super()
 gear["m01_wand"]=1
 gear["m01_grimoire"]=1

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
 d.magic_xp=magic_xp
 d.aether=aether
 d.spell_slots=spell_slots.duplicate()
 d.spell_mastery=spell_mastery.duplicate(true)
 d.spell_cooldowns=spell_cooldowns.duplicate(true)
 d.ward_points=ward_points
 return d

func restore(data:Dictionary)->void:
 magic_xp=int(data.get("magic_xp",0))
 aether=float(data.get("aether",100.0))
 spell_slots=[]
 for id in data.get("spell_slots",["s01_0","s01_1","s01_2","s01_3"]):spell_slots.append(str(id))
 spell_mastery=data.get("spell_mastery",{}).duplicate(true)
 spell_cooldowns=data.get("spell_cooldowns",{}).duplicate(true)
 ward_points=float(data.get("ward_points",0.0))
 super.restore(data)
 aether=minf(aether,max_aether())
