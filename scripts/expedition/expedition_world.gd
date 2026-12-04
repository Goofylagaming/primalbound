extends "res://scripts/sanctuary/sanctuary_world.gd"
## M6: all 20 biomes in all 10 tiers. M3/M5 test scenes and save paths stay intact.
var tier := 1
var companion_refresh_queued := false

func _ready() -> void:
	name = "PrimalboundExpeditions"
	fstate = ExpeditionState.new()
	frontier_store = ExpeditionSave.new()
	state = fstate
	var args := OS.get_cmdline_user_args()
	testing = (
		args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-capture") or args.has("--expedition-travel-test")
		or args.has("--heightmap-region")
		or args.has("--frontier-reload")
		or args.has("--frontier-capture")
		or args.has("--sanctuary-test")
		or args.has("--sanctuary-reload")
		or args.has("--sanctuary-capture")
	)
	_create_environment()
	_build_zone()
	_create_actors()
	player.state = fstate
	player.move_speed = 8.0
	player.acceleration = 24.0
	player.chase_distance = 85
	companion.teleport_distance = 38
	apply_active_companion()
	_reset_actor_positions()
	_create_camera()
	camera_controller.max_zoom = 28
	camera_controller.min_zoom = 7
	camera_controller.set_zoom(19)
	hud = ExpeditionHUD.new()
	add_child(hud)
	hud.setup(self)
	audio = FeedbackAudio.new()
	audio.world = self
	add_child(audio)
	feedback = InteractionFeedback.new()
	feedback.world = self
	add_child(feedback)
	player.status_changed.connect(_on_status_audio)
	fstate.changed.connect(_on_progress_changed)
	get_tree().auto_accept_quit = false
	if not await _await_navigation():
		return
	ready_for_play = true
	if not testing:
		load_progress(false)

func _build_zone() -> void:
	zone_serial+=1
	points.clear();resources.clear();enemies.clear();map_paths.clear();floor_rects.clear();dungeon_wins.clear()
	service_point=null
	pending_spawn=false
	cache_claimed=false
	zone_root=Node3D.new()
	zone_root.name="Dungeon" if in_dungeon else ExpeditionCatalog.NAMES[region].replace(" ", "")
	add_child(zone_root)
	scenery=WorldArt.new()
	zone_root.add_child(scenery)
	scenery.rng.seed=500 + ExpeditionCatalog.map_id(tier, region)
	_create_frontier_ground()
	if in_dungeon: _build_dungeon()
	else:
		floor_rects.append(Rect2(-88,-88,176,176))
		_build_town()
		_build_routes()
		_build_landscape()
	if preload("res://scripts/expedition/heightmap_region.gd").applies(self):
		preload("res://scripts/expedition/heightmap_region.gd").bake_navigation(self)
	else:
		_build_navigation()
	marker=MeshInstance3D.new()
	var ring:=TorusMesh.new()
	ring.inner_radius=0.4;ring.outer_radius=0.53
	marker.mesh=ring
	marker.material_override=PrimalPalette.material(PrimalPalette.AMBER)
	marker.scale.y=0.2
	marker.hide()
	zone_root.add_child(marker)
	var environment: Environment = get_node("WorldEnvironment").environment
	var palette := ExpeditionCatalog.palette(region)
	environment.background_color = palette.sky
	environment.fog_light_color = Color("253e3a") if in_dungeon else palette.sky
	environment.fog_density = 0.005 if in_dungeon else 0.0025
	environment.ambient_light_energy = 0.40 if in_dungeon else 0.5
	get_node("Sunlight").light_energy = 0.35 if in_dungeon else 0.6
	get_node("Sunlight").light_color = Color("b8cecf") if in_dungeon else Color("fff3e0")
func _create_frontier_ground() -> void:
	if preload("res://scripts/expedition/heightmap_region.gd").applies(self):
		preload("res://scripts/expedition/heightmap_region.gd").build_ground(self)
		return
	var ground:=VisualFactory.add_static_box(zone_root,"Ground",Vector3(180,0.4,180),Vector3(0,-0.2,0),Color("566e4d"),1)
	var mat:=ShaderMaterial.new()
	mat.shader=load("res://assets/expedition_ground.gdshader")
	var low: Color = ExpeditionCatalog.palette(region).low
	var high: Color = ExpeditionCatalog.palette(region).high
	if in_dungeon:
		low=Color("333c38");high=Color("62685d")
	mat.set_shader_parameter("low_color",low)
	mat.set_shader_parameter("high_color",high)
	for child in ground.get_children():
		if child is MeshInstance3D: child.material_override=mat
	for z in [-89,89]:
		scenery.block(Vector3(0,1,z),Vector3(180,2,1))
	for x in [-89,89]:
		scenery.block(Vector3(x,1,0),Vector3(1,2,180))

func _build_town() -> void:
	var town: String=ExpeditionCatalog.TOWNS[region]
	var ground_color: Color = ExpeditionCatalog.palette(region).high.darkened(0.1)
	scenery.box(scenery,Vector3(-48,0.015,44),Vector3(39,0.025,32),ground_color)
	for i in range(12):
		scenery.box(scenery,Vector3(-66+i*3,0.035,44),Vector3(0.06,0.02,31),ground_color.darkened(0.18))
	for pos in [Vector3(-64,0,28),Vector3(-48,0,25),Vector3(-31,0,32),Vector3(-65,0,61),Vector3(-31,0,61)]:
		scenery.hut(pos,Vector3(8,3,7),town+"House")
	scenery.awning(Vector3(-56,0,41))
	for pos in [Vector3(-67,0,42),Vector3(-40,0,36),Vector3(-39,0,56),Vector3(-60,0,53)]: scenery.lantern(pos)
	_point("merchant",town + " / Merchant",Vector3(-55,0,42))
	_point("bank","Shared Town Storage",Vector3(-38,0,42))
	_point("smith","Outfitter / Packs & Crafting",Vector3(-61,0,35))
	_point("keeper","Town Keeper / Survey Contract",Vector3(-48,0,34))
	_point("camp","Resting Fire / Free Healing",Vector3(-38,0,53))
	_point("atlas","Waystone / World Atlas",Vector3(-49,0,52))
	_point("gate","Caravan Road / Other Towns",Vector3(-72,0,44))
	_label3(town.to_upper(),Vector3(-48,5,26),Color("f0d99f"),44)
	# Selected CC0 assets from KayKit's free dungeon pack dress merchants and storage.
	FreeProps.add(scenery,"table",Vector3(-57,0,40),1.0,PI/2)
	FreeProps.add(scenery,"coins",Vector3(-57.8,1.0,40),0.35)
	for i in range(3): FreeProps.add(scenery,"bottle",Vector3(-56.3+i*0.4,1.0,40),0.45)
	for pos in [Vector3(-58,0,38),Vector3(-42,0,41),Vector3(-34,0,53)]:
		FreeProps.add(scenery,"barrel",pos,1.25)
		# Same collision/nav obstruction dimensions used to prevent invisible blockers.
		scenery.block(pos+Vector3(0,0.65,0),Vector3(1.2,1.3,1.2))
	FreeProps.add(scenery,"crates",Vector3(-40,0,39),1.8)
	scenery.block(Vector3(-40,0.9,39),Vector3(1.8,1.8,1.9))
	FreeProps.add(scenery,"trunk",Vector3(-62,0,33),0.85)
	FreeProps.add(scenery,"banner",Vector3(-48,1.7,29),2.0)
	FreeProps.add(scenery,"shelf",Vector3(-62,0.9,30.5),0.35)
	# Town gate and pennants: non-blocking overhead span, solid side posts.
	for x in [-31,-23]:
		scenery.box(scenery,Vector3(x,2,40),Vector3(0.5,4,0.5),Color("74533a"))
		scenery.block(Vector3(x,2,40),Vector3(0.5,4,0.5))
	scenery.box(scenery,Vector3(-27,4.1,40),Vector3(8.6,0.4,0.65),Color("826c46"))
	for i in range(5):
		scenery.box(scenery,Vector3(-30+i*1.5,3.5,40),Vector3(0.55,0.8,0.03),PrimalPalette.AMBER if i%2 else PrimalPalette.FOREST_GREEN)

	_label3("TIER %d / %s" % [tier, ExpeditionCatalog.TIER_NAMES[tier-1]], Vector3(-48,7,26), Color("e4c575"), 28)
	if region == 0:
		_point("sanctuary", "Sanctuary Lodge / Companion Roster", Vector3(-66,0,52))
		scenery.box(scenery, Vector3(-66,0.02,52), Vector3(9,0.04,7), Color("59664b"))
		_label3("THE SANCTUARY", Vector3(-66,4.2,49), Color("f0d99f"), 32)

func _point(kind: String, title: String, pos: Vector3, index: int = 0) -> FrontierPoint:
	var point := ExpeditionPoint.new()
	point.kind = kind; point.display_name = title; point.position = pos
	point.index = index; point.adventure = self
	zone_root.add_child(point); points.append(point)
	return point

func camps() -> Array:
	return ExpeditionCatalog.camps(tier, region)

func _build_routes() -> void:
	var locations := camps()
	_path([Vector3(-48,0,44), Vector3(-27,0,42), locations[0]])
	for i in range(4): _path([locations[i], locations[i+1]])
	_path([locations[0], locations[4]])
	_path([Vector3(-48,0,44), Vector3(-74,0,24), CampaignCatalog.SPECIAL_POINT])
	_path([locations[2], Vector3(70,0,-34), CampaignCatalog.DUNGEON_POINT])
	for i in range(5):
		var p: Vector3 = locations[i]
		var first := ExpeditionCatalog.first_stage(tier, region) + i * 10
		_point("route", "%s / %d-%d" % [ExpeditionCatalog.route_name(region,i), first, first+9], p, i)
		scenery.box(scenery, p+Vector3(3,0.014,0), Vector3(15,0.02,13), ExpeditionCatalog.palette(region).low.darkened(0.1))
		scenery.lantern(p+Vector3(-3,0,-2))
		for j in range(2):
			_resource("r%d_%d" % [i,j], ["Mosswood Fibre","Mosswood","Flint"][(i+j)%3], ["Foraging","Woodcraft","Quarrying"][(i+j)%3], ["Wild Fern","Fallen Timber","Flint Outcrop"][(i+j)%3], p+Vector3(-5,0,6+j*3))
	var special := CampaignCatalog.SPECIAL_POINT
	_point("special", ExpeditionCatalog.SPECIALS[region], special)
	for i in range(6):
		var angle := i * TAU / 6
		scenery.rock(scenery, special+Vector3(cos(angle)*5,0,sin(angle)*5), Vector3(0.7,1.7+0.1*tier,0.7), ExpeditionCatalog.palette(region).prop, 800+i)
	var entrance := CampaignCatalog.DUNGEON_POINT
	for x in [-3,3]:
		scenery.rock(scenery, entrance+Vector3(x,0,-1.2), Vector3(2,3.5,2), ExpeditionCatalog.palette(region).prop, 920+x)
		scenery.block(entrance+Vector3(x,1.5,-1.2), Vector3(2.5,3,2.5))
	scenery.box(scenery, entrance+Vector3(0,3.3,-1.2), Vector3(6,0.75,2.8), Color("667064"))
	_point("dungeon", ExpeditionCatalog.DUNGEONS[region], entrance)
	_resource("town_fibre","Mosswood Fibre","Foraging","Fern Patch",Vector3(-25,0,49))
	_resource("town_wood","Mosswood","Woodcraft","Timber Pile",Vector3(-21,0,43))
	_resource("town_flint","Flint","Quarrying","Flint Deposit",Vector3(-23,0,34))
	_resource("regional_ore","Ash Ore","Quarrying","Mineral Vein",Vector3(76,0,51))
	_resource("regional_reed","River Reed","Foraging","Reed Patch",Vector3(-78,0,-48))

func _build_landscape() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 91000 + ExpeditionCatalog.map_id(tier, region) * 7919
	var palette := ExpeditionCatalog.palette(region)
	var kind: String = palette.kind
	# Coarse props with matching footprints; keep authored routes/services clear.
	for i in range(100):
		var p := Vector3(rng.randf_range(-83,83),0,rng.randf_range(-83,83))
		if _near_route(p): continue
		var h := rng.randf_range(1.2,3.7)
		if kind in ["forest", "marsh"]:
			scenery.tree(p, i, rng.randf_range(0.8,1.25))
		elif kind in ["crystal", "rift", "ice"]:
			var crystal := scenery.post(scenery, p+Vector3(0,h/2,0), 0.8, h, palette.prop, 0.06)
			crystal.rotation.y = rng.randf()*TAU
			scenery.block(p+Vector3(0,h/2,0),Vector3(1.6,h,1.6))
		elif kind in ["ruins", "bones"]:
			scenery.post(scenery, p+Vector3(0,h/2,0),0.35,h,palette.prop)
			scenery.box(scenery,p+Vector3(0,h,0),Vector3(1.4,0.3,0.8),palette.prop)
			scenery.block(p+Vector3(0,h/2,0),Vector3(0.8,h,0.8))
		elif kind == "savanna" and i % 3 == 0:
			scenery.tree(p, i, 0.75)
		else:
			scenery.rock(scenery,p,Vector3(1.3,h,1.1),palette.prop,i+100)
			scenery.block(p+Vector3(0,h/2,0),Vector3(1.7,h,1.5))
	# Small shallow pools / lava basins kept off trails. Footprints match physics.
	for i in range(4):
		var p := Vector3(-65+i*42,0,-72)
		if _near_route(p): continue
		var color := Color("d47435") if kind == "lava" else Color("456e7c")
		scenery.box(scenery,p+Vector3(0,0.03,0),Vector3(9,0.04,7),color)
		scenery.block(p+Vector3(0,0.4,0),Vector3(9,0.8,7))
	for i in range(24):
		var angle := i * TAU / 24
		scenery.rock(scenery,Vector3(cos(angle)*104,-2,sin(angle)*104),Vector3(15,rng.randf_range(7,14),12),palette.low,1200+i)
	# Tier landmarks make the tier visible even without the HUD.
	for i in range(tier):
		scenery.post(scenery,Vector3(-18+i*2,1.5,66),0.25,3,PrimalPalette.AMBER,0.05)
	_ground_details(rng)

func _ground_details(rng: RandomNumberGenerator) -> void:
	var triangle := PrismMesh.new()
	triangle.size = Vector3(0.18,0.4,0.14)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.mesh = triangle
	mm.instance_count = 900
	var palette := ExpeditionCatalog.palette(region)
	for i in range(mm.instance_count):
		var p := Vector3(rng.randf_range(-85,85),0.14,rng.randf_range(-85,85))
		var scale_value := rng.randf_range(0.6,1.4)
		if _near_route(p): scale_value = 0
		mm.set_instance_transform(i,Transform3D(Basis(Vector3.UP,rng.randf()*TAU).scaled(Vector3.ONE*scale_value),p))
		mm.set_instance_color(i,palette.high)
	var grass := MultiMeshInstance3D.new()
	grass.multimesh = mm
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.roughness = 1
	grass.material_override = mat
	grass.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	zone_root.add_child(grass)

func _build_dungeon() -> void:
	floor_rects.assign([Rect2(-6,-68,12,138),Rect2(-36,5,31,26),Rect2(5,-31,31,26),Rect2(-22,-70,44,28)])
	for rect in floor_rects:
		for x in range(int(rect.position.x)+2,int(rect.end.x),4):
			for z in range(int(rect.position.y)+2,int(rect.end.y),4):
				FreeProps.add(scenery,"floor",Vector3(x,-0.12,z),0.15)
	# Main corridor with side passages; side-room sentries must both fall.
	for segment in [Vector3(-6,2,50),Vector3(-6,2,-30),Vector3(6,2,33),Vector3(6,2,-37)]:
		var length: float=36 if segment==Vector3(-6,2,50) else (70 if segment==Vector3(-6,2,-30) else (76 if segment==Vector3(6,2,33) else 10))
		_wall(segment,Vector3(1,4,length))
	_wall(Vector3(0,2,70),Vector3(13,4,1))
	for spec in [[Vector3(-36,2,18),Vector3(1,4,27)],[Vector3(-21,2,5),Vector3(31,4,1)],[Vector3(-21,2,31),Vector3(31,4,1)],[Vector3(36,2,-18),Vector3(1,4,27)],[Vector3(21,2,-31),Vector3(31,4,1)],[Vector3(21,2,-5),Vector3(31,4,1)],[Vector3(0,2,-70),Vector3(45,4,1)],[Vector3(-22,2,-56),Vector3(1,4,28)],[Vector3(22,2,-56),Vector3(1,4,28)],[Vector3(-14,2,-42),Vector3(16,4,1)],[Vector3(14,2,-42),Vector3(16,4,1)]]:
		_wall(spec[0],spec[1])
	_path([Vector3(0,0,62),Vector3(0,0,18),Vector3(-26,0,18)])
	_path([Vector3(0,0,18),Vector3(0,0,-18),Vector3(26,0,-18)])
	_path([Vector3(0,0,-18),Vector3(0,0,-55)])
	for z in range(-62,66,14):
		scenery.lantern(Vector3(4,0,z))
	for x in [-16,16]:
		for z in [-64,-49]:
			FreeProps.add(scenery,"pillar",Vector3(x,0,z),3.2)
			scenery.block(Vector3(x,1.6,z),Vector3(1.2,3.2,1.2))
	for pos in [Vector3(-33,0,8),Vector3(33,0,-28),Vector3(-19,0,-66)]:
		FreeProps.add(scenery,"rubble",pos,0.8)
	for z in [-35,-3,36,56]: FreeProps.add(scenery,"torch",Vector3(5.4,1.5,z),1.2,-PI/2)
	_point("exit","Return to "+ExpeditionCatalog.TOWNS[region],Vector3(0,0,65))
	_point("cache","Guardian Reliquary / Clear All Sentries",Vector3(0,0,-65))
	_label3(ExpeditionCatalog.DUNGEONS[region].to_upper(),Vector3(0,4,58),Color("dbca9c"),34)
	_resource("relic_a","Ancient Fragment","Quarrying","Ancient Fragment",Vector3(-28,0,27))
	_resource("relic_b","Ancient Fragment","Quarrying","Ancient Fragment",Vector3(29,0,-27))
	if tier > (fstate as ExpeditionState).earned_tier():
		_label3("SURVEY ONLY / Complete earlier tiers to unlock combat", Vector3(0,3,40), Color("e4c575"), 26)
		return
	for i in range(3):
		var enemy:=_make_enemy()
		enemy.adventure=self;enemy.dungeon_room=i;enemy.stage=0;enemy.boss=i==2
		enemy.enemy_id="dungeon_%d_%d_%d" % [tier,region,i]
		enemy.display_name=("Archive Guardian" if region==2 else ("Embervault Warden" if region==1 else "Rootbound Guardian")) if i==2 else "Chamber Sentry"
		enemy.configured_hp=((115 + region*3) if i==2 else (48 + region*2)) * (1 + (tier-1)*0.65)
		enemy.hit_damage=((7 + region*0.1) if i==2 else (4 + region*0.07)) * (1 + (tier-1)*0.12)
		enemy.position=[Vector3(-27,0,17),Vector3(27,0,-17),Vector3(0,0,-55)][i]
		zone_root.add_child(enemy);enemies.append(enemy)


func request_travel(target_tier: int, target_region: int) -> bool:
	if not ExpeditionCatalog.valid_map(target_tier, target_region):
		player.emit_status("Invalid expedition destination.")
		return false
	if transitioning or not ready_for_play or pending_spawn or in_combat():
		player.emit_status("Finish the encounter or retreat before travelling.")
		return false
	transitioning = true
	call_deferred("_travel", target_tier, target_region)
	return true

func _travel(target_tier: int, target_region: int) -> void:
	tier = target_tier
	await _switch_zone(target_region, false)

func request_zone(index: int, dungeon: bool) -> bool:
	if not ExpeditionCatalog.valid_map(tier, index) or transitioning or pending_spawn or in_combat(): return false
	if dungeon and (in_dungeon or index != region or not service_near("dungeon")): return false
	transitioning = true
	call_deferred("_switch_zone", index, dungeon)
	return true

func _switch_zone(index: int, dungeon: bool, persist: bool = true) -> void:
	transitioning = true
	player.cancel_action()
	player.set_physics_process(false); companion.set_physics_process(false); feedback.set_physics_process(false)
	hud.modal.hide(); hud.atlas_panel.hide()
	if is_instance_valid(zone_root):
		remove_child(zone_root)
		zone_root.free()
	region = index; in_dungeon = dungeon
	(fstate as ExpeditionState).visit_map(tier, region)
	_build_zone()
	_reset_actor_positions()
	if not await _await_navigation(): return
	player.global_position = WorldNavigation.nearest(player,player.global_position)+Vector3(0,0.15,0)
	player.set_physics_process(true); companion.set_physics_process(true); feedback.set_physics_process(true)
	transitioning = false
	hud.refresh()
	player.emit_status("Entered %s / %s. R: local routes. TAB: all tiers." % [ExpeditionCatalog.map_title(tier,region), ExpeditionCatalog.DUNGEONS[region] if dungeon else ExpeditionCatalog.TOWNS[region]])
	if persist: save_progress(false)

func next_at_camp(group: int) -> int:
	if group < 0 or group > 4: return -1
	var first := ExpeditionCatalog.first_stage(tier, region) + group * 10
	if fstate.frontier < first: return -1
	return mini(fstate.frontier, first+9)

func begin_stage(group: int) -> bool:
	if transitioning or not ready_for_play or pending_spawn or in_dungeon or in_combat() or group < 0 or group > 4: return false
	var stage := next_at_camp(group)
	if stage < 1:
		player.emit_status("Survey map: clear earlier campaign encounters to unlock combat here.")
		return false
	if player.global_position.distance_to(camps()[group]) > 3:
		player.emit_status("Approach the route marker first.")
		return false
	pending_spawn = true
	player.cancel_action()
	call_deferred("_spawn_stage", stage, zone_serial)
	return true

func _spawn_stage(stage: int, serial: int) -> void:
	if serial != zone_serial: return
	pending_spawn = false
	_dismiss_stage_enemies()
	var info := ExpeditionCatalog.encounter(stage)
	if info.is_empty(): return
	var enemy := _make_enemy()
	enemy.adventure=self; enemy.stage=stage; enemy.boss=info.boss
	enemy.enemy_id="stage_%d" % stage; enemy.display_name="%d / %s" % [stage,info.name]
	enemy.configured_hp=info.hp; enemy.hit_damage=info.damage
	enemy.position = camps()[int(info.group)] + Vector3(6,0,-2)
	zone_root.add_child(enemy); enemies.append(enemy)
	player.emit_status("Stage %d: %s. Click to attack." % [stage,info.name])

func claim_dungeon_cache() -> bool:
	if tier > (fstate as ExpeditionState).earned_tier() or not in_dungeon or dungeon_wins.size()!=3 or cache_claimed or not service_near("cache"):
		player.emit_status("Defeat all three guardians in an earned tier. One reliquary claim per run.")
		return false
	cache_claimed = true
	var first := (fstate as ExpeditionState).clear_map_dungeon(tier,region)
	hud.show_dialogue("Tier %d / %s complete. %s
Return via the entrance or atlas outside combat." % [tier,ExpeditionCatalog.DUNGEONS[region],"First-clear seal and %d coins." % (150*tier) if first else "Replay: %d coins." % (20*tier)])
	save_progress(false)
	return true

func claim_tier(t: int) -> void:
	if not service_near("keeper"):
		player.emit_status("Approach a town keeper outside combat.")
		return
	player.emit_status((fstate as ExpeditionState).claim_tier(t))
	save_progress(false)

func direction_hint() -> String:
	if in_dungeon:
		return "DUNGEON / %d of 3 defeated" % dungeon_wins.size() if tier <= (fstate as ExpeditionState).earned_tier() else "SURVEY ONLY / Earlier tiers unlock these guardians."
	if fstate.frontier > 10000: return "All campaign encounters cleared. Explore or replay routes."
	var info := ExpeditionCatalog.encounter(fstate.frontier)
	if int(info.tier)!=tier or int(info.biome)!=region:
		return "SURVEY / Next campaign: Tier %d, %s
TAB: use 'Go to campaign town'." % [info.tier,ExpeditionCatalog.NAMES[int(info.biome)]]
	return "Next route marker: %dm
R: click its marker to walk there." % roundi(player.global_position.distance_to(camps()[int(info.group)]))

func _on_progress_changed() -> void:
	dirty = true
	if not companion_refresh_queued:
		companion_refresh_queued = true
		call_deferred("_refresh_companion_stats")

func _refresh_companion_stats() -> void:
	companion_refresh_queued = false
	if not is_instance_valid(companion): return
	var profile := (fstate as ExpeditionState).active_profile()
	# Update stats without rebuilding the model or resetting a pending attack.
	if companion.get("companion_id") == str(profile.id):
		companion.set("attack_power",float(profile.damage))
	else: apply_active_companion()

func snapshot() -> Dictionary:
	var p := player.global_position
	return {"version":ExpeditionSave.EXPEDITION_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual: bool = true) -> bool:
	if transitioning or not ready_for_play or pending_spawn or in_combat():
		if manual: player.emit_status("Leave combat before saving. Your last checkpoint is safe.")
		return false
	if testing: return true
	if save_blocked:
		if manual: player.emit_status("Unreadable M6 save protected. New expedition requires confirmation.")
		return false
	var ok := frontier_store.write_save(snapshot())
	hud.save_status = "M6 saved locally / " + Time.get_time_string_from_system() if ok else "SAVE FAILED / Previous save retained"
	if manual or not ok: player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual: bool = true) -> bool:
	if transitioning or pending_spawn or in_combat(): return false
	var data := frontier_store.load_save()
	if data.is_empty():
		save_blocked = FileAccess.file_exists(ExpeditionSave.EXPEDITION_PATH) or FileAccess.file_exists(ExpeditionSave.EXPEDITION_PATH+".bak")
		if manual or save_blocked: player.emit_status(frontier_store.last_error)
		if save_blocked: hud.save_status = "Unreadable M6 save / autosave blocked"
		return false
	save_blocked = false
	return apply_snapshot(data)

func apply_snapshot(data: Dictionary) -> bool:
	if not ExpeditionSave.valid(data) or transitioning or pending_spawn or in_combat(): return false
	transitioning = true
	call_deferred("_restore_progress",data.duplicate(true))
	return true

func _restore_progress(data: Dictionary) -> void:
	fstate.restore(data.state)
	tier = int(data.tier)
	await _switch_zone(int(data.region),false,false)
	if transitioning: return
	if not data.dungeon:
		var p := Vector3(float(data.position[0]),float(data.position[1]),float(data.position[2]))
		player.global_position = WorldNavigation.nearest(player,p)+Vector3(0,0.1,0)
		companion.global_position = WorldNavigation.nearest(player,player.global_position+Vector3(2,0,1))+Vector3(0,0.2,0)
	player.health = float(data.health)
	apply_active_companion()
	camera_controller.setup(player)
	hud.save_status = "M6 backup recovered" if frontier_store.recovered_backup else "M6 checkpoint loaded"
	player.emit_status(hud.save_status+" / tier, biome, progress and companions restored.")

func import_m5() -> bool:
	if testing or transitioning or pending_spawn or in_combat(): return false
	var old := SanctuarySave.new().load_save()
	var data := ExpeditionSave.migrate_m5(old)
	if data.is_empty():
		player.emit_status("No valid M5 save to import. Nothing was changed.")
		return false
	# Do not mutate the running game until the converted checkpoint is durable.
	if not frontier_store.write_save(data):
		player.emit_status(frontier_store.last_error)
		return false
	save_blocked = false
	return apply_snapshot(data)

func new_expedition() -> void:
	if transitioning or in_combat() or pending_spawn: return
	save_blocked = false
	fstate.restore(ExpeditionState.new().snapshot())
	tier = 1
	hud.pause_panel.hide()
	player.health = 100
	await _switch_zone(0,false)
	apply_active_companion()
	save_progress(true)

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		if testing or save_progress(true):
			M24Music.stop_for_exit()
			get_tree().quit()
		elif is_instance_valid(hud): hud.show_dialogue("Close cancelled: " + ("leave combat and save first." if in_combat() else frontier_store.last_error))

func _exit_tree() -> void:
	# Release the bounded shared PackedScene cache before the rendering server exits.
	FreeProps.release_cache()

# Factory hook: original expedition scenes still use the original enemy.
func _make_enemy() -> FrontierEnemy:
	return FrontierEnemy.new()
