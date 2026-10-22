class_name SanctuaryPoint
extends FrontierPoint

func _ready() -> void:
	super._ready()
	if kind != "sanctuary":
		return
	# A warm lodge marker and keeper make the Sanctuary readable without new paid art.
	var art := WorldArt.new()
	add_child(art)
	for angle in [0.0, TAU / 3.0, TAU * 2.0 / 3.0]:
		art.post(
			self,
			Vector3(cos(angle) * 0.9, 0.65, sin(angle) * 0.9),
			0.08,
			1.3,
			Color("7b5c3c")
		)
	var beacon := art.post(self, Vector3(0, 1.6, 0), 0.34, 0.7, Color("e2aa4b"))
	beacon.material_override = art.mat(Color("e9b34b"), true)
	character = ActorVisual.new()
	character.name = "SanctuaryKeeper"
	character.position = Vector3(1.45, 0, 0.35)
	character.rotation.y = -1.2
	add_child(character)
	character.configure("keeper")

func interact(explorer: Node) -> void:
	if kind != "sanctuary":
		super.interact(explorer)
		return
	if not is_instance_valid(adventure) or adventure.transitioning or explorer.global_position.distance_to(global_position) > 2.8:
		return
	if adventure.in_combat():
		explorer.emit_status("Finish combat or retreat before changing companions.")
		return
	adventure.service_point = self
	adventure.hud.open_sanctuary()
	adventure.save_progress(false)
