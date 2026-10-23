class_name FrontierTradeArt
extends RefCounted
## Regional dressing and non-blocking defence presentation over M12 settlement geometry.

static func dress(world: Node) -> void:
	if world.in_dungeon: return
	var s := world.fstate as FrontierTradeState
	var style := FrontierTradeCatalog.style_for_map(s.active_map_id())
	var art: WorldArt = world.scenery
	# Regional identity strip around the local build area.
	art.box(art, Vector3(-48,0.018,88), Vector3(64,0.025,1.2), style.trim)
	for x in [-78.0,-62.0,-46.0,-30.0,-16.0]:
		art.post(art, Vector3(x,1.15,88), 0.10, 2.3, style.trim)
		art.box(art, Vector3(x,2.0,88), Vector3(0.75,0.65,0.08), style.banner)
	world._label3("%s / REP %d / DEF %d" % [str(style.name).to_upper(), s.reputation_level(), s.defense_score()], Vector3(-48,3.1,88), style.banner, 20)
	# Defence groundwork is visible but deliberately non-blocking until raids are implemented.
	var level := int(s.meta().defense)
	for rank in range(level):
		var z := 62.0 + rank * 2.0
		for x in range(-80, -14, 8): art.post(art, Vector3(x,1.0,z), 0.13, 2.0, style.trim)
	if level >= 2:
		for pos in [Vector3(-82,0,65),Vector3(-14,0,65)]:
			art.post(art,pos+Vector3(0,2.0,0),0.35,4.0,style.trim)
			art.box(art,pos+Vector3(0,4.0,0),Vector3(2.4,0.35,2.4),style.banner)
