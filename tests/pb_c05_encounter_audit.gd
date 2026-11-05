extends Node
## PB-C05: all deterministic expedition stage definitions plus every distinct
## wildlife and named guardian actor path. No player data is read or modified.
const TOKENS := {
	"giganotosaurus": "giganotosaurus",
	"therizinosaurus": "therizinosaurus",
	"ankylosaurus": "ankylosaurus",
	"suchomimus": "suchomimus",
	"spinosaurus": "spinosaurus",
	"carnotaurus": "carnotaurus",
	"triceratops": "triceratops",
	"allosaurus": "allosaurus",
	"deinosuchus": "deinosuchus",
	"rex": "tyrannosaurus"
}
var failures: Array[String] = []
var total := 0
var ordinary := 0
var mini := 0
var named := 0
var generic := 0
var name_overrides := 0
var sampled := 0
var species_counts: Dictionary = {}
var generic_titles: Dictionary = {}

func check(condition: bool, detail: String) -> void:
	if not condition:
		if failures.size() < 75:
			failures.append(detail)
		push_error("PB-C05 FAIL: " + detail)

func _ready() -> void:
	call_deferred("run_audit")

func check_actor(enemy: FrontierEnemy, species_id: String, label: String) -> void:
	sampled += 1
	var actor := enemy.visual
	check(is_instance_valid(actor), label + " has no ActorVisual")
	if not is_instance_valid(actor):
		return
	var expected_role := WorldSpeciesRoster.visual_role(species_id) if species_id in WorldSpeciesRoster.SPECIES_IDS else CreatureVisualCatalog.role_for_species(species_id)
	check(actor.kind == expected_role, label + " has wrong visual role " + actor.kind + " instead of " + expected_role)
	check(actor.scale.is_finite(), label + " has invalid scale")
	check(actor.model != null, label + " has no visual root")
	check(not actor.meshes.is_empty(), label + " has no creature meshes")
	check(PB_CreatureVisuals.installed(actor) == null, label + " unexpectedly loaded realistic third-party mesh")
	var visible := false
	for mesh in actor.meshes:
		if is_instance_valid(mesh) and mesh.visible and mesh.mesh != null:
			visible = true
	check(visible, label + " has no visible stylised mesh")
	if species_id == "ankylosaurus":
		check(not actor.model.find_children("TailClub", "MeshInstance3D", true, false).is_empty(), label + " missing distinctive tail club")
	elif species_id == "spinosaurus":
		check(not actor.model.find_children("DorsalSailSpine", "MeshInstance3D", true, false).is_empty(), label + " missing dorsal sail")
	elif species_id == "therizinosaurus":
		check(not actor.model.find_children("CurvedClaw", "MeshInstance3D", true, false).is_empty(), label + " missing elongated claws")

func audit_actor_samples() -> void:
	var holder := Node3D.new()
	add_child(holder)
	for species_id in WorldSpeciesRoster.SPECIES_IDS:
		var wildlife := WorldSpeciesEnemy.new()
		wildlife.species_id = species_id
		holder.add_child(wildlife)
		wildlife.set_physics_process(false)
		await get_tree().process_frame
		check_actor(wildlife, species_id, "Wild " + species_id)
		wildlife.queue_free()
		await get_tree().process_frame
	var sampled_guardians: Dictionary = {}
	for guardian_name in WorldSpeciesRoster.NAMED_GUARDIAN_SPECIES:
		var species_id := str(WorldSpeciesRoster.NAMED_GUARDIAN_SPECIES[guardian_name])
		if sampled_guardians.has(species_id):
			continue
		sampled_guardians[species_id] = true
		var enemy := load("res://scripts/named_guardian_enemy.gd").new() as FrontierEnemy
		enemy.set("species_id", species_id)
		enemy.boss = true
		holder.add_child(enemy)
		enemy.set_physics_process(false)
		await get_tree().process_frame
		check_actor(enemy, species_id, "Guardian " + species_id)
		enemy.queue_free()
		await get_tree().process_frame
	var alpha := load("res://scripts/squad/squad_enemy.gd").new() as FrontierEnemy
	alpha.boss = true
	holder.add_child(alpha)
	alpha.set_physics_process(false)
	await get_tree().process_frame
	sampled += 1
	check(alpha.visual.kind == "alpha", "Generic guardian should use existing Alpha art")
	alpha.queue_free()
	await get_tree().process_frame
	var rex := MiniRexEnemy.new()
	holder.add_child(rex)
	rex.set_physics_process(false)
	await get_tree().process_frame
	sampled += 1
	check(rex.visual.kind == "alpha", "Mini Rex lost its T. rex visual role")
	check(rex.visual.scale.x < 0.5, "Mini Rex model is not miniature")
	rex.queue_free()
	await get_tree().process_frame
	holder.queue_free()
	await get_tree().process_frame

func run_audit() -> void:
	check(ExpeditionCatalog.TOTAL_STAGES == 10000, "Expected 10,000 expedition stages")
	for stage in range(1, ExpeditionCatalog.TOTAL_STAGES + 1):
		total += 1
		var record := ExpeditionCatalog.encounter(stage)
		if record.is_empty():
			check(false, "Empty encounter " + str(stage))
			continue
		var boss := bool(record.get("boss", false))
		var label := str(record.get("name", ""))
		var local := int(record.get("level", 0))
		var species_id := WorldSpeciesRoster.species_for_stage(stage)
		var guardian_id := WorldSpeciesRoster.guardian_species_for_stage(stage)
		if boss:
			check(species_id.is_empty(), "Boss received ordinary wildlife ID at stage " + str(stage))
			if guardian_id.is_empty():
				generic += 1
				generic_titles[label] = int(generic_titles.get(label, 0)) + 1
				for token in TOKENS:
					if label.to_lower().contains(str(token)):
						check(false, "Named dinosaur " + label + " uses generic guardian at stage " + str(stage))
			else:
				named += 1
				var profile := CreatureVisualCatalog.profile_for_species(guardian_id)
				check(not profile.is_empty(), "Missing named guardian visual " + label)
				check(CreatureVisualCatalog.role_for_species(guardian_id) != "raptor", "Wrong generic role " + label)
				var matches := 0
				for token in TOKENS:
					if label.to_lower().contains(str(token)):
						matches += 1
						check(guardian_id == str(TOKENS[token]), "Wrong species identity " + label + " -> " + guardian_id)
				check(matches == 1, "Ambiguous named identity " + label)
				species_counts[guardian_id] = int(species_counts.get(guardian_id, 0)) + 1
		elif local % 10 == 5:
			mini += 1
			check(species_id.is_empty() and guardian_id.is_empty(), "Mini Rex replaced at stage " + str(stage))
		else:
			ordinary += 1
			check(guardian_id.is_empty(), "Ordinary wildlife received guardian ID at stage " + str(stage))
			check(WorldSpeciesRoster.has_profile(species_id), "Missing wildlife species profile " + str(stage))
			check(WorldSpeciesRoster.visual_role(species_id) != "raptor", "Wildlife fell back to default raptor " + str(stage))
			species_counts[species_id] = int(species_counts.get(species_id, 0)) + 1
			# M36World overwrites the legacy catalog mob title with the actual
			# selected species name; this is not a runtime identity mismatch.
			if label != WorldSpeciesRoster.display_name(species_id):
				name_overrides += 1
	check(total == 10000, "Stage enumeration incomplete")
	check(ordinary + mini + named + generic == total, "Classified totals do not match stage total")
	await audit_actor_samples()
	var evidence := {
		"stages_scanned": total, "ordinary": ordinary, "mini_rex": mini,
		"named_guardians": named, "generic_guardians": generic,
		"distinct_species": species_counts.size(), "sampled_actor_types": sampled,
		"catalog_labels_overridden_by_species": name_overrides,
		"generic_guardian_titles": generic_titles, "species_counts": species_counts,
		"failures": failures
	}
	var directory := "res://reports/m36-7"
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(directory))
	var report := FileAccess.open(directory + "/encounter-model-audit.json", FileAccess.WRITE)
	if report == null:
		check(false, "Could not write audit report")
	else:
		report.store_string(JSON.stringify(evidence, "  ") + "\n")
		report.close()
	print("[Primalbound World] PB-C05 AUDIT " + ("PASS:" if failures.is_empty() else "FAIL:") + " " + str(total) + " stages / " + str(ordinary) + " wildlife / " + str(mini) + " mini / " + str(named) + " named / " + str(generic) + " generic / " + str(sampled) + " actors")
	get_tree().quit(0 if failures.is_empty() else 1)
