class_name FrontierPoint
extends OutpostInteractable
var index := 0
var sign: Label3D

func _ready() -> void:
	add_to_group("interactable")
	collision_layer = 2
	collision_mask = 0
	var shape := CylinderShape3D.new()
	shape.radius = 0.85
	shape.height = 2.5
	var hit := CollisionShape3D.new()
	hit.shape = shape
	hit.position.y = 1.25
	add_child(hit)
	var art := WorldArt.new()
	add_child(art)
	if kind in ["merchant","smith","keeper"]:
		character = ActorVisual.new()
		add_child(character)
		character.configure("keeper" if kind=="keeper" else "human")
		rotation.y = 0.45
	elif kind in ["bank","cache"]:
		FreeProps.add(self,"chest" if kind=="bank" else "reliquary",Vector3.ZERO,1.25)
	elif kind == "camp":
		art.fire(Vector3.ZERO)
	elif kind == "special":
		art.rock(self,Vector3.ZERO,Vector3(1.15,1.2,1),Color("6b8273"),index+110)
		var gem := art.post(self,Vector3(0,1.65,0),0.5,0.9,Color("ecc77e"),0)
		gem.material_override = art.mat(Color("e9b34b"),true)
	else:
		art.post(self,Vector3(0,1.15,0),0.12,2.3,Color("6a5038"))
		art.box(self,Vector3(0,1.85,0),Vector3(1.45,0.7,0.18),Color("344b40"))
		art.post(self,Vector3(0,2.45,0),0.18,0.3,Color("e5bc62"))
	sign = Label3D.new()
	sign.text = display_name
	sign.position.y = 3.0
	sign.font_size = 28
	sign.pixel_size = 0.012
	sign.outline_size = 4
	sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sign.modulate = PrimalPalette.AMBER_PALE
	sign.no_depth_test = false
	if kind == "atlas":
		# This title sits under the follow camera. A world-sized Compatibility
		# billboard grows to a screen-wide banner from close or overhead angles.
		# Fixed size keeps the readable town-view caption and still depth-tests.
		sign.font_size = 48
		sign.pixel_size = 0.00058
		sign.outline_size = 8
		sign.fixed_size = true
		sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		sign.no_depth_test = false
	add_child(sign)

func interact(explorer: Node) -> void:
	if not is_instance_valid(adventure) or adventure.transitioning or explorer.global_position.distance_to(global_position)>2.8: return
	if adventure.in_combat():
		explorer.emit_status("Finish combat or retreat before using a service.")
		return
	adventure.service_point = self
	match kind:
		"merchant": adventure.hud.open_merchant()
		"bank": adventure.hud.open_storage()
		"smith": adventure.hud.open_upgrades()
		"keeper": adventure.hud.open_contract()
		"camp":
			explorer.heal(100)
			explorer.emit_status("Rested. Health restored. No charge.")
		"atlas","gate": adventure.hud.toggle_atlas()
		"route": adventure.hud.open_route(index)
		"dungeon": adventure.hud.open_dungeon_gate()
		"exit": adventure.request_zone(adventure.region,false)
		"special":
			var fresh: bool = adventure.fstate.discover(adventure.region)
			adventure.hud.show_dialogue(("Landmark discovered! +40 coins and +20 Ember bond XP.\n\n" if fresh else "You have already surveyed this landmark.\n\n")+CampaignCatalog.SPECIALS[adventure.region]+"\nReport all three landmarks to a town keeper for the cartographer contract.")
		"cache": adventure.claim_dungeon_cache()
	adventure.save_progress(false)
