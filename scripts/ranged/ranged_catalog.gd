class_name RangedCatalog
extends RefCounted
# Original balance and names; seven distinct release rhythms across ten campaign tiers.
const FAMILIES := {
 "reed":{"name":"Reedrunner", "category":"Shortbow", "damage":0.78, "interval":0.68, "reach":11.0, "ammo":"arrow", "two":true},
 "horizon":{"name":"Horizon Arc", "category":"Longbow", "damage":1.18, "interval":1.12, "reach":14.0, "ammo":"arrow", "two":true},
 "latch":{"name":"Latchcaster", "category":"Crossbow", "damage":1.12, "interval":1.04, "reach":12.0, "ammo":"bolt", "two":false},
 "siege":{"name":"Cragspanner", "category":"Heavy crossbow", "damage":1.65, "interval":1.62, "reach":13.0, "ammo":"bolt", "two":true},
 "shard":{"name":"Whisper Shards", "category":"Thrown knives", "damage":0.49, "interval":0.43, "reach":8.0, "ammo":"shard", "two":false},
 "talon":{"name":"Gale Talons", "category":"Thrown axes", "damage":0.99, "interval":0.88, "reach":9.0, "ammo":"talon", "two":false},
 "spine":{"name":"Skyspines", "category":"Javelins", "damage":1.40, "interval":1.34, "reach":12.0, "ammo":"spine", "two":false}
}
const AMMO := {"arrow":"Flight Shafts", "bolt":"Latch Darts", "shard":"Whisper Charges", "talon":"Talon Charges", "spine":"Skyspine Charges"}
const QUIVER_LIMIT := 999
static func ids(tier:int=0)->Array[String]:
 var result:Array[String]=[]
 for t in range(1,11):
  if tier!=0 and tier!=t:continue
  for family in FAMILIES:result.append("r%02d_%s"%[t,family])
 return result
static func item(id:String)->Dictionary:
 var parts:=id.split("_")
 if parts.size()!=2 or not parts[0].begins_with("r") or not parts[0].substr(1).is_valid_int():return {}
 var t:=int(parts[0].substr(1));var family:=str(parts[1])
 if t<1 or t>10 or not FAMILIES.has(family) or id!="r%02d_%s"%[t,family]:return {}
 var f:Dictionary=FAMILIES[family];var cost:Dictionary={"Mosswood":4+t,"Flint":3+t,"Mosswood Fibre":3+t}
 if t>=2:cost["Ash Ore"]=t*2
 if t>=5:cost["Ancient Fragment"]=1+int((t-4)/2)
 var price:=70*t*t
 return {"id":id,"rank":mini(2,int((t-1)/3)),"tier":t,"kind":family,"slot":"main","name":GearCatalog.TIER_SET_NAMES[t-1]+" "+f.name,"category":f.category,"damage":(8.0+t*3.0)*float(f.damage),"interval":f.interval,"reach":f.reach,"armour":0.0,"block":0.0,"two_handed":f.two,"required":(t-1)*1000,"price":price,"sell":price/4,"cost":cost,"salvage_item":"Ash Ore" if t>=2 else "Flint","salvage_count":maxi(1,t/2),"damage_style":"pierce","animation":"ranged","visual_family":family,"class":"ranged","ammo":"%02d_%s"%[t,f.ammo],"projectile_speed":24.0 if family in ["shard","talon","spine"] else 34.0}
static func ammo_data(id:String)->Dictionary:
 var parts:=id.split("_")
 if parts.size()!=2 or not parts[0].is_valid_int():return {}
 var t:=int(parts[0]);var kind:=str(parts[1])
 if t<1 or t>10 or not AMMO.has(kind) or id!="%02d_%s"%[t,kind]:return {}
 var cost:Dictionary={"Mosswood":2,"Flint":2,"Mosswood Fibre":1}
 if t>=2:cost["Ash Ore"]=t
 return {"name":GearCatalog.TIER_SET_NAMES[t-1]+" "+AMMO[kind],"tier":t,"cost":cost,"price":8+4*t,"count":30,"required":(t-1)*1000}
