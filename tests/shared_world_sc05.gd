extends Node
## SC05: original visual families, the real encounter factory, companions and session goals.
const Style = preload("res://scripts/shared_core/original_creature_style.gd")
const Goal = preload("res://scripts/shared_core/milestone_goal.gd")
const ExistingAudit = preload("res://tests/pb_c05_encounter_audit.gd")
var checks: int = 0
var failures: Array[String] = []
var rows: Array = []
var companion_variants: int = 0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	call_deferred("run")

func check(ok: bool, detail: String) -> void:
	checks += 1
	if not ok:
		failures.append(detail)
		push_error("FAIL: SC05 " + detail)

func frames(count: int = 2) -> void:
	for _frame in range(count):
		await get_tree().process_frame

func inspect_visual(visual: ActorVisual, expected: String, context: String) -> void:
	check(is_instance_valid(visual), context + " has a visual")
	if not is_instance_valid(visual):
		return
	check(visual.kind == expected, context + " keeps its species-specific role")
	var report: Dictionary = Style.inspect(visual)
	check(bool(report.ok), context + " original style: " + str(report.reason))
	if bool(report.ok):
		rows.append({"context": context, "role": visual.kind, "family": report.family, "source": report.source})

func policy_checks() -> void:
	for args in [[], ["--pb-detailed-model-preview"], ["--play", "--pb-detailed-model-preview"], ["--shared-world-sc05", "--pb-detailed-model-preview"], ["--pb-c03-visual-test"], ["--pb-c03-visual-test", "--pb-detailed-model-preview", "--play"]]:
		check(not Style.detailed_qa_allowed(PackedStringArray(args)), "ordinary/ambiguous launch cannot enable detailed models")
	check(Style.detailed_qa_allowed(PackedStringArray(["--pb-c03-visual-test", "--pb-detailed-model-preview"])), "only the explicit two-flag standalone QA runner retains its preview")
	check(not PB_CreatureVisuals.detailed_preview_enabled(), "SC05 gameplay audit stays stylised even with the legacy preview flag")
	check(Style.RIGS.alpha == CreatureVisualCatalog.LEGACY_ASSETS.alpha and str(Style.RIGS.alpha).ends_with("/Trex.fbx"), "the original Rex rig is preserved")

func goal_checks() -> void:
	var goal = Goal.new()
	var record: Dictionary = {"id": "ember", "species_id": "world-velociraptor", "display_name": "Ember", "growth": 42, "prime": false}
	var original: Dictionary = record.duplicate(true)
	check(bool(goal.pin(record, 40, "profile-a").ok), "session goal can pin an existing milestone")
	check(record == original, "pinning does not mutate the companion")
	var view: Dictionary = goal.view(record, 40, "profile-a", true)
	check(view.target_growth == 45 and view.remaining_xp == 2840 and view.progress_percent == 0.0, "goal starts from exact existing earned-XP thresholds")
	view = goal.view(record, 42, "profile-a", true)
	check(view.remaining_xp == 2838 and view.progress_percent > 0, "earned progress updates without an additional award")
	check(goal.view(record, 42, "profile-a", true) == view, "repeated refresh cannot duplicate progress")
	check(not bool(goal.view(record, 42, "profile-a", false).active_party), "reserve status does not promise combat XP")
	check(not bool(goal.view(record, 999, "profile-a", true, true).visible) and goal.creature_id == "ember", "practice is suspended rather than counted")
	record.growth = 45
	view = goal.view(record, 0, "profile-a", true)
	check(bool(view.complete) and view.target_growth == 45 and view.progress_percent == 100.0, "completed target does not silently advance or grant a reward")
	check(not bool(record.prime), "tracking never awakens Prime")
	goal.clear()
	check(not bool(goal.view(record, 0, "profile-a", true).visible), "clear removes only transient tracking")
	record.growth = 42
	goal.pin(record, 40, "profile-a")
	check(not bool(goal.view(record, 40, "profile-b", true).visible) and goal.creature_id.is_empty(), "profile changes clear the session goal")
	goal.pin(record, 40, "profile-a")
	check(not bool(goal.view({}, 0, "profile-a", true).visible), "missing ownership clears the session goal")
	goal.pin(record, 40, "profile-a")
	record.growth = 41
	check(not bool(goal.view(record, 0, "profile-a", true).visible), "restoring an earlier growth state clears stale tracking")
	record.growth = 42
	goal.pin(record, 40, "profile-a")
	check(not bool(goal.view(record, 39, "profile-a", true).visible), "restoring earlier partial XP clears stale tracking")
	record.growth = 100
	check(not bool(goal.pin(record, 0, "profile-a").ok), "fully grown companions cannot pin a nonexistent milestone")
	check(not bool(goal.pin({}, 0, "profile-a").ok), "invalid companion cannot be pinned")
	check(not bool(Goal.new().view(original, 40, "profile-a", true).visible), "a new session begins without inherited tracking")

func audit_stages() -> Dictionary:
	var representatives: Dictionary = {}
	check(ExpeditionCatalog.TOTAL_STAGES == 10000, "full existing expedition count is retained")
	for stage in range(1, ExpeditionCatalog.TOTAL_STAGES + 1):
		var encounter: Dictionary = ExpeditionCatalog.encounter(stage)
		check(not encounter.is_empty(), "stage %d exists" % stage)
		if encounter.is_empty():
			continue
		var species: String = WorldSpeciesRoster.species_for_stage(stage)
		var guardian: String = WorldSpeciesRoster.guardian_species_for_stage(stage)
		var key: String = ""
		if bool(encounter.boss):
			check(species.is_empty(), "guardian is not replaced with ordinary wildlife")
			key = "guardian:" + guardian
			for token in ExistingAudit.TOKENS:
				if str(encounter.name).to_lower().contains(str(token)):
					check(guardian == str(ExistingAudit.TOKENS[token]), "named guardian species matches its title")
		elif int(encounter.level) % 10 == 5:
			check(species.is_empty() and guardian.is_empty(), "Mini Rex slot is preserved")
			key = "mini"
		else:
			check(WorldSpeciesRoster.has_profile(species), "every wildlife stage has a reviewed species")
			key = "wild:" + species
		if not representatives.has(key):
			representatives[key] = stage
	return representatives

func catalogue_gallery() -> void:
	var gallery := Node3D.new()
	add_child(gallery)
	var roles: Dictionary = {}
	for source in [CreatureVisualCatalog.SPECIES, CreatureVisualCatalog.HYBRIDS, CreatureVisualCatalog.MUTANTS]:
		for id in source:
			roles[str(source[id].visual_role)] = str(id)
	roles["field_austroraptor"] = "wild austroraptor"
	var index: int = 0
	for role in roles:
		var visual := ActorVisual.new()
		gallery.add_child(visual)
		visual.configure(str(role))
		inspect_visual(visual, str(role), "catalogue " + str(roles[role]))
		if Style.RIGS.has(role):
			check(is_instance_valid(visual.animator), "original rig retains authored animations: " + str(role))
			# Exercise the real streaming path on a fresh actor. Replacing an
			# already imported/tinted rig with itself is not the gameplay path
			# and triggers stale-material diagnostics in the engine renderer.
			var streamed := ActorVisual.new()
			gallery.add_child(streamed)
			M35AssetStreamer.enabled = true
			streamed.configure(str(role))
			for _frame in range(600):
				await get_tree().process_frame
				if is_instance_valid(streamed.animator):
					break
			M35AssetStreamer.enabled = false
			check(is_instance_valid(streamed.animator), "original rig arrives through the actual model streamer")
			inspect_visual(streamed, str(role), "streamed " + str(role))
			streamed.queue_free()
			await frames(3)
		visual.position = Vector3(float(index % 8) * 5.0 - 17.5, 0, float(index / 8) * 5.0 - 12.5)
		visual.rotation.y = -0.8
		visual.scale = Vector3.ONE * 0.65
		if OS.get_cmdline_user_args().has("--sc-capture"):
			var label := Label3D.new()
			label.text = str(roles[role]).replace("hybrid-", "H: ").replace("-", " ")
			label.font_size = 24
			label.pixel_size = 0.011
			label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
			label.no_depth_test = true
			label.position = visual.position + Vector3(0, 0.1, 1.5)
			gallery.add_child(label)
		index += 1
	check(index == roles.size() and index >= 40, "all registered species, hybrids, mutants and wildlife aliases were rendered")
	if OS.get_cmdline_user_args().has("--sc-capture") and DisplayServer.get_name() != "headless":
		var camera := Camera3D.new()
		gallery.add_child(camera)
		camera.projection = Camera3D.PROJECTION_ORTHOGONAL
		camera.size = 33.0
		camera.position = Vector3(0, 28, 38)
		camera.look_at(Vector3.ZERO)
		camera.current = true
		var light := DirectionalLight3D.new()
		light.rotation_degrees = Vector3(-50, -25, 0)
		light.light_energy = 1.4
		gallery.add_child(light)
		var environment := WorldEnvironment.new()
		environment.environment = Environment.new()
		environment.environment.background_mode = Environment.BG_COLOR
		environment.environment.background_color = Color(0.08, 0.13, 0.12)
		environment.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
		environment.environment.ambient_light_color = Color.WHITE
		environment.environment.ambient_light_energy = 0.65
		gallery.add_child(environment)
		get_window().content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
		get_window().content_scale_size = Vector2i.ZERO
		get_window().size = Vector2i(1920, 1200)
		await frames(8)
		await capture("original-model-roster")
	gallery.queue_free()
	await frames(4)

func capture(name: String) -> void:
	if not OS.get_cmdline_user_args().has("--sc-capture") or DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	DirAccess.make_dir_recursive_absolute("res://reports/shared-world/sc05")
	var image: Image = get_viewport().get_texture().get_image()
	check(image.save_png("res://reports/shared-world/sc05/" + name + ".png") == OK, "native " + name + " screenshot retained")

func progress(state: GrowthState) -> Dictionary:
	return {"wallet": state.creature_wallet.duplicate(true), "records": state.creatures.duplicate(true), "xp": state.growth_training_xp.duplicate(true), "party": state.active_party.duplicate(true)}

func run() -> void:
	policy_checks()
	goal_checks()
	var representatives: Dictionary = audit_stages()
	var old_streaming: bool = M35AssetStreamer.enabled
	M35AssetStreamer.enabled = false
	await catalogue_gallery()
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _frame in range(900):
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play, "actual World is ready for visual and tracking checks")
	if world.ready_for_play:
		world.set_process(false)
		world.set_physics_process(false)
		world.player.set_physics_process(false)
		world.companion.set_physics_process(false)
		var state := world.fstate as GrowthState
		var originals: Dictionary = state.creatures.duplicate(true)
		for source in [CreatureVisualCatalog.SPECIES, CreatureVisualCatalog.HYBRIDS]:
			for species in source:
				if not WorldCreatureRegistry.valid_species(str(species)):
					continue
				for growth in [1, 50, 75, 100]:
					var record: Dictionary = CreatureRecordNormalizer.fresh_record("bred-a1", str(species), "Style audit", "hybrid" if str(species).begins_with("hybrid-") else "bred")
					record.growth = growth
					record.prime = growth >= 75
					var unchanged: Dictionary = record.duplicate(true)
					world.companion.configure_record(record, 0, state)
					world.companion.set_physics_process(false)
					await frames()
					inspect_visual(world.companion._visual_root, str(source[species].visual_role), "companion %s / growth %d" % [species, growth])
					check(record == unchanged, "visual changes preserve the source creature record")
					var visual_id: int = world.companion._visual_root.get_instance_id()
					world.companion.ridden = true
					world.companion._update_saddle()
					world.companion.update_collision()
					check(world.companion._visual_root.get_instance_id() == visual_id and bool(Style.inspect(world.companion._visual_root).ok), "mount uses the same original companion model")
					world.companion.ridden = false
					world.companion.update_collision()
					companion_variants += 1
		check(state.creatures == originals, "the roster is not rewritten by any rendering audit")
		world.companion.configure_record(originals[state.active_party[0]], 0, state)
		for key in representatives:
			var stage: int = int(representatives[key])
			world._spawn_stage(stage, world.zone_serial)
			for enemy in world.enemies:
				enemy.set_physics_process(false)
			await frames()
			check(not world.enemies.is_empty(), "real stage factory created " + str(key))
			for enemy in world.enemies:
				var species: String = str(key).get_slice(":", 1)
				var role: String = "alpha" if str(key) == "mini" or species.is_empty() else WorldSpeciesRoster.visual_role(species) if str(key).begins_with("wild:") else CreatureVisualCatalog.role_for_species(species)
				inspect_visual(enemy.visual, role, "real encounter " + str(key))
		for id in CreatureVisualCatalog.MUTANTS:
			var mutant := MutantGuardian.new()
			mutant.mutant_id = str(id)
			mutant.boss = true
			add_child(mutant)
			mutant.set_physics_process(false)
			await frames()
			inspect_visual(mutant.visual, CreatureVisualCatalog.role_for_mutant(str(id)), "mutant actor " + str(id))
			mutant.queue_free()
			await frames()
		var hud := world.hud as M36HUD
		var before: Dictionary = progress(state)
		hud.open_training_planner("ember")
		await frames()
		var pin := hud.modal.find_child("PinCompanionMilestone", true, false) as Button
		check(pin != null, "planner exposes the live tracking action")
		if pin != null:
			pin.pressed.emit()
		check(hud.milestone_goal.creature_id == "ember" and progress(state) == before, "real planner pin changes no party, XP, wallet or creature")
		check(not bool(hud.pin_companion_milestone("not-owned").ok) and progress(state) == before, "unowned goal is rejected without mutation")
		var first: Dictionary = hud.milestone_goal_view()
		state.award_growth_xp("combat")
		var after_event: Dictionary = progress(state)
		var earned: Dictionary = hud.milestone_goal_view()
		check(int(earned.remaining_xp) == int(first.remaining_xp) - GrowthCatalog.xp_for_event("combat"), "HUD tracks one real existing XP event")
		for _refresh in range(20):
			hud.refresh_milestone_goal()
		check(progress(state) == after_event, "twenty HUD refreshes cannot award progress again")
		world.training_session_active = true
		check(not bool(hud.milestone_goal_view().visible) and not bool(hud.pin_companion_milestone("ember").ok), "practice suspends tracking and cannot pin synthetic progress")
		world.training_session_active = false
		get_tree().paused = false
		hud.modal.hide()
		hud.pause_panel.hide()
		hud.gear_panel.hide()
		for dimensions in [Vector2i(1280, 720), Vector2i(960, 600)]:
			get_window().content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
			get_window().content_scale_size = Vector2i.ZERO
			get_window().size = dimensions
			hud.refresh_milestone_goal()
			await frames(5)
			check(hud.milestone_panel.visible and get_viewport().get_visible_rect().encloses(hud.milestone_panel.get_global_rect()), "live tracker is bounded at %dx%d" % [dimensions.x, dimensions.y])
			for button in hud.root_control.find_children("*", "Button", true, false):
				if str(button.text).begins_with("Journal") and button.is_visible_in_tree():
					check(not hud.milestone_panel.get_global_rect().intersects(button.get_global_rect()), "tracker does not overlap the Journal control")
			await capture("%dx%d-live-goal" % [dimensions.x, dimensions.y])
		hud.open_shared_catalogue()
		hud.refresh_milestone_goal()
		check(not hud.milestone_panel.visible, "tracker hides behind menus rather than covering their controls")
		hud.clear_companion_milestone()
		check(hud.milestone_goal.creature_id.is_empty() and progress(state) == after_event, "clear is presentation-only")
		check(M33Save.valid(world.snapshot()), "campaign save format remains valid after actual earned progress")
	get_tree().paused = false
	M24Music.stop_for_exit()
	world.queue_free()
	await frames(6)
	M35AssetStreamer.enabled = old_streaming
	print("SC05_EVIDENCE " + JSON.stringify({"style": Style.STYLE_ID, "stages_scanned": ExpeditionCatalog.TOTAL_STAGES, "real_encounter_categories": representatives.size(), "companion_growth_variants": companion_variants, "inspected_visuals": rows, "failures": failures}))
	print("SC05_WORLD PASS: %d checks" % checks if failures.is_empty() else "FAIL: SC05_WORLD / %d failures" % failures.size())
	get_tree().quit(0 if failures.is_empty() else 1)
