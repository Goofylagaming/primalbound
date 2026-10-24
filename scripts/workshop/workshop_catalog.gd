class_name WorkshopCatalog
extends RefCounted
## M18: physical workshop queue progression.

const MAX_LEVEL := 3
const MAX_BATCH := 10
const COMPLETED_CAPACITY := 20
const QUEUE_CAPACITY := [0,3,6,10]
const ACTIVE_SLOTS := [0,1,1,2]
const SPEED := [0.0,1.0,1.35,1.75]
const UPGRADE_COINS := [0,0,250,750]
const UPGRADE_COSTS := {
 2:{"Mosswood":30,"Flint":20,"Mosswood Fibre":15},
 3:{"Mosswood":60,"Flint":40,"Ash Ore":12,"Ancient Fragment":2}
}

static func queue_capacity(level:int)->int:return QUEUE_CAPACITY[clampi(level,1,MAX_LEVEL)]
static func active_slots(level:int)->int:return ACTIVE_SLOTS[clampi(level,1,MAX_LEVEL)]
static func speed(level:int)->float:return SPEED[clampi(level,1,MAX_LEVEL)]
static func upgrade_cost(level:int)->Dictionary:return UPGRADE_COSTS.get(level,{}).duplicate(true)
static func upgrade_coins(level:int)->int:return UPGRADE_COINS[clampi(level,1,MAX_LEVEL)]

static func gear_seconds(data:Dictionary)->float:
 var tier:=int(data.get("tier",1))
 var combat_class:String=str(data.get("class","melee"))
 return 28.0+tier*4.0+(8.0 if combat_class=="magic" else (4.0 if combat_class=="ranged" else 0.0))

static func job_seconds(kind:String,data:Dictionary={}) -> float:
 if kind=="gear":return gear_seconds(data)
 if kind=="ammo":return 18.0
 if kind=="dressing":return 12.0
 return 30.0
