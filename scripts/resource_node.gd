class_name ResourceNode
extends Area3D

var resource_name := "Mosswood Fibre"
var skill := "Foraging"
var display_name := "Mosswood Fern"
var node_id := "fern_a"
var gather_duration := 1.2
var cooldown := 0.0
var remaining := 0.0
var actor: PlayerController
var token := -1
var visual: Node3D
var label: Label3D

signal gathered(node_id: String, resource: String, amount: int)

func gather_cooldown_seconds() -> float: return 3.0
func gather_yield() -> int: return 1
func on_gather_completed(_player:PlayerController,_amount:int)->void:pass

func _ready() -> void:
	add_to_group("interactable")
	add_to_group("resource_node")
	collision_layer = 2
	collision_mask = 0
	var shape := CylinderShape3D.new()
	shape.radius = 1.0
	shape.height = 2.0
	var hit := CollisionShape3D.new()
	hit.shape = shape
	hit.position.y = 1.0
	add_child(hit)
	visual = Node3D.new()
	add_child(visual)
	_create_resource_visual()
	label = Label3D.new()
	label.position.y = 2.3
	label.font_size = 28
	label.pixel_size = 0.010
	label.outline_size = 4
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.modulate = PrimalPalette.AMBER_PALE
	add_child(label)

func _create_resource_visual() -> void:
	var art := WorldArt.new()
	visual.add_child(art)
	if skill == "Quarrying":
		art.rock(visual,Vector3(0,0,0),Vector3(0.75,0.65,0.65),Color("66766b"),52)
		for i in range(4):
			var flint := PrismMesh.new()
			flint.size = Vector3(0.18,0.65,0.19)
			var crystal := art.mesh_at(visual,flint,Vector3(-0.4+i*0.23,0.75,0),Color("a0b5b2"))
			crystal.rotation.z = (-0.3+i*0.17)
	elif skill == "Woodcraft":
		VisualFactory.add_cylinder(visual,"Log",0.42,1.85,Vector3(0,0.45,0),PrimalPalette.BARK,Vector3(0,0,90))
		for side in [-1,1]:
			for radius in [0.35,0.22,0.12]:
				VisualFactory.add_cylinder(visual,"GrowthRing",radius,0.015,Vector3(side*(0.93+(0.35-radius)*0.08),0.45,0),Color("b58c52") if radius != 0.22 else Color("6f5031"),Vector3(0,0,90))
	else:
		for i in range(8):
			var angle := i*TAU/8
			var stem := Node3D.new()
			stem.rotation.y = angle
			visual.add_child(stem)
			for j in range(5):
				var leaf := PrismMesh.new()
				leaf.size = Vector3(0.28-j*0.025,0.05,0.38)
				var frond := art.mesh_at(stem,leaf,Vector3(0,0.32+sin(j/5.0*PI)*0.38,0.15+j*0.15),Color("64814b") if i%2 else Color("426d43"))
				frond.rotation.z = 0.25 if j%2 else -0.25
		VisualFactory.add_sphere(visual,"AmberBud",0.1,Vector3(0,0.75,0),PrimalPalette.AMBER)

func _physics_process(delta: float) -> void:
	cooldown = maxf(0.0, cooldown - delta)
	visual.scale = Vector3.ONE * (0.4 if cooldown > 0 else 1.0)
	label.text = display_name + ("\nRegrowing %ds" % ceili(cooldown) if cooldown > 0 else "\nClick to gather")
	if actor == null:
		return
	if not is_instance_valid(actor) or actor.action_token != token or actor.global_position.distance_to(global_position) > 2.4 or actor.is_moving():
		if is_instance_valid(actor):
			actor.gathering = false
			actor._visual_root.cancel_action()
		actor = null
		remaining = 0.0
		return
	remaining -= delta
	label.text = display_name + "\nGathering %.1fs" % maxf(remaining,0)
	if remaining <= 0:
		var player := actor
		player.gathering = false
		actor = null
		var amount := gather_yield()
		if player.state.add(resource_name, amount):
			player.state.award_xp(skill, 10)
			on_gather_completed(player,amount)
			cooldown = gather_cooldown_seconds()
			gathered.emit(node_id, resource_name, amount)
			player.emit_status("+%d %s  /  +10 %s XP" % [amount,resource_name,skill])
			if is_instance_valid(player._visual_root):player._visual_root.clear_gather_tool()
		else:
			player.emit_status("Satchel full. Craft supplies or use a dressing.")
			if is_instance_valid(player._visual_root):player._visual_root.clear_gather_tool()

func interact(player: Node) -> void:
	if not player is PlayerController or player.state == null:
		return
	if cooldown > 0 or actor != null or player.global_position.distance_to(global_position) > 2.4:
		return
	if player.state.used() >= player.state.capacity():
		player.emit_status("Satchel full. Craft supplies or use a dressing.")
		return
	actor = player
	actor.gathering = true
	actor.face_point(global_position)
	actor._visual_root.action("gather",gather_duration)
	token = actor.action_token
	remaining = gather_duration
	actor.emit_status("Gathering " + resource_name + "... Click elsewhere to cancel.")

func get_display_name() -> String:
	return display_name

func get_interaction_position() -> Vector3:
	return global_position + Vector3(0,0,1.4)
