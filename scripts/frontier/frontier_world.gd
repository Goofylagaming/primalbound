extends "res://scripts/world.gd"
## M4 is an independent scene. The M3 tutorial and tests remain available.
var fstate := FrontierState.new()
var frontier_store := FrontierSave.new()
var region := 0
var in_dungeon := false
var transitioning := false
var zone_root: Node3D
var nav_region: NavigationRegion3D
var points: Array[FrontierPoint] = []
var service_point: FrontierPoint
var map_paths: Array = []
var floor_rects: Array[Rect2] = []
var dungeon_wins: Array[int] = []
var pending_spawn := false
var zone_serial := 0
var ready_for_play := false
var cache_claimed := false

func _ready() -> void:
	name="PrimalboundFrontier"
	state=fstate
	var args:=OS.get_cmdline_user_args()
	testing=args.has("--frontier-test") or args.has("--frontier-reload") or args.has("--frontier-capture")
	_create_environment()
	_build_zone()
	_create_actors()
	player.state=fstate
	player.move_speed=8.0
	player.acceleration=24.0
	player.chase_distance=85
	companion.move_speed=9.5
	companion.teleport_distance=38
	_reset_actor_positions()
	_create_camera()
	camera_controller.max_zoom=28
	camera_controller.min_zoom=7
	camera_controller.set_zoom(19)
	hud=FrontierHUD.new()
	add_child(hud)
	hud.setup(self)
	audio=FeedbackAudio.new()
	audio.world=self
	add_child(audio)
	feedback=InteractionFeedback.new()
	feedback.world=self
	add_child(feedback)
	player.status_changed.connect(_on_status_audio)
	fstate.changed.connect(func(): dirty=true)
	get_tree().auto_accept_quit=false
	if not await _await_navigation(): return
	ready_for_play=true
	if not testing: load_progress(false)

func _build_zone() -> void:
	zone_serial+=1
	points.clear();resources.clear();enemies.clear();map_paths.clear();floor_rects.clear();dungeon_wins.clear()
	service_point=null
	pending_spawn=false
	cache_claimed=false
	zone_root=Node3D.new()
	zone_root.name="Dungeon" if in_dungeon else CampaignCatalog.IDS[region]
	add_child(zone_root)
	scenery=WorldArt.new()
	zone_root.add_child(scenery)
	scenery.rng.seed=500+region
	_create_frontier_ground()
	if in_dungeon: _build_dungeon()
	else:
		floor_rects.append(Rect2(-88,-88,176,176))
		_build_town()
		_build_routes()
		_build_landscape()
	_build_navigation()
	marker=MeshInstance3D.new()
	var ring:=TorusMesh.new()
	ring.inner_radius=0.4;ring.outer_radius=0.53
	marker.mesh=ring
	marker.material_override=PrimalPalette.material(PrimalPalette.AMBER)
	marker.scale.y=0.2
	marker.hide()
	zone_root.add_child(marker)
	var environment: Environment=get_node("WorldEnvironment").environment
	environment.background_color=Color("33473e") if region==0 else (Color("5c4943") if region==1 else Color("465e63"))
	environment.fog_light_color=Color("253e3a") if in_dungeon else environment.background_color
	environment.fog_density=0.005 if in_dungeon else 0.0025
	environment.ambient_light_energy=0.36 if in_dungeon else 0.72
	get_node("Sunlight").light_energy=0.30 if in_dungeon else 0.80
	get_node("Sunlight").light_color=Color("b8cecf") if in_dungeon else Color("fff3e0")

func _create_frontier_ground() -> void:
	var ground:=VisualFactory.add_static_box(zone_root,"Ground",Vector3(180,0.4,180),Vector3(0,-0.2,0),Color("566e4d"),1)
	var mat:=ShaderMaterial.new()
	mat.shader=load("res://assets/frontier_ground.gdshader")
	var low: Color=[Color("36513b"),Color("463e39"),Color("385b50")][region]
	var high: Color=[Color("657847"),Color("90735a"),Color("7a9270")][region]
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

func _point(kind: String,title: String,pos: Vector3,index: int=0) -> FrontierPoint:
	var point:=FrontierPoint.new()
	point.kind=kind;point.display_name=title;point.position=pos;point.index=index;point.adventure=self
	zone_root.add_child(point)
	points.append(point)
	return point

func _resource(id: String,item: String,skill: String,title: String,pos: Vector3) -> ResourceNode:
	var node:=ResourceNode.new()
	node.node_id=id;node.resource_name=item;node.skill=skill;node.display_name=title;node.position=pos
	zone_root.add_child(node)
	resources.append(node)
	return node

func _label3(title: String,pos: Vector3,color: Color=Color("ead3a0"),font_size: int=40) -> void:
	var label:=Label3D.new()
	label.text=title;label.position=pos;label.font_size=font_size;label.pixel_size=0.018
	label.outline_size=7;label.billboard=BaseMaterial3D.BILLBOARD_ENABLED;label.modulate=color
	zone_root.add_child(label)

func _path(points_array: Array) -> void:
	map_paths.append(points_array)
	scenery.path_strip(points_array)

func _build_town() -> void:
	var town: String=CampaignCatalog.TOWNS[region]
	var ground_color: Color=[Color("8b8764"),Color("7a5c4a"),Color("9b9971")][region]
	scenery.box(scenery,Vector3(-48,0.015,44),Vector3(39,0.025,32),ground_color)
	for i in range(12):
		scenery.box(scenery,Vector3(-66+i*3,0.035,44),Vector3(0.06,0.02,31),ground_color.darkened(0.18))
	for pos in [Vector3(-64,0,28),Vector3(-48,0,25),Vector3(-31,0,32),Vector3(-65,0,61),Vector3(-31,0,61)]:
		scenery.hut(pos,Vector3(8,3,7),town+"House")
	scenery.awning(Vector3(-56,0,41))
	for pos in [Vector3(-67,0,42),Vector3(-40,0,36),Vector3(-39,0,56),Vector3(-60,0,53)]: scenery.lantern(pos)
	_point("merchant",["Nessa / Merchant","Bram / Merchant","Tavi / Merchant"][region],Vector3(-55,0,42))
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

func _build_routes() -> void:
	var start:=Vector3(-48,0,44)
	_path([start,Vector3(-27,0,42),Vector3(-16,0,28),CampaignCatalog.CAMP_POINTS[0]])
	_path([CampaignCatalog.CAMP_POINTS[0],Vector3(-6,0,26),CampaignCatalog.CAMP_POINTS[1]])
	_path([CampaignCatalog.CAMP_POINTS[1],Vector3(52,0,13),CampaignCatalog.CAMP_POINTS[2]])
	_path([CampaignCatalog.CAMP_POINTS[2],Vector3(30,0,-42),CampaignCatalog.CAMP_POINTS[3]])
	_path([CampaignCatalog.CAMP_POINTS[3],Vector3(-20,0,-50),CampaignCatalog.CAMP_POINTS[4]])
	_path([CampaignCatalog.CAMP_POINTS[0],Vector3(-39,0,-8),CampaignCatalog.CAMP_POINTS[4]])
	_path([start,Vector3(-65,0,24),CampaignCatalog.SPECIAL_POINT])
	_path([CampaignCatalog.CAMP_POINTS[2],Vector3(66,0,-38),CampaignCatalog.DUNGEON_POINT])
	for i in range(5):
		var p: Vector3=CampaignCatalog.CAMP_POINTS[i]
		scenery.box(scenery,p+Vector3(3,0.014,0),Vector3(14,0.02,12),Color("777551") if region==0 else Color("766251"))
		_point("route","%s / %d-%d" % [CampaignCatalog.ROUTES[region][i],region*50+i*10+1,region*50+i*10+10],p,i)
		scenery.lantern(p+Vector3(-3,0,-2))
		for j in range(2):
			_resource("r%d_%d" % [i,j],["Mosswood Fibre","Mosswood","Flint"][(i+j)%3],["Foraging","Woodcraft","Quarrying"][(i+j)%3],["Wild Fern","Fallen Timber","Flint Outcrop"][(i+j)%3],p+Vector3(-5,0,6+j*3))
	var special:=CampaignCatalog.SPECIAL_POINT
	_point("special",CampaignCatalog.SPECIALS[region],special)
	for i in range(8):
		var angle:=i*TAU/8
		scenery.rock(scenery,special+Vector3(cos(angle)*5,0,sin(angle)*5),Vector3(0.7,1.7,0.7),Color("8a9072"),800+i)
	if region==0:
		for i in range(3): scenery.tree(special+Vector3(-6+i*6,0,-7),810+i,1.4)
	elif region==1:
		for i in range(6):
			var bone:=scenery.post(scenery,special+Vector3(-6+i*2,0.8,-5),0.2,2.8,Color("c5bc9a"))
			bone.rotation.z=0.7
		_resource("ash_ore","Ash Ore","Quarrying","Ash Ore Vein",Vector3(42,0,40))
	else:
		_resource("river_reed","River Reed","Foraging","River Reeds",Vector3(12,0,40))
	# Modelled entrance, deliberately roofless in its separate interior scene.
	var entrance:=CampaignCatalog.DUNGEON_POINT
	for x in [-3,3]:
		scenery.rock(scenery,entrance+Vector3(x,0,-1.2),Vector3(2,3.5,2),Color("626c61"),920+int(x))
		scenery.block(entrance+Vector3(x,1.5,-1.2),Vector3(2.5,3,2.5))
	scenery.box(scenery,entrance+Vector3(0,3.3,-1.2),Vector3(6,0.75,2.8),Color("667064"))
	_point("dungeon",CampaignCatalog.DUNGEONS[region],entrance)
	# Extra resources immediately outside town; no capacity-based grinding required.
	_resource("town_fibre","Mosswood Fibre","Foraging","Fern Patch",Vector3(-25,0,49))
	_resource("town_wood","Mosswood","Woodcraft","Timber Pile",Vector3(-21,0,43))
	_resource("town_flint","Flint","Quarrying","Flint Deposit",Vector3(-23,0,34))

func _near_route(pos: Vector3) -> bool:
	if Rect2(-78,21,61,51).has_point(Vector2(pos.x,pos.z)): return true
	for route in map_paths:
		for i in range(route.size()-1):
			var closest:=Geometry3D.get_closest_point_to_segment(pos,route[i],route[i+1])
			if pos.distance_to(closest)<5: return true
	for point in points:
		if pos.distance_to(point.position)<8: return true
	for resource in resources:
		if pos.distance_to(resource.position)<3: return true
	return false

func _build_landscape() -> void:
	var rng:=RandomNumberGenerator.new()
	rng.seed=240+region
	for i in range(145):
		var p:=Vector3(rng.randf_range(-84,84),0,rng.randf_range(-84,84))
		if _near_route(p) or (region>0 and absf(p.x-2)<11): continue
		if region==1:
			var h:=rng.randf_range(1.1,4.5)
			scenery.rock(scenery,p,Vector3(1.7,h,1.2),Color("514b45"),1000+i)
			scenery.block(p+Vector3(0,h/2,0),Vector3(2,h,1.7))
		else:
			scenery.tree(p,100+i,rng.randf_range(1.0,1.7))
	# Distant hills establish a boundary without claiming uneven walkable terrain.
	for i in range(32):
		var angle:=i*TAU/32
		var p:=Vector3(cos(angle)*105,-2,sin(angle)*105)
		scenery.rock(scenery,p,Vector3(15,rng.randf_range(8,18),12),[Color("3d5c4a"),Color("5b4a43"),Color("46685f")][region],1200+i)
	if region>0:
		# Rivers/lava are genuinely blocked except at two bridges.
		for bounds in [Vector2(-87,-56),Vector2(-44,20),Vector2(32,87)]:
			var z: float=(bounds.x+bounds.y)/2
			var length: float=bounds.y-bounds.x
			var water:=scenery.box(scenery,Vector3(2,0.065,z),Vector3(8,0.05,length),Color("d77435") if region==1 else Color("386e7c"))
			if region==1: water.material_override=scenery.mat(Color("da7138"),true)
			scenery.block(Vector3(2,1,z),Vector3(8,2,length))
		for bridge_z in [-50,26]:
			for i in range(12): scenery.box(scenery,Vector3(-3.5+i,0.08,bridge_z),Vector3(0.94,0.13,7.5),Color("958064"))
			for z in [bridge_z-4,bridge_z+4]:
				scenery.box(scenery,Vector3(2,0.65,z),Vector3(12,0.12,0.12),Color("927755"))
				for x in [-4,2,8]: scenery.post(scenery,Vector3(x,0.5,z),0.08,1,Color("766047"))
		if region==2:
			for i in range(40):
				var p:=Vector3(8+rng.randf_range(0,3),0,rng.randf_range(-80,80))
				if _near_route(p): continue
				for j in range(3): scenery.post(scenery,p+Vector3(j*0.3,0.8,0),0.035,1.6,Color("7c9771"))
	_ground_details(rng)

func _ground_details(rng: RandomNumberGenerator) -> void:
	var surface:=SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	for p in [Vector3(-0.13,0,0),Vector3(0.13,0,0),Vector3(0.06,0.55,0.03),Vector3(0,0,-0.13),Vector3(0,0,0.13),Vector3(0.03,0.5,0.05)]: surface.add_vertex(p)
	surface.generate_normals()
	var mm:=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D
	mm.use_colors=true
	mm.mesh=surface.commit()
	mm.instance_count=3000
	for i in range(mm.instance_count):
		var p:=Vector3(rng.randf_range(-87,87),0.02,rng.randf_range(-87,87))
		var scale_value:=rng.randf_range(0.5,1.2)
		if Rect2(-78,21,61,51).has_point(Vector2(p.x,p.z)) or (region>0 and absf(p.x-2)<6): scale_value=0
		mm.set_instance_transform(i,Transform3D(Basis(Vector3.UP,rng.randf()*TAU).scaled(Vector3.ONE*scale_value),p))
		mm.set_instance_color(i,[Color("667c48"),Color("8b7656"),Color("779868")][region])
	var node:=MultiMeshInstance3D.new()
	node.multimesh=mm
	var mat:=StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo=true;mat.cull_mode=BaseMaterial3D.CULL_DISABLED;mat.roughness=1
	node.material_override=mat
	node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	zone_root.add_child(node)

func _wall(pos: Vector3,size: Vector3) -> void:
	# Visible modular walls and physics use the exact same envelope.
	var vertical:=size.z>size.x
	var length:=size.z if vertical else size.x
	var count:=maxi(1,ceili(length/4.0))
	var piece:=length/count
	for i in range(count):
		var offset:=Vector3(0,0,-length/2+piece*(i+0.5)) if vertical else Vector3(-length/2+piece*(i+0.5),0,0)
		var node:=FreeProps.add(scenery,"wall",pos+offset-Vector3(0,size.y/2,0),4.0,PI/2 if vertical else 0)
		node.scale=Vector3(piece/4.0,size.y/4.0,size.x if vertical else size.z)
		# WorldArt cutaway hides these meshes when they obscure the explorer.
		for mesh in node.find_children("*","MeshInstance3D",true,false): scenery.cutaways.append(mesh)
	scenery.block(pos,size)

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
	_point("exit","Return to "+CampaignCatalog.TOWNS[region],Vector3(0,0,65))
	_point("cache","Guardian Reliquary / Clear All Sentries",Vector3(0,0,-65))
	_label3(CampaignCatalog.DUNGEONS[region].to_upper(),Vector3(0,4,58),Color("dbca9c"),34)
	_resource("relic_a","Ancient Fragment","Quarrying","Ancient Fragment",Vector3(-28,0,27))
	_resource("relic_b","Ancient Fragment","Quarrying","Ancient Fragment",Vector3(29,0,-27))
	for i in range(3):
		var enemy:=FrontierEnemy.new()
		enemy.adventure=self;enemy.dungeon_room=i;enemy.stage=0;enemy.boss=i==2
		enemy.enemy_id="dungeon_%d_%d" % [region,i]
		enemy.display_name=("Archive Guardian" if region==2 else ("Embervault Warden" if region==1 else "Rootbound Guardian")) if i==2 else "Chamber Sentry"
		enemy.configured_hp=(115+region*25) if i==2 else (48+region*12)
		enemy.hit_damage=7+region if i==2 else 4+region
		enemy.position=[Vector3(-27,0,17),Vector3(27,0,-17),Vector3(0,0,-55)][i]
		zone_root.add_child(enemy);enemies.append(enemy)

func _build_navigation() -> void:
	var nav:=NavigationRegion3D.new()
	nav_region=nav
	nav.name="NavigationRegion"
	zone_root.add_child(nav)
	var mesh:=NavigationMesh.new()
	mesh.cell_size=0.5;mesh.cell_height=0.25;mesh.agent_radius=1.0;mesh.agent_height=2;mesh.agent_max_climb=0.25;mesh.region_min_size=1
	var data:=NavigationMeshSourceGeometryData3D.new()
	for rect in floor_rects:
		var a:=Vector3(rect.position.x,0,rect.position.y)
		var b:=Vector3(rect.end.x,0,rect.position.y)
		var c:=Vector3(rect.end.x,0,rect.end.y)
		var d:=Vector3(rect.position.x,0,rect.end.y)
		data.add_faces(PackedVector3Array([a,c,d,a,b,c]),Transform3D.IDENTITY)
	for rect in scenery.obstacles:
		var vertices:=PackedVector3Array([Vector3(rect.position.x,0,rect.position.y),Vector3(rect.end.x,0,rect.position.y),Vector3(rect.end.x,0,rect.end.y),Vector3(rect.position.x,0,rect.end.y)])
		data.add_projected_obstruction(vertices,-0.1,5,false)
	NavigationServer3D.bake_from_source_geometry_data(mesh,data)
	nav.navigation_mesh=mesh

func _await_navigation() -> bool:
	# Region rebuilds are asynchronous. A fixed frame count can still expose
	# the old dungeon mesh in fast/headless runs; wait for the new query owner.
	var map:=get_world_3d().navigation_map
	var expected:=nav_region.get_rid()
	var sample:=Vector3(0,0,59) if in_dungeon else CampaignCatalog.TOWN_SPAWN
	for _i in range(600):
		await get_tree().physics_frame
		if NavigationServer3D.region_get_iteration_id(expected)>0 and NavigationServer3D.map_get_closest_point_owner(map,sample)==expected:
			return true
	push_error("Navigation region did not synchronize; travel stopped safely.")
	if is_instance_valid(player): player.emit_status("Route loading failed. Restart to safely reload your last save.")
	return false

func _reset_actor_positions() -> void:
	player.cancel_action()
	player.global_position=Vector3(0,0.3,59) if in_dungeon else CampaignCatalog.TOWN_SPAWN
	player.velocity=Vector3.ZERO
	companion.pending_hit=null
	companion.global_position=player.global_position+Vector3(2,0.1,1)
	companion.velocity=Vector3.ZERO
	companion._target_refresh=0
	if is_instance_valid(camera_controller): camera_controller.setup(player)

func request_zone(index: int,dungeon: bool) -> bool:
	if transitioning or not CampaignCatalog.town_open(index):
		player.emit_status("That region is charted but not built in this version.")
		return false
	if dungeon and (in_dungeon or index!=region or not service_near("dungeon")):
		player.emit_status("Approach this region's dungeon entrance first.")
		return false
	if in_combat():
		player.emit_status("Retreat from combat before travelling.")
		return false
	transitioning=true
	call_deferred("_switch_zone",index,dungeon)
	return true

func _switch_zone(index: int,dungeon: bool,persist: bool=true) -> void:
	transitioning=true
	player.cancel_action()
	player.set_physics_process(false);companion.set_physics_process(false);feedback.set_physics_process(false)
	if is_instance_valid(hud):
		hud.modal.hide()
		hud.atlas_panel.hide()
	if is_instance_valid(zone_root):
		remove_child(zone_root)
		zone_root.free()
	region=index;in_dungeon=dungeon
	fstate.visit(index)
	_build_zone()
	_reset_actor_positions()
	if not await _await_navigation(): return
	player.global_position=WorldNavigation.nearest(player,player.global_position)+Vector3(0,0.15,0)
	player.set_physics_process(true);companion.set_physics_process(true);feedback.set_physics_process(true)
	transitioning=false
	hud.refresh()
	player.emit_status("Entered "+(CampaignCatalog.DUNGEONS[index] if dungeon else CampaignCatalog.TOWNS[index])+". R opens the local route map.")
	if persist: save_progress(false)

func in_combat() -> bool:
	if not is_instance_valid(player): return false
	if is_instance_valid(player.combat_target) and not player.combat_target.dead: return true
	for enemy in enemies:
		if is_instance_valid(enemy) and not enemy.dead and enemy.engaged: return true
	return false

func _unhandled_input(event: InputEvent) -> void:
	if transitioning or not event is InputEventMouseButton or event.button_index!=MOUSE_BUTTON_LEFT or not event.pressed: return
	if hud.modal.visible or hud.atlas_panel.visible or get_tree().paused: return
	var camera:=camera_controller.get_camera()
	var origin:=camera.project_ray_origin(event.position)
	var query:=PhysicsRayQueryParameters3D.create(origin,origin+camera.project_ray_normal(event.position)*500,3)
	query.collide_with_areas=true
	var hit:=get_world_3d().direct_space_state.intersect_ray(query)
	if hit.is_empty(): return
	var interactable:=_find_interactable(hit.collider)
	if is_instance_valid(interactable):
		if interactable is WildEnemy: player.attack(interactable)
		else: player.request_interaction(interactable)
	else:
		var p: Vector3=hit.position
		p.x=clampf(p.x,-85,85);p.z=clampf(p.z,-85,85)
		p=WorldNavigation.nearest(player,p)
		player.set_destination(p)
		marker.position=Vector3(p.x,0.06,p.z);marker.show()
	get_viewport().set_input_as_handled()

func next_at_camp(group: int) -> int:
	if group<0 or group>4: return -1
	var first:=region*50+group*10+1
	if fstate.frontier<first: return -1
	return mini(fstate.frontier,first+9)

func begin_stage(group: int) -> bool:
	if transitioning or pending_spawn or in_dungeon or in_combat() or group<0 or group>4: return false
	var stage:=next_at_camp(group)
	if stage<1:
		player.emit_status("Clear earlier stages before starting this route.")
		return false
	if player.global_position.distance_to(CampaignCatalog.CAMP_POINTS[group])>3:
		player.emit_status("Approach the route marker first.")
		return false
	pending_spawn=true
	player.cancel_action()
	call_deferred("_spawn_stage",stage,zone_serial)
	return true

func _forget_stage_enemy(enemy: WildEnemy) -> void:
	if enemies.has(enemy):
		enemies.erase(enemy)
	if is_instance_valid(player) and player.combat_target == enemy:
		player.combat_target = null

func _dismiss_stage_enemies() -> void:
	var retiring: Array[Node] = []
	for enemy in enemies:
		if is_instance_valid(enemy):
			retiring.append(enemy)
	if is_instance_valid(zone_root):
		for node in zone_root.get_children():
			if not node is FrontierEnemy or retiring.has(node):
				continue
			var foe := node as FrontierEnemy
			var id := str(foe.enemy_id)
			if id.begins_with("stage_") or id.begins_with("dungeon_"):
				retiring.append(node)
	for node in retiring:
		if is_instance_valid(node) and node.has_method("dismiss_corpse"):
			node.dismiss_corpse()
		elif is_instance_valid(node):
			node.queue_free()
	enemies.clear()

func _spawn_stage(stage: int,serial: int) -> void:
	if serial!=zone_serial: return
	pending_spawn=false
	_dismiss_stage_enemies()
	var info:=CampaignCatalog.encounter(stage)
	var enemy:=FrontierEnemy.new()
	enemy.adventure=self;enemy.stage=stage;enemy.boss=info.boss
	enemy.enemy_id="stage_%d" % stage;enemy.display_name="%d / %s" % [stage,info.name]
	enemy.configured_hp=info.hp;enemy.hit_damage=info.damage
	enemy.position=CampaignCatalog.CAMP_POINTS[int(info.group)]+Vector3(6,0,-2)
	zone_root.add_child(enemy);enemies.append(enemy)
	player.emit_status("Stage %d: %s. Click the creature to attack." % [stage,info.name])

func encounter_defeated(enemy: FrontierEnemy) -> void:
	if enemy.dungeon_room>=0:
		if not dungeon_wins.has(enemy.dungeon_room): dungeon_wins.append(enemy.dungeon_room)
		player.emit_status("Dungeon sentries defeated: %d/3. Open the reliquary after all three." % dungeon_wins.size())
	else:
		var first:=enemy.stage==fstate.frontier
		if fstate.complete_stage(enemy.stage):
			player.emit_status("Stage %d cleared! %s Return to the route marker for the next encounter." % [enemy.stage,"First-clear coins and XP awarded." if first else "Replay coins awarded."])
	if is_instance_valid(audio): audio.play("victory")
	save_progress(false)

func claim_dungeon_cache() -> bool:
	if not in_dungeon or dungeon_wins.size()!=3 or cache_claimed or not service_near("cache"):
		player.emit_status("Defeat both sentries and the guardian, then approach the reliquary. One claim per run.")
		return false
	cache_claimed=true
	var first:=fstate.clear_dungeon(region)
	hud.show_dialogue("Dungeon complete! "+("First-clear seal, 150 coins and 35 Ember bond XP earned." if first else "Replay reward: 20 coins.")+"\n\nReturn through the entrance or use the world atlas outside combat.")
	save_progress(false)
	return true

func service_near(kind: String) -> bool:
	return not transitioning and not in_combat() and is_instance_valid(service_point) and service_point.kind==kind and player.global_position.distance_to(service_point.global_position)<=3.0

func trade(item: String,amount: Variant,buying: bool) -> String:
	var result: String=fstate.trade(item,amount,buying) if service_near("merchant") else "Approach a town merchant outside combat."
	player.emit_status(result);save_progress(false)
	return result

func transfer(item: String,amount: Variant,deposit: bool) -> String:
	var result: String=fstate.transfer(item,amount,deposit) if service_near("bank") else "Approach a town storage chest outside combat."
	player.emit_status(result);save_progress(false)
	return result

func upgrade(kind: String) -> String:
	var result: String=fstate.upgrade(kind) if service_near("smith") else "Approach a town outfitter outside combat."
	player.emit_status(result);save_progress(false)
	return result

func craft_at_bench(recipe: String) -> void:
	player.emit_status(fstate.craft(recipe) if service_near("smith") else "Approach a town outfitter to craft.")
	save_progress(false)

func claim_contract() -> void:
	player.emit_status(fstate.claim_contract() if service_near("keeper") else "Approach the town keeper to report discoveries.")
	save_progress(false)

func direction_hint() -> String:
	if in_dungeon: return "DUNGEON / %d of 3 defeated\nR: local routes / Tab: town travel" % dungeon_wins.size()
	if fstate.frontier>150: return "Explore dungeons and special areas."
	var info:=CampaignCatalog.encounter(fstate.frontier)
	if int(info.biome)!=region: return "Next region: %s\nTAB: travel between towns." % CampaignCatalog.NAMES[int(info.biome)]
	var distance:=roundi(player.global_position.distance_to(CampaignCatalog.CAMP_POINTS[int(info.group)]))
	return "Next route marker: %dm\nR: click a route marker to walk there." % distance

func _process(delta: float) -> void:
	if is_instance_valid(marker) and is_instance_valid(player) and not player.is_moving(): marker.hide()
	if testing or transitioning or not ready_for_play: return
	autosave_clock-=delta
	if autosave_clock<=0:
		autosave_clock=15
		save_progress(false)

func respawn_player() -> void:
	player.cancel_action();player.health=100
	player.emit_status("Ember rescued you. Returning to town; inventory retained.")
	# Death cannot be used to claim dungeon rewards or skip a campaign stage.
	transitioning=true
	call_deferred("_switch_zone",region,false)

func snapshot() -> Dictionary:
	var p:=player.global_position
	return {"version":4,"state":fstate.snapshot(),"region":region,"dungeon":in_dungeon,"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual: bool=true) -> bool:
	if testing: return true
	if transitioning or not ready_for_play: return false
	if save_blocked:
		if manual: player.emit_status("Unreadable M4 save protected. Confirm New expedition before overwriting it.")
		return false
	var ok:=frontier_store.write_save(snapshot())
	if is_instance_valid(hud): hud.save_status="Saved locally / "+Time.get_time_string_from_system() if ok else "SAVE FAILED / previous save retained"
	if manual or not ok: player.emit_status("M4 progress saved locally." if ok else frontier_store.last_error)
	return ok

func load_progress(manual: bool=true) -> bool:
	if transitioning or in_combat():
		if manual: player.emit_status("Leave combat before loading progress.")
		return false
	var data:=frontier_store.load_save()
	if data.is_empty():
		save_blocked=FileAccess.file_exists(FrontierSave.PATH) or FileAccess.file_exists(FrontierSave.PATH+".bak")
		if manual or save_blocked: player.emit_status(frontier_store.last_error)
		if save_blocked: hud.save_status="Unreadable save / autosave blocked"
		return false
	save_blocked=false
	apply_snapshot(data)
	return true

func apply_snapshot(data: Dictionary) -> bool:
	if not FrontierSave.valid(data) or transitioning: return false
	transitioning=true
	call_deferred("_restore_progress",data)
	return true

func _restore_progress(data: Dictionary) -> void:
	fstate.restore(data.state)
	# Reload starts safely in that region's town. Encounters and dungeon runs reset.
	# The saved location is restored only for outdoor exploration, after nav validation.
	await _switch_zone(int(data.region),false,false)
	if not data.dungeon:
		var p:=Vector3(float(data.position[0]),float(data.position[1]),float(data.position[2]))
		player.global_position=WorldNavigation.nearest(player,p)+Vector3(0,0.1,0)
		companion.global_position=WorldNavigation.nearest(player,player.global_position+Vector3(2,0,1))+Vector3(0,0.2,0)
	player.health=float(data.health)
	camera_controller.setup(player)
	hud.save_status="Recovered M4 backup" if frontier_store.recovered_backup else "M4 save loaded"
	player.emit_status(hud.save_status+". Unfinished encounters reset; completed stages and rewards retained.")

func new_expedition() -> void:
	if transitioning: return
	save_blocked=false
	fstate.restore(FrontierState.new().snapshot())
	hud.pause_panel.hide()
	transitioning=true
	await _switch_zone(0,false)
	player.health=100
	save_progress(true)
