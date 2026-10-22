class_name OutpostInteractable
extends Area3D
var kind := "keeper"
var display_name := "Keeper Mara"
var adventure: Node

func _ready() -> void:
	add_to_group("interactable")
	collision_layer = 2
	collision_mask = 0
	var shape := CylinderShape3D.new()
	shape.radius = 1.15
	shape.height = 2.4
	var hit := CollisionShape3D.new()
	hit.shape = shape
	hit.position.y = 1.2
	add_child(hit)
	if kind == "keeper":
		VisualFactory.add_capsule(self, "Coat", 0.32,1.45,Vector3(0,0.95,0),PrimalPalette.FOREST_GREEN)
		VisualFactory.add_sphere(self, "Head",0.26,Vector3(0,1.9,0),Color("bf936d"))
		VisualFactory.add_cylinder(self, "Hat",0.4,0.16,Vector3(0,2.12,0),PrimalPalette.AMBER)
	elif kind == "bench":
		VisualFactory.add_box(self,"Table",Vector3(2,0.25,1.2),Vector3(0,1.0,0),PrimalPalette.BARK)
		for x in [-0.8,0.8]:
			VisualFactory.add_box(self,"Leg",Vector3(0.2,1.0,1.0),Vector3(x,0.5,0),PrimalPalette.BARK)
		VisualFactory.add_sphere(self,"Tools",0.2,Vector3(0,1.3,0),PrimalPalette.STONE)
	elif kind == "sanctuary":
		VisualFactory.add_cylinder(self,"SanctuaryStone",0.7,1.1,Vector3(0,0.55,0),PrimalPalette.STONE)
		VisualFactory.add_sphere(self,"Amber",0.3,Vector3(0,1.4,0),PrimalPalette.AMBER)
	var label := Label3D.new()
	label.text = display_name
	label.position.y = 2.7
	label.font_size = 32
	label.pixel_size = 0.014
	label.outline_size = 4
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.modulate = PrimalPalette.AMBER_PALE
	add_child(label)

func interact(player: Node) -> void:
	if player.global_position.distance_to(global_position) > 2.6:
		return
	match kind:
		"keeper": adventure.hud.show_dialogue(adventure.state.talk())
		"bench": adventure.hud.open_workbench()
		"camp":
			player.heal(100)
			player.emit_status("Rested at Mosswatch. Health restored.")
		"sanctuary": adventure.hud.show_dialogue("SANCTUARY / Ember\nYour first bonded raptor. Bond level %d, %d XP.\nEmber follows you and assists your chosen combat target.\nThe wider dinosaur collection is a later milestone." % [adventure.state.bond_level(),adventure.state.bond_xp])
	adventure.save_progress(false)

func get_display_name() -> String:
	return display_name

func get_interaction_position() -> Vector3:
	return global_position + Vector3(0,0,1.6)
