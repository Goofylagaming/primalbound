extends Node
## M36.6 original species rollout checks. The test never writes actual profiles.
var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	var ids := WorldSpeciesRoster.SPECIES_IDS
	var distinct: Dictionary = {}
	for species_id in ids:
		check(WorldSpeciesRoster.has_profile(species_id), "Original species profile available: " + species_id)
		var role := WorldSpeciesRoster.visual_role(species_id)
		check(not CreatureVisualCatalog.profile_for_role(role).is_empty(), "Original model role available: " + species_id)
		distinct[species_id] = true
	check(ids.size() == 19 and distinct.size() == 19, "All 19 non-Rex PSK-species counterparts are present without duplicate IDs")
	check(not WorldSpeciesRoster.has_profile("unknown-species"), "Unlicensed or unknown species IDs do not appear in the roster")
	check(WorldSpeciesRoster.species_for_stage(5).is_empty() and WorldSpeciesRoster.species_for_stage(15).is_empty(), "M36.5 Mini Rex stage slots remain untouched")
	check(WorldSpeciesRoster.species_for_stage(10).is_empty() and WorldSpeciesRoster.species_for_stage(20).is_empty(), "Guardian stage slots remain untouched")

	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	check(world != null, "M36.6 world opens")
	if world == null:
		get_tree().quit(1)
		return
	world.testing = true
	add_child(world)
	for _i in range(900):
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play, "Current World becomes playable without reading a user profile")
	if not world.ready_for_play:
		M24Music.stop_for_exit()
		world.queue_free()
		get_tree().quit(1)
		return

	# Regression for the screenshot: legacy SettlementHUD controls belong in
	# the scrolling pause menu, not its narrow viewport sibling.
	var hud := world.hud as M36HUD
	var load_button: Button
	var help_label: Label
	for button in hud.pause_menu.find_children("*", "Button", true, false):
		if (button as Button).text == "Load checkpoint [F9]":
			load_button = button as Button
	for node in hud.pause_menu.find_children("*", "Label", true, false):
		if (node as Label).text.contains("mouse wheel zoom"):
			help_label = node as Label
	check(is_instance_valid(load_button) and load_button.get_parent() == hud.pause_menu, "Load checkpoint action stays inside scrolling pause menu")
	check(is_instance_valid(help_label) and help_label.get_parent() == hud.pause_menu, "Keyboard hints stay inside scrolling pause menu")
	var pause_container := hud.pause_scroll.get_parent() as Control
	check(pause_container.get_child_count() == 1 and pause_container.get_child(0) == hud.pause_scroll, "Pause viewport has no stray one-pixel-wide UI children")
	hud.pause_panel.show()
	await get_tree().process_frame
	if is_instance_valid(help_label):
		var help_rect := help_label.get_global_rect()
		var scroll_rect := hud.pause_scroll.get_global_rect()
		check(help_rect.size.x > 240.0 and help_rect.position.x >= scroll_rect.position.x - 1.0 and help_rect.end.x <= scroll_rect.end.x + 1.0, "Pause help text occupies a normal readable width")
	hud.pause_panel.hide()

	var seen: Dictionary = {}
	var stage_hp_ok := true
	var stage_damage_ok := true
	var all_roles_ok := true
	var all_small_ok := true
	for stage in range(1, 35):
		var info := ExpeditionCatalog.encounter(stage)
		world._spawn_stage(stage, world.zone_serial)
		var enemy: FrontierEnemy = world.enemies[0] if world.enemies.size() == 1 else null
		if int(info.level) % 10 == 0:
			check(is_instance_valid(enemy) and enemy.boss and not enemy is WorldSpeciesEnemy, "Guardian retains its boss encounter path outside the ordinary wildlife roster at stage %d" % stage)
		elif int(info.level) % 10 == 5:
			check(enemy is MiniRexEnemy, "Mini Rex retained at stage %d" % stage)
		else:
			var species_id := WorldSpeciesRoster.species_for_stage(stage)
			var wild := enemy as WorldSpeciesEnemy
			if wild == null:
				check(false, "Stage %d creates a WorldSpeciesEnemy" % stage)
				continue
			seen[species_id] = true
			check(wild.species_id == species_id and wild.display_name.contains(WorldSpeciesRoster.display_name(species_id)), "Stage %d uses matching species and public name" % stage)
			stage_hp_ok = stage_hp_ok and is_equal_approx(wild.max_health, float(info.hp))
			stage_damage_ok = stage_damage_ok and is_equal_approx(wild.hit_damage, float(info.damage))
			all_roles_ok = all_roles_ok and is_instance_valid(wild.visual) and wild.visual.kind == WorldSpeciesRoster.visual_role(species_id)
			all_roles_ok = all_roles_ok and is_instance_valid(wild.visual.model) and not wild.visual.meshes.is_empty()
			all_small_ok = all_small_ok and is_equal_approx(wild.visual.scale.x, 0.65)
			var collision := wild.get_children().filter(func(node: Node): return node is CollisionShape3D)
			all_small_ok = all_small_ok and collision.size() == 1 and (collision[0] as CollisionShape3D).shape is CapsuleShape3D
		await get_tree().process_frame
	check(seen.size() == 19, "All 19 species appear in the first 34 stages without replacing Rex or bosses")
	check(stage_hp_ok and stage_damage_ok, "Creature replacements retain the existing stage health and damage")
	check(all_roles_ok and all_small_ok, "All 19 smaller originals render with distinct role, mesh and collider")

	# Only a disposable test profile path is written. Real M36 profiles are not read.
	var save := M36Save.new()
	var id := "m366-species-check"
	var save_path := "user://m366_disposable_save_check/world.json"
	var payload := world.snapshot()
	check(M33Save.valid(payload), "Wildlife visuals leave the schema-330 campaign valid")
	var ok := save.write_profile(id, payload, save_path)
	check(ok, "Schema-330 gameplay snapshot verifies before disk promotion: " + save.last_error)
	if not ok:
		var attempted_file := FileAccess.open(save_path + ".tmp", FileAccess.READ)
		if attempted_file == null:
			print("M366 SAVE DIAGNOSTICS: temp missing; file-open error=" + str(FileAccess.get_open_error()))
		else:
			var size_bytes := attempted_file.get_length()
			var raw := attempted_file.get_as_text()
			attempted_file.close()
			var parsed: Variant = JSON.parse_string(raw)
			if parsed is Dictionary and parsed.get("payload") is Dictionary:
				var post_payload: Dictionary = parsed.payload
				print("M366 SAVE DIAGNOSTICS bytes=%d, schema=%s, M33 valid=%s, hash equal=%s, prehash=%s, posthash=%s" % [size_bytes, str(parsed.get("schema_version")), str(M33Save.valid(post_payload)), str(M36Save.payload_checksum(payload) == M36Save.payload_checksum(post_payload)), M36Save.payload_checksum(payload), M36Save.payload_checksum(post_payload)])
			else:
				print("M366 SAVE DIAGNOSTICS bytes=%d, JSON parsed=%s" % [size_bytes, str(parsed != null)])

	if ok:
		check(M36Save.valid_envelope(save.read_envelope(save_path, id), id), "Saved profile envelope and checksum verify after JSON reload")
		check(save.write_profile(id, payload, save_path), "Next profile save works and retains the backup: " + save.last_error)
		check(not save.history(id, save_path).is_empty(), "Earlier valid save remains available as recovery history")

	# Validate old and new checksum formats with a JSON-roundtrip payload.
	var normalized_variant: Variant = JSON.parse_string(M36Save.payload_json(payload))
	check(normalized_variant is Dictionary, "Normalized World payload remains valid JSON")
	if normalized_variant is Dictionary:
		var normalized: Dictionary = normalized_variant
		check(M36Save.payload_checksum(payload) == M36Save.payload_checksum(normalized), "Save checksum is stable after JSON roundtrip")
		var legacy_envelope := M36Save.envelope(id, 1, normalized)
		legacy_envelope.payload_sha256 = M36Save.legacy_payload_checksum(normalized)
		check(M36Save.valid_envelope(legacy_envelope, id), "Legacy verified World backup hash is still accepted")
		legacy_envelope.payload_sha256 = "0".repeat(64)
		check(not M36Save.valid_envelope(legacy_envelope, id), "Invalid checksum remains rejected after compatibility fix")

	M24Music.stop_for_exit()
	world.queue_free()
	await get_tree().process_frame
	if failures.is_empty():
		print("[Primalbound World] M36.6 SPECIES PASS: %d checks / 19 creatures, Mini Rex, guardians, stats and save compatibility" % checks)
		get_tree().quit(0)
	else:
		printerr("[Primalbound World] M36.6 SPECIES FAIL: %d of %d checks" % [failures.size(), checks])
		get_tree().quit(1)
