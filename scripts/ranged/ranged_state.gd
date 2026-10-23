class_name RangedState
extends FrontierStrongholdState
var ammunition:Dictionary={"01_arrow":90}
var ranged_xp:int=0
func _init()->void:
 super()
 gear["r01_reed"]=1
func combat_class()->String:return str(main_item().get("class","melee"))
func ranged_level()->int:return mini(100,1+int(sqrt(float(ranged_xp)/25.0)))
func attack_damage()->float:
 if combat_class()!="ranged":return super.attack_damage()
 return (float(main_item().damage)+minf(8.0,(ranged_level()-1)*0.4))*power_scale()
func ammo_count()->int:return int(ammunition.get(str(main_item().get("ammo","")),0))
func consume_ammo()->bool:
 var id:=str(main_item().get("ammo",""))
 if combat_class()!="ranged" or ammo_count()<=0:return false
 ammunition[id]=ammo_count()-1
 if int(ammunition[id])==0:ammunition.erase(id)
 changed.emit();return true
func award_ranged_hit()->void:
 ranged_xp=mini(100000000,ranged_xp+8);changed.emit()
func supply_ammo(id:String,buy:bool)->String:
 var d:=RangedCatalog.ammo_data(id)
 if d.is_empty():return "Unknown ammunition."
 if frontier<=int(d.required):return "Clear campaign stage %d first."%int(d.required)
 if int(ammunition.get(id,0))+int(d.count)>RangedCatalog.QUIVER_LIMIT:return "This ammunition stack is full. Nothing spent."
 if buy:
  if coins<int(d.price):return "Not enough coins."
 else:
  for material in d.cost:
   if crafting_available(material)<int(d.cost[material]):return "Need "+SettlementCatalog.cost_text(d.cost)+" across local stock + pack."
 if buy:coins-=int(d.price)
 else:_spend_crafting(d.cost)
 ammunition[id]=int(ammunition.get(id,0))+int(d.count);changed.emit()
 return "Supplied %d %s."%[d.count,d.name]
func snapshot()->Dictionary:
 var data:=super.snapshot();data.ammunition=ammunition.duplicate(true);data.ranged_xp=ranged_xp;return data
func restore(data:Dictionary)->void:
 ammunition=data.get("ammunition",{}).duplicate(true);ranged_xp=int(data.get("ranged_xp",0));super.restore(data)
