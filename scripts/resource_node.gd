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
	if skill == "Quarrying":
		VisualFactory.add_sphere(visual, "Rock", 0.9, Vector3(0,0.45,0), Color("66766b"), Vector3(1,0.7,1))
		for i in range(3):
			VisualFactory.add_box(visual, "Flint", Vector3(0.18,0.45,0.22), Vector3(-0.4+i*0.4,0.9,0), Color("b9c6b3"), Vector3(0,20*i,20))
	elif skill == "Woodcraft":
		VisualFactory.add_cylinder(visual, "Log", 0.42, 1.85, Vector3(0,0.45,0), PrimalPalette.BARK, Vector3(0,0,90))
		VisualFactory.add_cylinder(visual, "CutEnd", 0.34, 0.03, Vector3(0.94,0.45,0), Color("bc9663"), Vector3(0,0,90))
	else:
		for i in range(6):
			var angle := float(i)*TAU/6
			VisualFactory.add_capsule(visual, "Leaf", 0.17, 1.4, Vector3(cos(angle)*0.35,0.7,sin(angle)*0.35), PrimalPalette.MOSS, Vector3(48,rad_to_deg(angle),0))
		VisualFactory.add_sphere(visual, "Bud", 0.17, Vector3(0,1.4,0), PrimalPalette.AMBER)
	label = Label3D.new()
	label.position.y = 2.3
	label.font_size = 32
	label.pixel_size = 0.014
	label.outline_size = 4
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.modulate = PrimalPalette.AMBER_PALE
	add_child(label)

func _physics_process(delta: float) -> void:
	cooldown = maxf(0.0, cooldown - delta)
	visual.scale = Vector3.ONE * (0.4 if cooldown > 0 else 1.0)
	label.text = display_name + ("\nRegrowing %ds" % ceili(cooldown) if cooldown > 0 else "\nClick to gather")
	if actor == null:
		return
	if not is_instance_valid(actor) or actor.action_token != token or actor.global_position.distance_to(global_position) > 2.4 or actor.is_moving():
		actor = null
		remaining = 0.0
		return
	remaining -= delta
	label.text = display_name + "\nGathering %.1fs" % maxf(remaining,0)
	if remaining <= 0:
		var player := actor
		actor = null
		if player.state.add(resource_name, 1):
			player.state.award_xp(skill, 10)
			cooldown = 3.0
			player.emit_status("+1 %s  /  +10 %s XP" % [resource_name,skill])
		else:
			player.emit_status("Satchel full. Craft supplies or use a dressing.")

func interact(player: Node) -> void:
	if not player is PlayerController or player.state == null:
		return
	if cooldown > 0 or actor != null or player.global_position.distance_to(global_position) > 2.4:
		return
	if player.state.used() >= AdventureState.CAPACITY:
		player.emit_status("Satchel full. Craft supplies or use a dressing.")
		return
	actor = player
	token = actor.action_token
	remaining = gather_duration
	actor.emit_status("Gathering " + resource_name + "... Click elsewhere to cancel.")

func get_display_name() -> String:
	return display_name

func get_interaction_position() -> Vector3:
	return global_position + Vector3(0,0,1.4)
