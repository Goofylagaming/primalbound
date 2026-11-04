extends Node
## Runs inside the actual source or embedded Windows package, with test-only profile.
func _ready() -> void:
	var species := ["carnotaurus", "triceratops", "allosaurus"]
	var ok := PB_CreatureAssets.model_path("tyrannosaurus").is_empty()
	for species_id in species:
		var path := PB_CreatureAssets.model_path(species_id)
		if path.is_empty() or not ResourceLoader.exists(path):
			ok = false
			continue
		var meta := PB_CreatureAssets.credit(species_id)
		if str(meta.get("license", "")) != "CC BY 4.0":
			ok = false
		var scene := load(path) as PackedScene
		if scene == null:
			ok = false
			continue
		var creature := scene.instantiate() as Node3D
		if creature == null:
			ok = false
			continue
		if creature.find_children("*", "MeshInstance3D", true, false).is_empty():
			ok = false
		creature.free()
	print("[Primalbound World] PB-C02 EMBEDDED MODELS " + ("PASS:" if ok else "FAIL:") + " three credited GLBs present, Rex excluded")
	get_tree().quit(0 if ok else 1)
