extends Node
## PB-C03 real encounter visual smoke; run from source via --pb-c03-visual-test.
var problems: Array[String] = []
var checked := 0

func require(condition: bool, description: String) -> void:
	checked += 1
	if not condition:
		problems.append(description)
		push_error("PB-C03 FAIL: " + description)

func inspect(enemy: FrontierEnemy, id: String, prefix: String) -> void:
	var visual := enemy.visual
	require(is_instance_valid(visual), prefix + " visual exists")
	if not is_instance_valid(visual):
		return
	var imported := PB_CreatureVisuals.installed(visual)
	if not PB_CreatureVisuals.detailed_preview_enabled():
		# This is the player-facing default: keep the handcrafted stylised
		# silhouette visible and never install a photorealistic mesh.
		require(imported == null, prefix + " keeps Primalbound stylised art")
		require(not visual.has_meta("pb_detailed_species"), prefix + " does not enable realistic model")
		var visible_fallback := false
		for piece in visual.meshes:
			if is_instance_valid(piece) and piece.visible and piece.is_visible_in_tree():
				visible_fallback = true
		require(visible_fallback, prefix + " original visual is visible")
		return
	require(imported != null, prefix + " preview has imported visual for " + id)
	require(str(visual.get_meta("pb_detailed_species", "")) == id, prefix + " imported correct species")
	if imported == null:
		return
	var model_meshes := imported.find_children("*", "MeshInstance3D", true, false)
	require(not model_meshes.is_empty(), prefix + " contains detailed render meshes")
	require(imported.visible and imported.is_visible_in_tree(), prefix + " detailed model is visible in scene")
	var fallback_hidden := true
	for piece in visual.meshes:
		if is_instance_valid(piece) and piece.visible:
			fallback_hidden = false
	require(fallback_hidden, prefix + " procedural fallback hidden")
	var nonzero := false
	for piece in model_meshes:
		var instance := piece as MeshInstance3D
		if instance != null and instance.mesh != null:
			var box := instance.get_aabb()
			if box.size.length_squared() > 0:
				nonzero = true
	require(nonzero, prefix + " imported geometry nonempty")

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	# Test actual creature actors, not merely ResourceLoader.exists(GLB).
	var holder := Node3D.new()
	add_child(holder)
	for id in ["carnotaurus", "triceratops", "allosaurus"]:
		var enemy := WorldSpeciesEnemy.new()
		enemy.species_id = id
		holder.add_child(enemy)
		await get_tree().process_frame
		inspect(enemy, id, "Wild " + id)
		enemy.queue_free()
		await get_tree().process_frame
	for id in ["carnotaurus", "triceratops", "allosaurus"]:
		var guardian := load("res://scripts/named_guardian_enemy.gd").new() as FrontierEnemy
		guardian.set("species_id", id)
		guardian.boss = true
		holder.add_child(guardian)
		await get_tree().process_frame
		inspect(guardian, id, "Guardian " + id)
		guardian.queue_free()
		await get_tree().process_frame
	require(PB_CreatureAssets.model_path("tyrannosaurus").is_empty(), "Extracted Rex is excluded")
	print("[Primalbound World] PB-C03 VISUAL " + ("PASS:" if problems.is_empty() else "FAIL:") + " " + str(checked) + " checks / mode=" + ("licensed-preview" if PB_CreatureVisuals.detailed_preview_enabled() else "stylised-default"))
	get_tree().quit(0 if problems.is_empty() else 1)
