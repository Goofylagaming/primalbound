class_name FrontierSiegeArt
extends RefCounted

static func dress(world:Node)->void:
	if world.in_dungeon:return
	var s:=world.fstate as FrontierSiegeState;var style:=FrontierTradeCatalog.style_for_map(s.active_map_id());var art:WorldArt=world.scenery
	# Purchased storage is represented by a growing supply yard without occupying a build plot.
	var storage:=s.storage_upgrade_level()
	for i in range(storage):
		var x:=-10.0-float(i%3)*3.0;var z:=73.0+float(i/3)*3.0
		art.box(art,Vector3(x,0.65,z),Vector3(2.2,1.3,2.2),style.trim)
	world._label3("SUPPLY +%d" % (storage*FrontierSiegeCatalog.STORAGE_STEP),Vector3(-14,2.6,76),style.banner,16)
	# Guard posts make M14 fortifications read as active rather than decorative groundwork.
	if int(s.meta().defense)>0 or s.guard_count()>0:
		for pos in [Vector3(-81,0,62),Vector3(-15,0,62)]:
			art.post(art,pos+Vector3(0,1.8,0),0.28,3.6,style.trim)
			art.box(art,pos+Vector3(0,3.5,0),Vector3(2.0,0.25,2.0),style.banner)
	world._label3("GUARDS %d / RAID W-L %d-%d" % [s.guard_count(),s.raid_wins(),s.raid_losses()],Vector3(-48,2.3,60),style.banner,16)
