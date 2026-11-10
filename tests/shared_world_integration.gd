extends Node
## SC02/03 uses the real M36 HUD, world transaction and checksummed profile store.
const Bridge = preload("res://scripts/shared_core/world_catalog_bridge.gd")
const Plan = preload("res://scripts/shared_core/growth_plan.gd")
const Fixture = preload("res://tests/shared_world_fixture.gd")
var checks: int = 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: SC02/03 " + message)

func labels(node: Node) -> String:
	var text: String = ""
	for label in node.find_children("*", "Label", true, false):
		text += str(label.text) + "\n"
	return text

func economic_state(state: GrowthState) -> Dictionary:
	return {"creatures": state.creatures.duplicate(true), "xp": state.growth_training_xp.duplicate(true), "wallet": state.creature_wallet.duplicate(true), "party": state.active_party.duplicate(true), "frontier": state.frontier, "codex": state.snapshot().get("codex", {}).duplicate(true)}

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	if OS.get_cmdline_user_args().has("--sc-reload"):
		reload_profiles()
		return
	var audit: Dictionary = Bridge.audit()
	check(bool(audit.ok) and int(audit.mapped_count) == 21 and int(audit.total) == 49, "49 Web references and 21 explicit Field Guide identities")
	check(str(Bridge.find_world("tyrannosaurus").web.id) == "rex", "Tyrannosaurus uses the reviewed rex ID")
	check(str(Bridge.find_world("omniraptor").web.id) == "omni", "Omniraptor is not silently linked to Velociraptor")
	check(Bridge.find_world("ember").is_empty() and Bridge.find_world("invented-hybrid").is_empty(), "unmapped identities remain unmapped")
	check(Bridge.search(audit.rows, "DEATH ROLL").size() == 1, "case-insensitive ability search")
	check(Bridge.search(audit.rows, "", true).size() == 21, "mapping-only filter")
	check(Bridge.search(audit.rows, "__missing__").is_empty(), "unknown search returns no entries")
	var wrong: Dictionary = Bridge.WORLD_TO_WEB.duplicate(true)
	wrong.tyrannosaurus = "raptor"
	check(not bool(Bridge.audit(wrong).ok), "wrong species identity fails closed")
	wrong = Bridge.WORLD_TO_WEB.duplicate(true)
	wrong.omniraptor = "rex"
	check(not bool(Bridge.audit(wrong).ok), "duplicate mapping fails closed")
	wrong = Bridge.WORLD_TO_WEB.duplicate(true)
	wrong.erase("tyrannosaurus")
	check(not bool(Bridge.audit(wrong).ok), "incomplete mapping needs explicit review")
	var linked: Dictionary = Bridge.find_world("gallimimus")
	check(str(linked.web.diet) == "Omnivore" and str(linked.world.diet) == "Herbivore", "different Web/World reference data is retained, not overwritten")
	linked.web.diet = "Changed"
	check(str(Bridge.find_world("gallimimus").web.diet) == "Omnivore", "returned mapping metadata is independent")
	var plan: Dictionary = Plan.describe({"growth": 42, "prime": false}, 40)
	check(bool(plan.ok) and int(plan.target_growth) == 45 and int(plan.xp_remaining) == 2840, "multi-step XP sums existing thresholds and deducts earned XP")
	check(int(plan.health_gain_pct) == 5 and int(plan.attack_gain_pct) == 0, "next milestone benefit is calculated from actual World bonuses")
	check(int(plan.event_counts.combat) == 1420 and int(plan.event_counts.guardian) == 284 and int(plan.event_counts.mutant) == 190 and int(plan.event_counts.lodge) == 474, "event estimates round up independently")
	check(not plan.event_rates.has("training"), "practice is not advertised as an earning route")
	check(int(Plan.describe({"growth": 74}, 0).target_growth) == 75 and not bool(Plan.describe({"growth": 74}, 0).prime_eligible), "Prime eligibility begins only at 75 percent")
	check(int(Plan.describe({"growth": 75}, 0).target_growth) == 85 and bool(Plan.describe({"growth": 75}, 0).prime_eligible), "reaching Prime eligibility does not set awakened")
	check(bool(Plan.describe({"growth": 100}, 0).complete), "fully grown companions have no purchasable next milestone")
	check(not bool(Plan.describe({"growth": -1}, 0).ok) and not bool(Plan.describe({"growth": 42.5}, 0).ok) and not bool(Plan.describe({"growth": true}, 0).ok) and not bool(Plan.describe({"growth": 42}, -1).ok), "malformed growth cannot produce an order")

	var world = Fixture.new()
	add_child(world)
	for _frame in range(900):
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play and world.hud is M36HUD, "actual World scene and M36 HUD become playable")
	if not world.ready_for_play:
		finish(world)
		return
	check(not world.testing, "integration uses real M36 profile writes, not the testing save bypass")
	var state := world.fstate as GrowthState
	state.creatures = CompanionPartyState.legacy_records(["ember", "cinder"], {})
	state.active_party = ["ember"]
	state.creatures.ember.growth = 42
	state.creatures.cinder.growth = 75
	state.creatures.cinder.prime = false
	state.growth_training_xp = {"ember": 40, "cinder": 0}
	state.creature_wallet.bones = 500000
	state._sync_legacy_mirrors()
	# Cinder is authored to unlock only after stage 10. The earlier fixture
	# illegally added Cinder at frontier 1, and the real save guard rejected it.
	state.frontier = 1
	check(not M33Save.valid(world.snapshot()), "a Cinder fixture before its authored unlock remains invalid")
	state.frontier = 11
	var start_valid: bool = M33Save.valid(world.snapshot())
	check(start_valid, "test fixture satisfies existing companion unlock and schema-330 save rules")
	if not start_valid or world.testing:
		finish(world)
		return
	var hud := world.hud as M36HUD
	var before: Dictionary = economic_state(state)
	hud.open_field_guide()
	check(hud.modal.find_child("SharedCatalogueEntry", true, false) != null and hud.modal.find_child("CompanionPlannerEntry", true, false) != null, "both features are reachable through the in-game Field Guide")
	hud.open_shared_catalogue()
	check(hud.shared_catalogue_results.get_child_count() == 49, "real game reference panel displays all 49 entries")
	hud.shared_catalogue_search.text = "kentro"
	hud.shared_catalogue_search.text_changed.emit("kentro")
	check(hud.shared_catalogue_results.get_child_count() == 1 and labels(hud.shared_catalogue_results).contains("No reviewed Field Guide link"), "unmapped Kentrosaurus is labelled reference-only")
	hud.shared_catalogue_filter.button_pressed = true
	check(labels(hud.shared_catalogue_results).contains("No matching creatures"), "mapping filter and search combine correctly")
	hud.open_species("gallimimus")
	check(labels(hud.modal).contains("Catalogue difference retained"), "species card displays the reviewed metadata difference")
	hud.open_training_planner("ember")
	check(labels(hud.modal).contains("2840 XP") and labels(hud.modal).contains("14190 Bones"), "planner shows actual earned path and existing Bones quote")
	check(economic_state(state) == before, "browsing, searching and planning change no progress, wallet, party or research")
	hud.open_training_planner("cinder")
	check(labels(hud.modal).contains("75% growth") and labels(hud.modal).contains("Apex Reflexes"), "switching companions displays that companion's own next target")
	check(economic_state(state) == before, "switching planned companion does not change the active party")

	get_tree().paused = false
	hud.pause_panel.hide()
	world.player.global_position = world.growth_focus.global_position
	check(bool(world.growth_focus_available()), "test uses the actual physical Growth Focus")
	hud.open_growth_focus()
	check(hud.modal.find_child("GrowthMilestonePlanner", true, false) != null, "planner is also reachable from the physical Growth Focus")
	hud._review_milestone_order("ember")
	check(labels(hud.modal).contains("Clear 40 partial training XP"), "review discloses loss of partial XP before any spend")
	check(economic_state(state) == before, "opening a purchase review is not a purchase")
	var quote: Dictionary = state.quote_growth("ember", 3)
	var applied: Dictionary = hud._confirm_milestone_order("ember", 3, str(quote.token))
	var purchase_ok: bool = bool(applied.get("ok", false)) and int(state.creatures.ember.growth) == 45 and state.wallet_count("bones") == 485810 and state.growth_xp("ember") == 0
	check(purchase_ok, "confirmed milestone uses the existing atomic growth/spend/save transaction: " + str(applied.get("reason", "")))
	# Negative tests must start after a genuinely saved successful purchase.
	if not purchase_ok:
		finish(world)
		return
	check(int(state.creatures.cinder.growth) == 75 and not bool(state.creatures.cinder.prime), "other companions and Prime remain unchanged")
	var after: Dictionary = economic_state(state)
	check(not bool(hud._confirm_milestone_order("ember", 3, str(quote.token)).get("ok", false)) and economic_state(state) == after, "duplicate confirmation cannot spend or award twice")
	var stale: Dictionary = state.quote_growth("ember", 5)
	state.award_growth_xp("combat")
	var after_combat: Dictionary = economic_state(state)
	check(not bool(hud._confirm_milestone_order("ember", 5, str(stale.token)).get("ok", false)) and economic_state(state) == after_combat, "new earned XP invalidates an old order without being lost")
	quote = state.quote_growth("ember", 5)
	world.reject_growth_save = true
	check(not bool(hud._confirm_milestone_order("ember", 5, str(quote.token)).get("ok", false)) and economic_state(state) == after_combat, "a failed save rolls back both spending and companion changes")
	world.reject_growth_save = false
	quote = state.quote_growth("ember", 5)
	world.player.global_position += Vector3(100, 0, 0)
	check(not bool(hud._confirm_milestone_order("ember", 5, str(quote.token)).get("ok", false)) and economic_state(state) == after_combat, "remote confirmation is rejected by the physical service gate")
	world.player.global_position = world.growth_focus.global_position
	world.training_session_active = true
	check(not bool(hud._confirm_milestone_order("ember", 5, str(quote.token)).get("ok", false)) and economic_state(state) == after_combat, "the planner cannot purchase growth inside an isolated practice session")
	world.training_session_active = false
	state.creature_wallet.bones = 0
	quote = state.quote_growth("ember", 5)
	var empty_wallet: Dictionary = economic_state(state)
	check(not bool(hud._confirm_milestone_order("ember", 5, str(quote.token)).get("ok", false)) and economic_state(state) == empty_wallet, "insufficient funds cannot change growth")
	state.creature_wallet.bones = 485810
	world.apply_party_runtime()
	var payload: Dictionary = world.snapshot()
	check(int(payload.version) == 330 and M33Save.valid(payload), "new UI and transactions retain the existing valid schema-330 payload")
	var store := M36Save.new()
	var one: bool = store.write_profile("sc02-profile-a", payload, "user://sc02-fixtures/a/world.json")
	check(one, "existing checksummed profile store accepts progressed companion: " + store.last_error)
	var separate: Dictionary = payload.duplicate(true)
	separate.state.creatures.ember.growth = 42
	separate.state.growth_training_xp.ember = 40
	var two: bool = store.write_profile("sc02-profile-b", separate, "user://sc02-fixtures/b/world.json")
	check(two, "second local profile remains independently writable: " + store.last_error)
	check(store.read_envelope("user://sc02-fixtures/a/world.json", "sc02-profile-b").is_empty(), "profile identity prevents cross-profile loading")
	check(not state.snapshot().has("shared_catalogue") and not state.snapshot().has("training_plan"), "reference data and transient plans do not enter campaign saves")

	if OS.get_cmdline_user_args().has("--sc-capture") and DisplayServer.get_name() != "headless":
		hud.open_training_planner("ember")
		await RenderingServer.frame_post_draw
		var image: Image = get_viewport().get_texture().get_image()
		DirAccess.make_dir_recursive_absolute("res://reports/shared-world")
		check(image.save_png("res://reports/shared-world/planner.png") == OK, "native planner capture saved")
		hud.open_shared_catalogue()
		hud.shared_catalogue_search.text = "galli"
		hud.shared_catalogue_search.text_changed.emit("galli")
		await RenderingServer.frame_post_draw
		image = get_viewport().get_texture().get_image()
		check(image.save_png("res://reports/shared-world/catalogue.png") == OK, "native reference capture saved")
	finish(world)

func reload_profiles() -> void:
	var store := M36Save.new()
	var first: Dictionary = store.load_profile("sc02-profile-a", "user://sc02-fixtures/a/world.json", "user://sc02-fixtures/no-legacy.json")
	var second: Dictionary = store.load_profile("sc02-profile-b", "user://sc02-fixtures/b/world.json", "user://sc02-fixtures/no-legacy.json")
	check(not first.is_empty() and not second.is_empty(), "both profiles reload through the real store in a separate process")
	if not first.is_empty() and not second.is_empty():
		check(int(first.version) == 330 and int(second.version) == 330, "both files retain schema 330")
		check(int(first.state.creatures.ember.growth) == 45 and int(first.state.growth_training_xp.ember) == 2, "confirmed growth and later earned XP survive process restart")
		check(int(second.state.creatures.ember.growth) == 42 and int(second.state.growth_training_xp.ember) == 40, "second profile keeps its separate growth and XP")
		check(not bool(first.state.creatures.cinder.prime), "planner did not awaken Prime during saving or reload")
	print("SC02_RELOAD PASS: %d checks" % checks if failures.is_empty() else "FAIL: SC02_RELOAD")
	get_tree().quit(0 if failures.is_empty() else 1)

func finish(world: Node) -> void:
	print("SC02_WORLD PASS: %d checks" % checks if failures.is_empty() else "FAIL: SC02_WORLD / %d failures" % failures.size())
	get_tree().paused = false
	M24Music.stop_for_exit()
	world.queue_free()
	await get_tree().process_frame
	get_tree().quit(0 if failures.is_empty() else 1)
