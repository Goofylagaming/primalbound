extends RefCounted
## SC05: one original stylised art direction; species keep their own silhouettes.
const STYLE_ID: String = "primalbound-original-stylised-v1"
const RIGS: Dictionary = {
	"alpha": "res://assets/models/Trex.fbx",
	"raptor": "res://assets/models/Velociraptor.fbx",
	"stalker": "res://assets/models/Velociraptor.fbx"
}

static func detailed_qa_allowed(args: PackedStringArray) -> bool:
	# A leftover preview flag must never change ordinary play, the launcher,
	# companion services, or the shared-world acceptance tests.
	if not args.has("--pb-detailed-model-preview") or not args.has("--pb-c03-visual-test"):
		return false
	for argument in args:
		if argument not in ["--pb-detailed-model-preview", "--pb-c03-visual-test"]:
			return false
	return true

static func inspect(visual: ActorVisual) -> Dictionary:
	if not is_instance_valid(visual) or not is_instance_valid(visual.model):
		return {"ok": false, "reason": "Missing creature visual."}
	if CreatureVisualCatalog.profile_for_role(visual.kind).is_empty():
		return {"ok": false, "reason": "Unreviewed creature role: " + visual.kind}
	if visual.has_node("PBImportedCreature") or visual.has_meta("pb_detailed_species"):
		return {"ok": false, "reason": "Detailed QA art entered the gameplay visual."}
	var source: String = visual.model.scene_file_path
	var family: String = "original-procedural"
	if not source.is_empty():
		var approved: String = str(RIGS.get(visual.kind, ""))
		var imported_prefix: String = "res://.godot/imported/" + approved.get_file() + "-"
		if approved.is_empty() or (source != approved and not source.begins_with(imported_prefix)):
			return {"ok": false, "reason": "Unapproved rig for " + visual.kind + ": " + source}
		family = "original-rig"
	var visible_meshes: int = 0
	for entry in visual.meshes:
		if not is_instance_valid(entry) or entry.mesh == null:
			continue
		if entry.mesh.resource_path.begins_with("res://assets/creatures/"):
			return {"ok": false, "reason": "A detailed model surface entered gameplay."}
		if entry.visible:
			visible_meshes += 1
	if visible_meshes == 0 or not visual.scale.is_finite():
		return {"ok": false, "reason": "Creature has no visible original meshes or invalid scale."}
	return {"ok": true, "reason": "", "style": STYLE_ID, "role": visual.kind,
		"family": family, "source": source, "visible_meshes": visible_meshes}
