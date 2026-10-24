class_name GearCatalog
extends RefCounted
## Legacy M7 definitions plus M15 tiered melee arsenal. ids() remains the original 24 for old-save regression compatibility.
const SLOTS := ["main", "off", "head", "chest", "hands", "legs", "boots"]
const TYPES := ["sword", "spear", "shield", "head", "chest", "hands", "legs", "boots"]
const SETS := ["Trail Scout", "Boneguard", "Iron Warden"]
const PREFIX := ["scout", "bone", "iron"]
const LABELS := {"sword":"Sword", "spear":"Spear", "shield":"Shield", "head":"Helm", "chest":"Cuirass", "hands":"Bracers", "legs":"Greaves", "boots":"Boots"}
const REQUIRED := [0, 10, 50]
const BAG_CAPACITY := 60
const TIER_SET_NAMES := ["Mossbound","Riversteel","Emberforged","Frostward","Sunscar","Riftguard","Relicforged","Stormwarden","Dreadiron","Primal"]
const WEAPON_FAMILIES := ["dagger","scimitar","longsword","battleaxe","mace","warhammer","spear","halberd","greatsword"]
const WEAPON_LABELS := {"dagger":"Dagger","scimitar":"Scimitar","longsword":"Longsword","battleaxe":"Battleaxe","mace":"Mace","warhammer":"Warhammer","spear":"Spear","halberd":"Halberd","greatsword":"Greatsword"}
const FAMILY := {
 "dagger":{"damage":0.72,"interval":0.46,"reach":1.8,"style":"stab","two":false,"animation":"sword","visual":"dagger"},
 "scimitar":{"damage":0.90,"interval":0.58,"reach":2.15,"style":"slash","two":false,"animation":"sword","visual":"curved"},
 "longsword":{"damage":1.00,"interval":0.72,"reach":2.35,"style":"slash","two":false,"animation":"sword","visual":"blade"},
 "battleaxe":{"damage":1.22,"interval":0.92,"reach":2.30,"style":"slash","two":false,"animation":"sword","visual":"axe"},
 "mace":{"damage":1.02,"interval":0.76,"reach":2.10,"style":"crush","two":false,"animation":"sword","visual":"mace"},
 "warhammer":{"damage":1.30,"interval":1.02,"reach":2.20,"style":"crush","two":false,"animation":"sword","visual":"hammer"},
 "spear":{"damage":1.08,"interval":0.88,"reach":3.35,"style":"stab","two":true,"animation":"spear","visual":"spear"},
 "halberd":{"damage":1.28,"interval":1.08,"reach":3.75,"style":"slash","two":true,"animation":"spear","visual":"halberd"},
 "greatsword":{"damage":1.42,"interval":1.16,"reach":2.85,"style":"slash","two":true,"animation":"spear","visual":"greatsword"}
}

static func ids() -> Array[String]:
 var result:Array[String]=[]
 for rank in range(3):
  for kind in TYPES: result.append(PREFIX[rank]+"_"+kind)
 return result

static func tier_ids(tier:int) -> Array[String]:
 var result:Array[String]=[]
 if tier<1 or tier>10:return result
 var prefix:="t%02d"%tier
 for family in WEAPON_FAMILIES:result.append(prefix+"_"+family)
 result.append(prefix+"_shield")
 for slot in ["head","chest","hands","legs","boots"]:result.append(prefix+"_"+slot)
 return result

static func all_ids() -> Array[String]:
 var result:=ids()
 for tier in range(1,11):result.append_array(tier_ids(tier))
 return result

static func _tier_item(id:String)->Dictionary:
 var parts:=id.split("_")
 if parts.size()!=2 or not str(parts[0]).begins_with("t") or not str(parts[0]).substr(1).is_valid_int():return {}
 var tier:=int(str(parts[0]).substr(1));var kind:=str(parts[1])
 if tier<1 or tier>10:return {}
 # Tiered gear unlocks after its own campaign tier is cleared.
 var set_name:String=TIER_SET_NAMES[tier-1];var required:int=tier*1000
 var base_damage:=8.5+tier*3.15;var price:=60*tier*tier
 var cost:Dictionary={"Mosswood":2+tier,"Flint":3+tier,"Mosswood Fibre":1+int(tier/2)}
 if tier>=2:cost["Ash Ore"]=tier*2
 if tier>=5:cost["Ancient Fragment"]=1+int((tier-4)/2)
 if WEAPON_FAMILIES.has(kind):
  var f:Dictionary=FAMILY[kind]
  return {"id":id,"rank":mini(2,int((tier-1)/3)),"tier":tier,"kind":kind,"slot":"main","name":set_name+" "+WEAPON_LABELS[kind],"damage":base_damage*float(f.damage),"interval":float(f.interval),"reach":float(f.reach),"armour":0.0,"block":0.0,"two_handed":bool(f.two),"required":required,"price":price,"sell":maxi(1,price/4),"cost":cost,"salvage_item":"Ancient Fragment" if tier>=7 else ("Ash Ore" if tier>=2 else "Flint"),"salvage_count":maxi(1,int(tier/2)),"damage_style":f.style,"animation":f.animation,"visual_family":f.visual,"class":"melee"}
 if kind=="shield":
  return {"id":id,"rank":mini(2,int((tier-1)/3)),"tier":tier,"kind":kind,"slot":"off","name":set_name+" Shield","damage":0.0,"interval":0.8,"reach":1.9,"armour":0.0,"block":minf(0.78,0.38+tier*0.035),"two_handed":false,"required":required,"price":int(price*0.72),"sell":maxi(1,int(price*0.18)),"cost":cost,"salvage_item":"Ash Ore" if tier>=2 else "Flint","salvage_count":maxi(1,int(tier/2)),"damage_style":"block","animation":"guard","visual_family":"shield","class":"melee"}
 if kind in ["head","chest","hands","legs","boots"]:
  var weights={"head":0.025,"chest":0.06,"hands":0.015,"legs":0.03,"boots":0.02}
  var armour:=float(weights[kind])*(1.0+0.19*tier)
  return {"id":id,"rank":mini(2,int((tier-1)/3)),"tier":tier,"kind":kind,"slot":kind,"name":set_name+" "+LABELS[kind],"damage":0.0,"interval":0.8,"reach":1.9,"armour":armour,"block":0.0,"two_handed":false,"required":required,"price":int(price*0.58),"sell":maxi(1,int(price*0.145)),"cost":cost,"salvage_item":"Ash Ore" if tier>=2 else "Flint","salvage_count":maxi(1,int(tier/2)),"damage_style":"armour","animation":"","visual_family":"armour","class":"melee"}
 return {}

static func arsenal_ids()->Array[String]:
 var result:=all_ids();result.append_array(RangedCatalog.ids());result.append_array(MagicCatalog.ids());return result

static func item(id:String)->Dictionary:
 var magic:=MagicCatalog.item(id)
 if not magic.is_empty():return magic
 var ranged:=RangedCatalog.item(id)
 if not ranged.is_empty():return ranged
 var tiered:=_tier_item(id)
 if not tiered.is_empty():return tiered
 var parts:=id.split("_")
 if parts.size()!=2 or not PREFIX.has(parts[0]) or not TYPES.has(parts[1]):return {}
 var rank:=PREFIX.find(parts[0]);var kind:String=parts[1];var slot:="main" if kind in ["sword","spear"] else ("off" if kind=="shield" else kind)
 var armour:=0.0
 if slot in ["head","chest","hands","legs","boots"]:armour={"head":0.025,"chest":0.06,"hands":0.015,"legs":0.03,"boots":0.02}[slot]*(rank+1)
 var cost:Dictionary={"Mosswood":3+rank*2,"Flint":3+rank*2,"Mosswood Fibre":2+rank}
 if rank>0:cost["Ash Ore"]=rank*3
 var damage:float=([11.0,17.0,24.0][rank] if kind=="sword" else [13.0,20.0,28.0][rank]) if slot=="main" else 0.0
 var price:=(30 if slot=="main" else 22)*(rank+1)*(rank+1)
 return {"id":id,"rank":rank,"tier":rank+1,"kind":kind,"slot":slot,"name":SETS[rank]+" "+LABELS[kind],"damage":damage,"interval":0.70 if kind=="sword" else 1.0,"reach":2.25 if kind=="sword" else 3.3,"armour":armour,"block":0.45+rank*0.10 if kind=="shield" else 0.0,"two_handed":kind=="spear","required":REQUIRED[rank],"price":price,"sell":maxi(1,price/4),"cost":cost,"salvage_item":"Flint" if rank==0 else ("Ash Ore" if rank==1 else "Ancient Fragment"),"salvage_count":2 if rank<2 else 1,"damage_style":"slash" if kind=="sword" else ("stab" if kind=="spear" else "armour"),"animation":"sword" if kind=="sword" else ("spear" if kind=="spear" else ""),"visual_family":"blade" if kind=="sword" else ("spear" if kind=="spear" else kind),"class":"melee"}

static func slot_name(slot:String)->String:return {"main":"Main hand","off":"Off hand","head":"Head","chest":"Chest","hands":"Hands","legs":"Legs","boots":"Boots"}.get(slot,slot)
static func cost_text(id:String)->String:
 var data:=item(id)
 if data.is_empty():return "Unknown item"
 var parts:=PackedStringArray()
 for material in data.cost:parts.append("%d %s"%[int(data.cost[material]),material])
 return " + ".join(parts)
static func reward(stage:int)->String:
 if stage<1 or stage>10000 or stage%10!=0:return ""
 var rank:=0 if stage<50 else (1 if stage<150 else 2)
 return PREFIX[rank]+"_"+TYPES[(stage/10-1)%TYPES.size()]
static func tier_reward(tier:int,index:int)->String:
 var ids_for:=tier_ids(clampi(tier,1,10));return ids_for[index%ids_for.size()] if not ids_for.is_empty() else ""
