extends Node
## Live actor identity checks; the caller supplies an isolated user-data profile.
var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	call_deferred("run")

func audit_actor(world: M36World, record: Dictionary) -> void:
	var original := record.duplicate(true)
	var normalized := CreatureRecordNormalizer.normalize_record(record)
	check(not normalized.is_empty(), "Accepted companion survives normalization")
	if normalized.is_empty(): return
	var snapshot := normalized.duplicate(true)
	world.companion.configure_record(normalized, 0, world.fstate)
	await get_tree().process_frame
	var expected := CreatureVisualCatalog.role_for_species(str(record.species_id))
	check(world.companion._visual_root.kind == expected,
		"Species model: %s / legacy=%s / growth=%s / Prime=%s" % [record.species_id, record.legacy_companion_id, record.growth, record.prime])
	check(world.companion.creature_record == snapshot and normalized == snapshot and record == original,
		"Rendering preserves source records and saved identity")
	check(world.companion._visual_root.scale.is_finite() and world.companion.maximum_health > 0,
		"Normal and Prime growth retain a finite body and valid health")

func run() -> void:
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for frame in 900:
		await get_tree().physics_frame
		if world.ready_for_play: break
	check(world.ready_for_play, "World becomes ready without reading a player profile")
	if world.ready_for_play:
		for frame in 12: await get_tree().process_frame
		# Hold the controller steady while configuring its real actor directly.
		world.set_process(false)
		world.set_physics_process(false)
		world.companion.set_physics_process(false)
		var originals: Dictionary = world.fstate.creatures.duplicate(true)
		for species in ["deinosuchus", "triceratops"]:
			for legacy in ["", "ember", "cinder", "tide"]:
				for growth in [1, 50, 100]:
					for prime in [false, true]:
						var record := CreatureRecordNormalizer.fresh_record("bred-a1", species)
						record.prime = prime
						record.growth = growth
						record.legacy_companion_id = legacy
						await audit_actor(world, record)
		var legacy_records := CompanionPartyState.legacy_records(["ember", "cinder", "tide"], {})
		for id in legacy_records:
			for growth in [1, 50, 100]:
				for prime in [false, true]:
					var record: Dictionary = legacy_records[id].duplicate(true)
					record.growth = growth
					record.prime = prime
					await audit_actor(world, record)
		check(world.fstate.creatures == originals, "Rendering does not rewrite the owned collection")
		var carried := CreatureRecordNormalizer.fresh_record("bred-a1", "deinosuchus")
		carried.legacy_companion_id = "cinder"
		carried.growth = 100
		carried.prime = true
		var carried_json: Variant = JSON.parse_string(JSON.stringify(carried))
		check(carried_json is Dictionary and CreatureRecordNormalizer.normalize_record(carried_json) == carried,
			"Record JSON preserves defensive provenance cases without rewriting them")
		# A normalizer-accepted record is not necessarily a valid whole campaign.
		# Save the actual owned collection, with its real active companion restored.
		world.companion.configure_record(originals[world.fstate.active_party[0]], 0, world.fstate)
		var payload := world.snapshot()
		check(M33Save.valid(payload), "Original owned companions remain a valid campaign save")
		var serialized: Variant = JSON.parse_string(M36Save.payload_json(M36Save.envelope("m367-models", 1, payload)))
		check(serialized is Dictionary and M36Save.valid_envelope(serialized, "m367-models"), "Profile checksum and schema survive JSON roundtrip")
		if serialized is Dictionary and M36Save.valid_envelope(serialized, "m367-models"):
			var restored := M36Save.payload_from_envelope(serialized, "m367-models")
			check(MissionLodgeState.same(restored.state.creatures, originals), "Campaign roundtrip preserves the actual owned records")
			await audit_actor(world, restored.state.creatures[world.fstate.active_party[0]])

		# Real campaign factory: check named guardian appearance and unchanged combat.
		var guardians := [[10, "carnotaurus"], [30, "triceratops"], [40, "allosaurus"], [60, "allosaurus"], [100, "tyrannosaurus"], [130, "deinosuchus"], [150, "deinosuchus"]]
		for offset in [0, 9000]:
			for entry in guardians:
				var stage: int = int(entry[0]) + offset
				var info := ExpeditionCatalog.encounter(stage)
				world._spawn_stage(stage, world.zone_serial)
				var enemy: FrontierEnemy = world.enemies[0] if world.enemies.size() == 1 else null
				check(is_instance_valid(enemy) and enemy.boss, "Named guardian uses the real boss encounter path")
				if not is_instance_valid(enemy): continue
				enemy.set_physics_process(false)
				check(enemy.visual.kind == CreatureVisualCatalog.role_for_species(str(entry[1])), "Named guardian model matches %s at stage%d" % [entry[1], stage])
				check(is_equal_approx(enemy.max_health, float(info.hp)) and is_equal_approx(enemy.hit_damage, float(info.damage)), "Guardian health and damage remain unchanged")
				check(enemy.display_name == "%d / %s" % [stage, info.name], "Guardian keeps its campaign title")
				var hits := enemy.get_children().filter(func(node: Node): return node is CollisionShape3D)
				var shape := (hits[0] as CollisionShape3D).shape as CapsuleShape3D if hits.size() == 1 else null
				check(shape != null and is_equal_approx(shape.radius, 0.75) and is_equal_approx(shape.height, 2.4), "Guardian combat collision remains unchanged")
		world._spawn_stage(20, world.zone_serial)
		check(world.enemies[0].visual.kind == "alpha", "Ambiguous Grove Guardian retains its established appearance")
		world._spawn_stage(5, world.zone_serial)
		check(world.enemies[0] is MiniRexEnemy, "Mini Rex encounter remains unchanged")
		world._spawn_stage(1, world.zone_serial)
		check(world.enemies[0] is WorldSpeciesEnemy, "Ordinary wildlife roster remains unchanged")
	M24Music.stop_for_exit()
	var released: WeakRef = weakref(world)
	world.queue_free()
	for frame in 3: await get_tree().process_frame
	check(released.get_ref() == null, "World scene and its actor tree are freed before exit")
	print("[Primalbound World] M36.7 MODELS %s: %d checks / species identity, growth, originals and save roundtrip" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(1 if not failures.is_empty() else 0)
