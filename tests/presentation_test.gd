extends Node
var checks := 0
var failures: Array[String] = []
var world: Node

func _ready() -> void: call_deferred("run")
func frames(count: int) -> void:
	for _i in range(count): await get_tree().physics_frame
func check(condition: bool, title: String) -> void:
	checks += 1
	if condition: print("  PASS: "+title)
	else:
		failures.append(title)
		push_error("FAIL: "+title)

func posed_bounds(visual: ActorVisual) -> AABB:
	var bounds := AABB()
	var started := false
	var skeleton := visual.skeleton
	skeleton.force_update_all_bone_transforms()
	for mesh in visual.meshes:
		if mesh.skin == null: continue
		for surface in range(mesh.mesh.get_surface_count()):
			var data: Array = mesh.mesh.surface_get_arrays(surface)
			var vertices: PackedVector3Array = data[Mesh.ARRAY_VERTEX]
			var bones: PackedInt32Array = data[Mesh.ARRAY_BONES]
			var weights: PackedFloat32Array = data[Mesh.ARRAY_WEIGHTS]
			var count: int = bones.size()/vertices.size()
			for i in range(vertices.size()):
				var vertex := Vector3.ZERO
				for j in range(count):
					var bind := bones[i*count+j]
					var bone: int = skeleton.find_bone(mesh.skin.get_bind_name(bind))
					if bone < 0: bone = mesh.skin.get_bind_bone(bind)
					vertex += (skeleton.global_transform*skeleton.get_bone_global_pose(bone)*mesh.skin.get_bind_pose(bind)*vertices[i])*weights[i*count+j]
				if not started:
					bounds = AABB(vertex,Vector3.ZERO)
					started = true
				else: bounds = bounds.expand(vertex)
	return bounds

func run() -> void:
	print("[Primalbound World] M3 presentation / navigation regression")
	world = load("res://scenes/main.tscn").instantiate()
	add_child(world)
	await frames(20)
	check(world.testing,"presentation tests do not load or overwrite personal progress")
	check(SaveStore.DEFAULT_PATH == "user://m3_progress.json","M3 saves isolated from M2 and browser game")
	var human: ActorVisual = world.player._visual_root
	var ember: ActorVisual = world.companion._visual_root
	var alpha: ActorVisual = world.enemies[2].visual
	check(human.skeleton.get_bone_count() >= 30,"explorer has an imported skeletal rig")
	check(ember.skeleton.get_bone_count() >= 30,"Ember has an imported dinosaur rig")
	check(alpha.skeleton.get_bone_count() >= 30,"Alpha has its own imported model and rig")
	check(world.keeper.character.skeleton != null,"keeper uses animated character model")
	for role in [human,ember,alpha]:
		for state in ["idle","run","attack","death"]:
			check(role.animator.has_animation(role.clips[state]),role.kind+" animation exists: "+state)
	check(human.weapon.get_parent() is BoneAttachment3D,"crafted spear attaches to a skeleton bone")
	check(human.weapon.get_parent().bone_name == "handslot.r","spear follows right-hand slot")
	check(not human.weapon.visible,"no spear shown before crafting or loading equipment")
	world.state.spear = true
	await frames(2)
	check(human.weapon.visible,"equipping spear updates the visible hand-held model")
	var hidden_demo := true
	for mesh in human.meshes:
		if str(mesh.name) in ["Knife","Knife_Offhand","1H_Crossbow","2H_Crossbow","Throwable"] and mesh.visible: hidden_demo = false
	check(hidden_demo,"source-model demonstration weapons remain hidden")
	var height := posed_bounds(ember).size.y
	print("  INFO Ember posed height: ",height)
	check(height > 1.0 and height < 1.9,"dinosaur scale measured from skinned pose, not misleading FBX rest bounds")
	var alpha_height := posed_bounds(alpha).size.y
	check(alpha_height > 2.0 and alpha_height < 4.0,"boss pose normalized to playable encounter scale")
	var bone := human.skeleton.find_bone("upperleg.l")
	var pose := human.skeleton.get_bone_pose_rotation(bone)
	world.player.set_destination(Vector3(-6,0,5))
	await frames(25)
	check(human.current_state == "run","travel switches explorer to running animation")
	check(not pose.is_equal_approx(human.skeleton.get_bone_pose_rotation(bone)),"running changes actual leg-bone pose")
	world.player.cancel_action()
	await frames(12)
	check(human.current_state == "idle","stopping returns explorer to idle")
	world.audio.set_muted(false)
	var played: int = world.audio.played_count
	world.audio.play("gather")
	check(world.audio.played_count == played+1,"generated gather feedback can be played")
	world.audio.set_muted(true)
	played = world.audio.played_count
	world.audio.play("hit")
	check(world.audio.played_count == played,"mute blocks new sound playback")
	check(world.audio.sounds["step"].data.size() > 1000,"footstep has real PCM audio data")
	check(world.audio.sounds["hit"].data != world.audio.sounds["gather"].data,"combat and gathering have distinct synthesized sounds")
	check(world.scenery.obstacles.size() > 30,"solid scenery contributes navigation obstacles")
	check(world.get_node("NavigationRegion").navigation_mesh.get_polygon_count() > 1,"world navigation is baked around obstacles, not one flat polygon")
	var canopy: MeshInstance3D = world.scenery.cutaways[0]
	var center: Vector3 = canopy.global_transform*canopy.get_aabb().get_center()
	var subjects: Array[Vector3] = [center-Vector3(0,0,8)]
	world.scenery.update_cutaway(center+Vector3(0,0,8),subjects)
	check(not canopy.visible,"foreground canopy cuts away when it obscures a subject")
	subjects = [center+Vector3(20,0,-8)]
	world.scenery.update_cutaway(center+Vector3(20,0,8),subjects)
	check(canopy.visible,"canopy returns when it no longer obscures a subject")
	var obstacle := Rect2(-25,1,4,4)
	world.player.cancel_action()
	world.player.global_position = Vector3(-26.4,0.1,3)
	world.player.velocity = Vector3.ZERO
	world.companion.global_position = Vector3(-27,0.1,3)
	world.companion.velocity = Vector3.ZERO
	await frames(10)
	world.player.set_destination(Vector3(-18,0,3))
	var clipped := false
	var companion_clipped := false
	var detoured := false
	for _i in range(480):
		await frames(1)
		var p: Vector3 = world.player.global_position
		var c: Vector3 = world.companion.global_position
		clipped = clipped or obstacle.has_point(Vector2(p.x,p.z))
		companion_clipped = companion_clipped or obstacle.has_point(Vector2(c.x,c.z))
		detoured = detoured or absf(p.z-3)>2.0
	check(not clipped and detoured,"explorer actually walks around the stores without crossing solid footprint")
	check(Vector2(world.player.global_position.x+18,world.player.global_position.z-3).length() < 0.45,"detour reaches destination after one command")
	check(not companion_clipped and world.companion.global_position.distance_to(world.player.global_position) < 5,"Ember navigates around the same obstacle and catches up")
	# Landing on a roof must resolve to reachable ground rather than get stuck inside.
	world.player.set_destination(Vector3(-23,3,3))
	var target: Vector3 = world.player.get_destination()
	check(not obstacle.has_point(Vector2(target.x,target.z)),"roof/blocked clicks project to walkable navigation surface")
	world.player.cancel_action()
	world.state.quest = 3
	var enemy: WildEnemy = world.enemies[0]
	world.player.global_position = enemy.home+Vector3(-1.8,0.1,0)
	world.player.velocity = Vector3.ZERO
	world.companion.global_position = Vector3(-20,0.1,20)
	world.companion.set_physics_process(false)
	await frames(3)
	var health: float = enemy.health
	world.player.attack(enemy)
	await frames(8)
	check(human.current_state == "attack" and enemy.health == health,"attack animation winds up before damage is applied")
	world.player.set_destination(world.player.global_position+Vector3(-5,0,0))
	await frames(30)
	check(enemy.health == health,"changing destination cancels pending attack damage")
	world.queue_free()
	await frames(3)
	if failures.is_empty():
		print("[Primalbound World] PRESENTATION PASS: %d checks completed" % checks)
		get_tree().quit(0)
	else:
		printerr("[Primalbound World] FAIL: presentation %d / %d" % [failures.size(),checks])
		get_tree().quit(1)
