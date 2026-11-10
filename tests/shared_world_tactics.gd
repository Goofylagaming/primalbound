extends Node
## SC06 exercises actual companion attacks and controls in an isolated M36 world.
const Policy = preload("res://scripts/shared_core/companion_tactics.gd")
const Orders = preload("res://scripts/shared_core/companion_order_panel.gd")
const Style = preload("res://scripts/shared_core/original_creature_style.gd")
var checks: int = 0
var failures: Array[String] = []

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	call_deferred("run")

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: SC06 " + message)

func frames(count: int = 3) -> void:
	for _frame in range(count):
		await get_tree().process_frame

func key(code: Key) -> void:
	for pressed in [true, false]:
		var event := InputEventKey.new()
		event.keycode = code
		event.pressed = pressed
		Input.parse_input_event(event)
		await frames(2)

func progress(state: GrowthState) -> Dictionary:
	return {"creatures": state.creatures.duplicate(true), "party": state.active_party.duplicate(true),
		"wallet": state.creature_wallet.duplicate(true), "xp": state.growth_training_xp.duplicate(true),
		"mode": state.companion_mode, "cooldowns": state.skill_cooldowns.duplicate(true)}

func within_clipping(control: Control) -> bool:
	if not is_instance_valid(control):
		return false
	var rect: Rect2 = control.get_global_rect()
	var parent: Node = control.get_parent()
	while parent != null:
		if parent is Control and parent.clip_contents and not (parent as Control).get_global_rect().grow(2.0).encloses(rect):
			return false
		parent = parent.get_parent()
	return get_viewport().get_visible_rect().grow(2.0).encloses(rect)

func policy_tests() -> void:
	for order in Policy.ORDERS:
		for global_mode in ["assist", "passive"]:
			for engaged in [true, false]:
				for distance in [0.0, 3.0, 6.0, 6.01, 20.0, -1.0, INF, NAN]:
					var expected: bool = global_mode == "assist" and (order == "assist" or (order == "guard" and engaged and is_finite(distance) and distance >= 0.0 and distance <= 6.0))
					check(Policy.allows(order, global_mode, engaged, distance) == expected, "order/global/radius policy is deterministic")
	check(not Policy.valid("hunt-everything") and not Policy.allows("unknown", "assist", true, 1.0), "unknown orders fail closed")
	# Exercise the inherited order contract on the concrete actor used by World.
	var actor := PartyCompanion.new()
	check(actor.tactical_order == "assist", "new actors keep the original Assist default")
	actor.attack_cooldown = 7.0
	check(actor.set_tactical_order("follow") and actor.attack_cooldown == 7.0, "a tactical change never refunds attack cooldown")
	var revision: int = actor.tactical_revision
	check(actor.set_tactical_order("follow") and actor.tactical_revision == revision, "repeating the same order is a no-op")
	check(not actor.set_tactical_order("unknown") and actor.tactical_order == "follow" and actor.tactical_revision == revision, "invalid order cannot mutate an actor")
	actor.free()

func tick_actor(actor: PartyCompanion, count: int = 40) -> void:
	for _frame in range(count):
		actor._physics_process(1.0 / 60.0)
		await get_tree().physics_frame

func capture_orders(hud: M36HUD, dimensions: Vector2i) -> void:
	if not OS.get_cmdline_user_args().has("--sc-capture"):
		return
	check(DisplayServer.get_name() != "headless", "captures use a graphical renderer")
	if DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	var image: Image = get_viewport().get_texture().get_image()
	check(image.get_size() == dimensions, "tactics image has the measured viewport size")
	DirAccess.make_dir_recursive_absolute("res://reports/shared-world/sc06")
	check(image.save_png("res://reports/shared-world/sc06/%dx%d-orders.png" % [dimensions.x, dimensions.y]) == OK, "native tactics capture retained")

func run() -> void:
	policy_tests()
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _frame in range(900):
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play, "actual World boots for tactical acceptance")
	if not world.ready_for_play:
		await finish(world)
		return
	world.set_process(false)
	world.set_physics_process(false)
	world.player.set_physics_process(false)
	var state := world.fstate as GrowthState
	# Explicitly honour Cinder's existing frontier unlock rather than weaken a save validator.
	state.frontier = 11
	state.creatures = CompanionPartyState.legacy_records(["ember", "cinder"], {})
	state.active_party = ["ember", "cinder"]
	state.growth_training_xp = {"ember": 0, "cinder": 0}
	state._sync_legacy_mirrors()
	state.set_companion_summoned(true)
	world.apply_party_runtime()
	var actor := world.companion as PartyCompanion
	actor.set_physics_process(false)
	actor.set_summoned(true, false)
	for follower in world.party_followers:
		follower.set_physics_process(false)
	await frames(4)
	var hud := world.hud as M36HUD
	check(M33Save.valid(world.snapshot()), "two-companion fixture is a valid existing schema-330 campaign")
	check(Orders.resolve_actor(hud, "ember") == actor, "orders resolve the actual lead by saved creature identity")
	var follower: PartyCompanion = Orders.resolve_actor(hud, "cinder")
	check(follower != null and follower != actor, "orders resolve the actual second active-party actor")
	if follower == null:
		await finish(world)
		return
	check(bool(Style.inspect(actor._visual_root).ok) and bool(Style.inspect(follower._visual_root).ok), "tactics retain original Rex/raptor models")
	actor.attack_cooldown = 7.0
	state.skill_cooldowns.ember = 4.0
	var before: Dictionary = progress(state)
	var quote: Dictionary = Orders.quote(hud, "ember")
	check(bool(quote.ok), "live actor produces a reviewed order token")
	var applied: Dictionary = Orders.apply(hud, "ember", "guard", quote.token)
	check(bool(applied.ok) and actor.tactical_order == "guard" and follower.tactical_order == "assist", "one companion's Guard order does not change the other")
	check(progress(state) == before and actor.attack_cooldown == 7.0, "order leaves party, saved records, XP, wallet and cooldowns unchanged")
	check(not bool(Orders.apply(hud, "ember", "follow", quote.token).ok), "stale order token is rejected")
	check(not bool(Orders.apply(hud, "not-owned", "guard", {}).ok), "unowned companion cannot receive an order")
	quote = Orders.quote(hud, "cinder")
	check(bool(Orders.apply(hud, "cinder", "follow", quote.token).ok) and actor.tactical_order == "guard", "follower gets an independent Follow order")
	state.active_party.erase("cinder")
	check(not bool(Orders.quote(hud, "cinder").ok), "reserve actors cannot be commanded through stale UI")
	state.active_party.append("cinder")
	actor.ridden = true
	check(not bool(Orders.quote(hud, "ember").ok), "mounted actor cannot change orders")
	actor.ridden = false
	actor.downed = true
	check(not bool(Orders.quote(hud, "ember").ok), "downed actor cannot change orders")
	actor.downed = false
	world.training_session_active = true
	check(not bool(Orders.quote(hud, "ember").ok), "isolated practice cannot mutate real tactical orders")
	world.training_session_active = false
	quote = Orders.quote(hud, "ember")
	world.zone_serial += 1
	check(not bool(Orders.apply(hud, "ember", "follow", quote.token).ok), "travel invalidates an old order review")
	world.zone_serial -= 1
	check(progress(state) == before, "all rejected operations preserve campaign progression")

	for dimensions in [Vector2i(1280, 720), Vector2i(960, 600)]:
		get_window().content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
		get_window().content_scale_size = Vector2i.ZERO
		get_window().size = dimensions
		get_tree().paused = true
		hud.pause_panel.show()
		actor.set_tactical_order("assist")
		hud.open_training_planner("ember")
		await frames(6)
		var guard := hud.modal.find_child("TacticalOrder_guard", true, false) as Button
		check(guard != null and not guard.disabled, "planner exposes an actionable Guard order")
		if guard != null:
			guard.grab_focus()
			await frames(5)
			check(within_clipping(guard), "keyboard-focused Guard scrolls within the panel")
			await key(KEY_ENTER)
			check(actor.tactical_order == "guard" and get_tree().paused, "Enter changes only the order and does not resume gameplay")
			var follow_button := hud.modal.find_child("TacticalOrder_follow", true, false) as Button
			if follow_button != null:
				follow_button.grab_focus()
				await frames(5)
				check(within_clipping(follow_button), "Follow button remains reachable at the measured viewport")
			await capture_orders(hud, dimensions)
		await key(KEY_ESCAPE)
		check(not hud.modal.visible and hud.pause_panel.visible and get_tree().paused, "Escape leaves tactics in the existing pause menu")
	check(progress(state) == before, "keyboard order controls never spend, award or rebuild the party")

	get_tree().paused = false
	hud.pause_panel.hide()
	hud.modal.hide()
	hud.gear_panel.hide()
	hud.atlas_panel.hide()
	world.companion_menu_open = false
	world._spawn_stage(1, world.zone_serial)
	check(not world.enemies.is_empty(), "real encounter factory supplies the combat target")
	if world.enemies.is_empty():
		await finish(world)
		return
	for enemy_actor in world.enemies:
		enemy_actor.set_physics_process(false)
	var enemy := world.enemies[0] as FrontierEnemy
	enemy.max_health = 100000.0
	enemy.health = 100000.0
	enemy.engaged = true
	world.player.combat_target = enemy
	world.player.global_position = enemy.global_position + Vector3(0, 0, 4.0)
	actor.global_position = enemy.global_position + Vector3(0, 0, 2.2)
	actor.velocity = Vector3.ZERO
	state.companion_mode = "assist"
	actor.set_tactical_order("assist")
	actor.attack_cooldown = 0.0
	var hp: float = enemy.health
	await tick_actor(actor)
	check(enemy.health < hp, "default Assist still lands real automatic companion damage")
	actor.set_tactical_order("follow")
	hp = enemy.health
	await tick_actor(actor)
	check(enemy.health == hp and actor.pending_hit == null, "Follow prevents real attacks against a selected enemy")
	actor.set_tactical_order("guard")
	world.player.global_position = enemy.global_position + Vector3(0, 0, 12.0)
	actor.global_position = enemy.global_position + Vector3(0, 0, 2.2)
	actor.attack_cooldown = 0.0
	hp = enemy.health
	await tick_actor(actor)
	check(enemy.health == hp and actor.pending_hit == null, "Guard does not chase or hit a target beyond the player's guard radius")
	world.player.global_position = enemy.global_position + Vector3(0, 0, 4.0)
	actor.global_position = enemy.global_position + Vector3(0, 0, 2.2)
	actor.attack_cooldown = 0.0
	enemy.engaged = false
	hp = enemy.health
	await tick_actor(actor)
	check(enemy.health == hp, "Guard will not start combat against an unengaged target")
	enemy.engaged = true
	actor.attack_cooldown = 0.0
	actor.global_position = enemy.global_position + Vector3(0, 0, 2.2)
	await tick_actor(actor)
	check(enemy.health < hp, "Guard lands real damage when the selected enemy is engaged and nearby")
	actor.set_tactical_order("assist")
	actor.pending_hit = enemy
	actor.hit_clock = 0.01
	actor.attack_cooldown = 8.0
	actor.skill_id = "ember"
	actor.set_tactical_order("follow")
	check(actor.pending_hit == null and actor.skill_id.is_empty() and actor.attack_cooldown == 8.0, "changing order cancels a pending hit/cast without refunding cooldown")
	actor.set_tactical_order("assist")
	state.companion_mode = "passive"
	hp = enemy.health
	actor.attack_cooldown = 0.0
	await tick_actor(actor)
	check(enemy.health == hp and actor.pending_hit == null, "global Passive overrides local Assist")
	state.companion_mode = "assist"
	var controller := HybridAbilityController.new("twin-rex")
	var revision: int = actor.tactical_revision
	check(controller.delayed_order_valid(actor, enemy, revision), "current live order allows an otherwise-valid delayed hit")
	actor.set_tactical_order("follow")
	check(not controller.delayed_order_valid(actor, enemy, revision), "changed order cancels delayed hybrid strikes")
	check(controller.can_activate(actor, enemy, state).contains("tactical order"), "Follow blocks starting a hybrid ability before spending cooldown")
	actor.set_tactical_order("assist")
	check(not controller.delayed_order_valid(actor, enemy, revision), "changing back to Assist cannot resurrect an old delayed strike")
	revision = actor.tactical_revision
	state.companion_mode = "passive"
	check(not controller.delayed_order_valid(actor, enemy, revision), "global Passive also blocks delayed hybrid strikes")
	state.companion_mode = "assist"
	actor.set_tactical_order("guard")
	actor.configure_record(state.creature("ember"), 0, state)
	actor.set_physics_process(false)
	check(actor.tactical_order == "assist" and actor.tactical_revision != revision, "rebuilding/reloading an actor resets transient orders and invalidates queued hits")
	check(not state.snapshot().has("tactical_order") and not state.snapshot().has("tactical_revision"), "orders add no persistent campaign fields")
	var payload: Dictionary = world.snapshot()
	check(M33Save.valid(payload) and int(payload.version) == 330, "campaign remains valid in the unchanged save schema")
	_verify_profile_roundtrip(payload)
	await finish(world)

func _verify_profile_roundtrip(payload: Dictionary) -> void:
	# Use the real profile store, including its JSON/checksum validation, rather
	# than merely constructing an envelope in the tactical coroutine's scope.
	var store := M36Save.new()
	var path: String = "user://sc06-tactics-acceptance/world.json"
	var written: bool = store.write_profile("sc06-tactics", payload, path)
	check(written, "tactical campaign is written through the existing profile store: " + store.last_error)
	if not written:
		return
	var envelope: Dictionary = store.read_envelope(path, "sc06-tactics")
	check(not envelope.is_empty(), "written JSON profile passes the existing checksum and identity validator")
	check(store.read_envelope(path, "different-profile").is_empty(), "another profile cannot load the tactical test save")
	var reopened: Dictionary = store.load_profile("sc06-tactics", path, "user://sc06-tactics-acceptance/no-legacy.json")
	check(not reopened.is_empty() and M33Save.valid(reopened) and int(reopened.get("version", 0)) == 330, "tactical profile reopens in the unchanged campaign schema")
	if reopened.is_empty():
		return
	for field in ["creatures", "active_party", "creature_wallet", "growth_training_xp", "skill_cooldowns"]:
		# JSON represents integers as floating-point numbers. Reuse the existing
		# canonical structural comparison; never omit fields or round quantities.
		check(MissionLodgeState.same(reopened.state.get(field), payload.state.get(field)), "profile roundtrip retains " + field)
	check(not reopened.state.has("tactical_order") and not reopened.state.has("tactical_revision"), "transient tactical fields are not written to the profile")

func finish(world: Node) -> void:
	get_tree().paused = false
	M24Music.stop_for_exit()
	world.queue_free()
	await frames(6)
	print("SC06_TACTICS PASS: %d checks" % checks if failures.is_empty() else "FAIL: SC06_TACTICS / %d failures" % failures.size())
	get_tree().quit(0 if failures.is_empty() else 1)
