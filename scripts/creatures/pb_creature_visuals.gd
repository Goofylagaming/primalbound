class_name PB_CreatureVisuals
extends RefCounted
## PB-C03: the model file existing is not the same as an encounter rendering it.
## Use the actual imported scene for wildlife AND named guardians, without
## changing combat, collision, saves, loot or the pre-existing fallback.
const HOLDER_NAME := "PBImportedCreature"

# Restore Primalbound's original stylised creature art for normal gameplay.
# The external CC BY model library is retained only for deliberate QA previews.
# This is a command-line, non-persistent setting: no player save or UI changes.
static func detailed_preview_enabled() -> bool:
	return OS.get_cmdline_user_args().has("--pb-detailed-model-preview")

static func installed(visual: ActorVisual) -> Node3D:
	if not is_instance_valid(visual):
		return null
	return visual.get_node_or_null(HOLDER_NAME) as Node3D

static func install(visual: ActorVisual, species_id: String, is_guardian: bool = false) -> bool:
	# Normal builds always show the original Primalbound stylised meshes.
	# The realistic third-party GLBs may be inspected only by explicit test flag.
	if not detailed_preview_enabled():
		return false
	if not is_instance_valid(visual):
		return false
	var path := PB_CreatureAssets.model_path(species_id)
	if path.is_empty():
		return false
	if installed(visual) != null:
		return true
	if not ResourceLoader.exists(path):
		push_warning("PB-C03 imported encounter model missing: " + species_id + " / " + path)
		return false
	var packed := load(path) as PackedScene
	if packed == null:
		push_warning("PB-C03 imported model failed to load; procedural fallback retained: " + species_id)
		return false
	var candidate := packed.instantiate() as Node3D
	if candidate == null:
		push_warning("PB-C03 imported model is not a Node3D: " + species_id)
		return false
	var pieces := candidate.find_children("*", "MeshInstance3D", true, false)
	if pieces.is_empty():
		candidate.free()
		push_warning("PB-C03 imported model lacks renderable meshes: " + species_id)
		return false
	var holder := Node3D.new()
	holder.name = HOLDER_NAME
	visual.add_child(holder)
	holder.add_child(candidate)
	# Evaluate all mesh bounds in candidate-local space. The previous code
	# used separate mesh-local bounding boxes without their transforms, leaving
	# the model potentially below ground or outside the visible camera framing.
	var lower := Vector3(INF, INF, INF)
	var upper := Vector3(-INF, -INF, -INF)
	for entry in pieces:
		var piece := entry as MeshInstance3D
		if piece == null or piece.mesh == null:
			continue
		var box := piece.get_aabb()
		for corner in 8:
			var point := candidate.to_local(piece.to_global(box.get_endpoint(corner)))
			lower = lower.min(point)
			upper = upper.max(point)
	var size := upper - lower
	var longest := maxf(size.x, maxf(size.y, size.z))
	if not is_finite(longest) or longest <= 0.001 or longest > 10000.0:
		holder.queue_free()
		push_warning("PB-C03 invalid imported model bounds, keeping fallback: " + species_id)
		return false
	# Stable local display dimensions; existing gameplay collision stays untouched.
	var length := 4.0 if is_guardian else 2.8
	var factor := clampf(length / longest, 0.005, 2.0)
	candidate.scale = Vector3.ONE * factor
	candidate.position = Vector3(-(lower.x + upper.x) * factor * 0.5, -lower.y * factor, -(lower.z + upper.z) * factor * 0.5)
	# Imported source is +Z facing; Godot encounters face -Z.
	holder.rotation.y = PI
	# Only after a valid, positioned model exists do we hide every procedural
	# fallback surface. A loading error leaves the fallback fully visible.
	for mesh in visual.meshes:
		if is_instance_valid(mesh):
			mesh.hide()
	visual.set_meta("pb_detailed_species", species_id)
	visual.set_meta("pb_model_ready", true)
	# Play a supported ambient/idle clip if the licensed GLB provides one.
	var players := candidate.find_children("*", "AnimationPlayer", true, false)
	for item in players:
		var player := item as AnimationPlayer
		if player != null:
			for clip in player.get_animation_list():
				if str(clip).to_lower().contains("idle"):
					player.play(str(clip))
					break
	print("[Primalbound World] PB-C03 IMPORTED MODEL: " + species_id + " guardian=" + str(is_guardian) + " mesh_count=" + str(pieces.size()))
	return true

static func set_defeated(visual: ActorVisual) -> void:
	var holder := installed(visual)
	if holder == null:
		return
	# The procedural visual's death tilt is applied to a hidden mesh.
	# Apply a matching visible pose to the imported scene as well.
	for player in holder.find_children("*", "AnimationPlayer", true, false):
		(player as AnimationPlayer).stop()
	holder.rotation.z = -0.72
	holder.position.y = -0.18
