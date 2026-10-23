class_name FrontierStrongholdCatalog
extends RefCounted

const WALL_SLOTS:=8
const TOWER_SLOTS:=4
const MAX_GUARD_POSTS:=3
const MAX_REPAIRERS:=2
const WALL_COST:={"Mosswood":18,"Flint":12,"Mosswood Fibre":8}
const TOWER_COST:={"Mosswood":28,"Flint":20,"Mosswood Fibre":12,"Ash Ore":4}
const GUARD_POST_COST:={"Mosswood":14,"Flint":8,"Mosswood Fibre":6}
const REPAIR_RATE:=2
const REPAIR_SECONDS:=3.0

static func wall_position(index:int)->Vector3:
 var points=[Vector3(-82,0,62),Vector3(-70,0,60),Vector3(-56,0,60),Vector3(-40,0,60),Vector3(-26,0,60),Vector3(-14,0,62),Vector3(-81,0,84),Vector3(-15,0,84)]
 return points[index] if index>=0 and index<points.size() else HomesteadCatalog.BOARD
static func wall_rotation(index:int)->float:return PI/2 if index>=6 else 0.0
static func tower_position(index:int)->Vector3:
 return [Vector3(-83,0,59),Vector3(-13,0,59),Vector3(-83,0,87),Vector3(-13,0,87)][index] if index>=0 and index<TOWER_SLOTS else HomesteadCatalog.BOARD
static func cost_text(cost:Dictionary)->String:return SettlementCatalog.cost_text(cost)
