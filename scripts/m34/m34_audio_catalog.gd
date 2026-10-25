class_name M34AudioCatalog
extends RefCounted
## Stable biome-to-ambience mapping. Audio layers do not participate in save data.

const FAMILIES:=["forest","wetland","coast","volcanic","ice_crystal","ruins_bones","rift","settlement"]

static func ambience_for_region(tier:int,region:int,in_dungeon:bool)->String:
	if tier==1 and region==0 and not in_dungeon:return "settlement"
	var palette:Dictionary=ExpeditionCatalog.palette(region)
	match str(palette.get("kind","forest")):
		"marsh":return "wetland"
		"coast":return "coast"
		"lava":return "volcanic"
		"ice","crystal":return "ice_crystal"
		"bones","ruins","stone":return "ruins_bones"
		"rift":return "rift"
		_:return "forest"
