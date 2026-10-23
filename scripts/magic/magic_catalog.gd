class_name MagicCatalog
extends RefCounted
## M17 Aetherbound: original ten-tier caster gear and fifty-spell spellbook.

const TIER_NAMES := ["Mossweave","Reedcurrent","Cinderforged","Frostglass","Sunshard","Riftbound","Relicwake","Stormcrown","Dreadveil","Primal Aether"]
const SCHOOLS := ["Cinderweave","Glassfrost","Stormsong","Rootcraft","Riftshade","Dawnward"]
const MAIN_FAMILIES := {
 "wand":{"name":"Wand","power":0.82,"interval":0.55,"reach":11.0,"two":false,"aether":12,"regen":0.8,"visual":"wand"},
 "sceptre":{"name":"Sceptre","power":1.00,"interval":0.78,"reach":12.0,"two":false,"aether":18,"regen":0.5,"visual":"sceptre"},
 "rod":{"name":"Channel Rod","power":1.08,"interval":0.90,"reach":14.0,"two":false,"aether":20,"regen":0.6,"visual":"rod"},
 "staff":{"name":"Staff","power":1.20,"interval":1.02,"reach":15.0,"two":true,"aether":30,"regen":1.0,"visual":"staff"},
 "warstaff":{"name":"Warstaff","power":1.48,"interval":1.32,"reach":14.0,"two":true,"aether":34,"regen":0.2,"visual":"warstaff"}
}
const OFF_FAMILIES := {
 "grimoire":{"name":"Grimoire","power":0.10,"aether":28,"regen":1.2,"visual":"grimoire"},
 "orb":{"name":"Aether Orb","power":0.16,"aether":18,"regen":0.7,"visual":"orb"}
}
const ARMOUR_SLOTS := ["head","chest","hands","legs","boots"]
const ARCANE_COMPONENTS := ["Aetherglass","Ember Resin","Storm Core","Rift Dust"]
const ARCANIST_SECONDS := 60.0
const ARCANE_CAPACITY := 200

const SPELL_NAMES := [
 ["Cinder Dart","Root Snare","Hearth Ward","Flow Mend","Mossstep"],
 ["Reed Lance","Mist Coil","Current Ward","Reed Mend","Riverstep"],
 ["Ashburst","Scorchbrand","Cinder Shell","Ember Mend","Flarestep"],
 ["Glass Shard","Frostbind","Mirror Veil","Crystal Mend","Glidestep"],
 ["Sunflare","Radiant Sweep","Sunward","Dawn Mend","Lightstep"],
 ["Rift Needle","Void Well","Phase Guard","Rift Mend","Phase Step"],
 ["Relic Pulse","Sigil Cage","Echo Ward","Relic Mend","Runestep"],
 ["Storm Spear","Chain Gale","Tempest Cloak","Storm Mend","Gale Step"],
 ["Dread Orb","Gravetide","Night Barrier","Shade Mend","Umbral Step"],
 ["Primal Comet","Worldbind","Apex Veil","Primal Renewal","Aether Step"]
]
const SPELL_SCHOOLS := [
 ["Cinderweave","Rootcraft","Dawnward","Rootcraft","Rootcraft"],
 ["Rootcraft","Glassfrost","Dawnward","Rootcraft","Rootcraft"],
 ["Cinderweave","Cinderweave","Dawnward","Rootcraft","Cinderweave"],
 ["Glassfrost","Glassfrost","Dawnward","Rootcraft","Glassfrost"],
 ["Dawnward","Stormsong","Dawnward","Rootcraft","Dawnward"],
 ["Riftshade","Riftshade","Dawnward","Rootcraft","Riftshade"],
 ["Riftshade","Riftshade","Dawnward","Rootcraft","Riftshade"],
 ["Stormsong","Stormsong","Dawnward","Rootcraft","Stormsong"],
 ["Riftshade","Riftshade","Dawnward","Rootcraft","Riftshade"],
 ["Cinderweave","Riftshade","Dawnward","Rootcraft","Riftshade"]
]
const SPELL_TYPES := ["projectile","aoe","ward","heal","movement"]

static func ids(tier:int=0)->Array[String]:
 var out:Array[String]=[]
 for t in range(1,11):
  if tier!=0 and tier!=t:continue
  for family in MAIN_FAMILIES:out.append("m%02d_%s"%[t,family])
  for family in OFF_FAMILIES:out.append("m%02d_%s"%[t,family])
  for slot in ARMOUR_SLOTS:out.append("m%02d_%s"%[t,slot])
 return out

static func item(id:String)->Dictionary:
 var parts:=id.split("_")
 if parts.size()!=2 or not parts[0].begins_with("m") or not parts[0].substr(1).is_valid_int():return {}
 var tier:=int(parts[0].substr(1));var kind:=str(parts[1])
 if tier<1 or tier>10 or id!="m%02d_%s"%[tier,kind]:return {}
 var cost:Dictionary={"Mosswood Fibre":4+tier,"Flint":2+tier}
 if tier>=2:cost["River Reed"]=tier
 if tier>=3:cost["Ash Ore"]=tier
 if tier>=5:cost["Ancient Fragment"]=1+int((tier-4)/2)
 if tier>=3:cost["Aetherglass"]=1+int(tier/3)
 if tier>=5:cost["Ember Resin"]=1+int((tier-4)/2)
 if tier>=7:cost["Storm Core"]=1+int((tier-6)/2)
 if tier>=9:cost["Rift Dust"]=1
 var required:=(tier-1)*1000
 var rank:=clampi(int((tier-1)/3),0,2)
 var price:=80*tier*tier
 if MAIN_FAMILIES.has(kind):
  var f:Dictionary=MAIN_FAMILIES[kind]
  return {"id":id,"rank":rank,"tier":tier,"kind":kind,"slot":"main","name":TIER_NAMES[tier-1]+" "+f.name,
   "damage":(8.0+tier*3.0)*float(f.power),"interval":float(f.interval),"reach":float(f.reach),"armour":0.0,"block":0.0,
   "two_handed":bool(f.two),"required":required,"price":price,"sell":maxi(1,price/4),"cost":cost,
   "salvage_item":"Ancient Fragment" if tier>=6 else ("Ash Ore" if tier>=3 else "River Reed"),"salvage_count":maxi(1,int(tier/2)),
   "damage_style":"aether","animation":"magic","visual_family":f.visual,"class":"magic","spell_power":float(f.power),
   "aether_bonus":int(f.aether)+tier*2,"regen_bonus":float(f.regen)}
 if OFF_FAMILIES.has(kind):
  var f:Dictionary=OFF_FAMILIES[kind]
  return {"id":id,"rank":rank,"tier":tier,"kind":kind,"slot":"off","name":TIER_NAMES[tier-1]+" "+f.name,
   "damage":0.0,"interval":0.8,"reach":1.9,"armour":0.0,"block":0.0,"two_handed":false,"required":required,
   "price":int(price*0.7),"sell":maxi(1,int(price*0.175)),"cost":cost,"salvage_item":"Ash Ore" if tier>=3 else "River Reed",
   "salvage_count":maxi(1,int(tier/2)),"damage_style":"focus","animation":"","visual_family":f.visual,"class":"magic",
   "spell_power":float(f.power),"aether_bonus":int(f.aether)+tier,"regen_bonus":float(f.regen)}
 if ARMOUR_SLOTS.has(kind):
  var weights:Dictionary={"head":0.012,"chest":0.028,"hands":0.008,"legs":0.016,"boots":0.010}
  return {"id":id,"rank":rank,"tier":tier,"kind":kind,"slot":kind,"name":TIER_NAMES[tier-1]+" "+kind.capitalize(),
   "damage":0.0,"interval":0.8,"reach":1.9,"armour":float(weights[kind])*(1.0+0.12*tier),"block":0.0,"two_handed":false,
   "required":required,"price":int(price*0.55),"sell":maxi(1,int(price*0.14)),"cost":cost,
   "salvage_item":"Ash Ore" if tier>=3 else "River Reed","salvage_count":maxi(1,int(tier/2)),
   "damage_style":"caster_armour","animation":"","visual_family":"caster_"+kind,"class":"magic","spell_power":0.012*tier,
   "aether_bonus":3+tier,"regen_bonus":0.08*tier}
 return {}

static func spell_id(tier:int,index:int)->String:return "s%02d_%d"%[tier,index]
static func spell_ids(tier:int=0)->Array[String]:
 var out:Array[String]=[]
 for t in range(1,11):
  if tier!=0 and tier!=t:continue
  for i in range(5):out.append(spell_id(t,i))
 return out

static func spell(id:String)->Dictionary:
 var parts:=id.split("_")
 if parts.size()!=2 or not parts[0].begins_with("s") or not parts[0].substr(1).is_valid_int() or not parts[1].is_valid_int():return {}
 var tier:=int(parts[0].substr(1));var index:=int(parts[1])
 if tier<1 or tier>10 or index<0 or index>=5 or id!=spell_id(tier,index):return {}
 var spell_type:String=str(SPELL_TYPES[index])
 var school:String=str(SPELL_SCHOOLS[tier-1][index])
 var power:=0.78+tier*0.24
 var cost:=8+tier*2+index*2
 var cooldown:=0.8+index*0.45
 var range:=10.0+tier*0.45
 if spell_type=="aoe":power*=0.74;range-=1.0
 if spell_type=="ward":power=0.0;cost+=3
 if spell_type=="heal":power=0.0;cost+=4
 if spell_type=="movement":power=0.0;cost+=2;range=5.0+tier*0.35
 return {"id":id,"tier":tier,"index":index,"name":SPELL_NAMES[tier-1][index],"school":school,"type":spell_type,
  "power":power,"cost":cost,"cooldown":cooldown,"range":range,"required":(tier-1)*1000,
  "duration":3.0+tier*0.4,"radius":2.6+tier*0.12}

static func school_color(school:String)->Color:
 return {"Cinderweave":Color("ef7b55"),"Glassfrost":Color("8bd5ea"),"Stormsong":Color("b7a5ff"),
  "Rootcraft":Color("8bcf78"),"Riftshade":Color("a879d6"),"Dawnward":Color("f2d889")}.get(school,Color.WHITE)


static func arcanist_recipe(map_id:int)->Dictionary:
 var region:int=FrontierHomesteadCatalog.region_for_id(map_id)
 var kind:String=str(ExpeditionCatalog.palette(region).kind)
 if kind=="rift":
  return {"output":"Rift Dust","inputs":{"Ancient Fragment":1,"Ash Ore":3}}
 if kind in ["ice","crystal"]:
  return {"output":"Storm Core","inputs":{"Ash Ore":3,"Flint":3}}
 if kind in ["lava","stone","savanna"]:
  return {"output":"Ember Resin","inputs":{"Ash Ore":2,"Mosswood Fibre":3}}
 return {"output":"Aetherglass","inputs":{"River Reed":2,"Flint":3}}
