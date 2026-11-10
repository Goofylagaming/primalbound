extends RefCounted
## SC06 UI adapter. Orders affect only a reviewed active runtime actor, never its saved record.
const Policy = preload("res://scripts/shared_core/companion_tactics.gd")

static func resolve_actor(hud: Node, id: String) -> PartyCompanion:
	if not is_instance_valid(hud) or not is_instance_valid(hud.adventure) or not hud.adventure is CompanionPartyWorld:
		return null
	var world := hud.adventure as CompanionPartyWorld
	var state := world.fstate as CompanionPartyState
	if state == null or not state.active_party.has(id) or state.creature(id).is_empty():
		return null
	var actors: Array = [world.companion]
	actors.append_array(world.party_followers)
	for candidate in actors:
		if is_instance_valid(candidate) and candidate is PartyCompanion and not candidate.is_queued_for_deletion() and candidate.creature_id == id and str(candidate.creature_record.get("species_id", "")) == str(state.creature(id).get("species_id", "")):
			return candidate as PartyCompanion
	return null

static func quote(hud: Node, id: String) -> Dictionary:
	var actor: PartyCompanion = resolve_actor(hud, id)
	if actor == null:
		return {"ok": false, "reason": "Tactical orders apply to the active World party. Form or change the party at the Companion Armoury."}
	var world := hud.adventure as CompanionPartyWorld
	if not world.ready_for_play or world.transitioning or world.pending_spawn or bool(world.get("training_session_active")):
		return {"ok": false, "reason": "Orders are unavailable during loading, travel or isolated practice."}
	if actor.downed or actor.ridden:
		return {"ok": false, "reason": "Recover or dismount this companion before changing its order."}
	var profile: String = str(world.m36_profile_id()) if world.has_method("m36_profile_id") else "world"
	return {"ok": true, "reason": "", "order": actor.tactical_order, "token": {
		"id": id, "species": str(actor.creature_record.get("species_id", "")),
		"actor": actor.get_instance_id(), "revision": actor.tactical_revision,
		"world": world.get_instance_id(), "state": world.fstate.get_instance_id(),
		"zone": world.zone_serial, "profile": profile}}

static func apply(hud: Node, id: String, order: String, token: Dictionary) -> Dictionary:
	if not Policy.valid(order):
		return {"ok": false, "reason": "Unknown companion order. Nothing changed."}
	var fresh: Dictionary = quote(hud, id)
	if not bool(fresh.ok):
		return fresh
	if fresh.token != token:
		return {"ok": false, "reason": "The party, profile or order changed. Reopen this companion's planner."}
	var actor: PartyCompanion = resolve_actor(hud, id)
	if actor == null or not actor.set_tactical_order(order):
		return {"ok": false, "reason": "The companion is no longer available."}
	if actor == hud.adventure.companion:
		hud.adventure.command_queued = false
	return {"ok": true, "reason": "%s / %s. Pending attacks cancelled; cooldowns retained. Global Passive/Recall still overrides this order." % [actor.display_name, Policy.label(order)]}

static func append_controls(hud: Node, id: String) -> void:
	if not is_instance_valid(hud.shared_body):
		return
	var body: VBoxContainer = hud.shared_body
	var section := VBoxContainer.new()
	section.name = "CompanionTacticalOrders"
	section.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	section.add_theme_constant_override("separation", 8)
	body.add_child(section)
	body.move_child(section, maxi(0, body.get_child_count() - 2))
	hud._shared_text(section, "TACTICAL ORDERS / THIS COMPANION", 14)
	var current: Dictionary = quote(hud, id)
	if not bool(current.ok):
		hud._shared_text(section, str(current.reason), 11)
		return
	hud._shared_text(section, "Current: %s. %s" % [Policy.label(str(current.order)), Policy.description(str(current.order))], 12)
	hud._shared_text(section, "Runtime only: resets to Assist when the companion is rebuilt or reloaded. No save, party, reward or cooldown changes. Existing deployed ground effects finish normally.", 11)
	if str(hud.adventure.fstate.companion_mode) != "assist":
		hud._shared_text(section, "GLOBAL PASSIVE / no companion will attack until you restore the existing global Assist stance.", 11)
	var buttons := HBoxContainer.new()
	buttons.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	buttons.add_theme_constant_override("separation", 8)
	section.add_child(buttons)
	for value in Policy.ORDERS:
		var order: String = str(value)
		var button := Button.new()
		button.name = "TacticalOrder_" + order
		button.text = Policy.label(order).to_upper()
		button.tooltip_text = Policy.description(order)
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		button.disabled = order == str(current.order)
		button.pressed.connect(_clicked.bind(hud, id, order, current.token.duplicate(true)))
		button.focus_entered.connect(_reveal_after_layout.bind(hud, button))
		buttons.add_child(button)

static func _bound_current_planner(hud: Node) -> void:
	if not is_instance_valid(hud) or hud.shared_screen != "planner" or not is_instance_valid(hud.modal) or not hud.modal.visible:
		return
	hud._layout_shared_panel()
	# Container expansion can leave a larger actual rect after its minimum
	# shrinks. Explicitly resize/recentre the settled planner, not just offsets.
	var viewport_size: Vector2 = hud.get_viewport().get_visible_rect().size
	var requested := Vector2(maxf(1.0, minf(720.0, viewport_size.x - 24.0)), maxf(1.0, minf(510.0, viewport_size.y - 24.0)))
	hud.modal.size = requested
	hud.modal.position = (viewport_size - hud.modal.size) * 0.5

static func _reveal_after_layout(hud: Node, button: Button) -> void:
	if not is_instance_valid(hud) or not hud.is_inside_tree():
		return
	var tree: SceneTree = hud.get_tree()
	await tree.process_frame
	await tree.process_frame
	if not is_instance_valid(hud) or not is_instance_valid(button) or button.is_queued_for_deletion() or not button.has_focus():
		return
	if not hud.modal.visible or not hud.modal.is_ancestor_of(button):
		return
	_bound_current_planner(hud)
	await tree.process_frame
	if not is_instance_valid(hud) or not is_instance_valid(button) or not button.has_focus() or not hud.modal.visible or not hud.modal.is_ancestor_of(button):
		return
	var ancestor: Node = button.get_parent()
	while ancestor != null and ancestor != hud.modal:
		if ancestor is ScrollContainer:
			(ancestor as ScrollContainer).ensure_control_visible(button)
		ancestor = ancestor.get_parent()

static func _clicked(hud: Node, id: String, order: String, token: Dictionary) -> void:
	if not is_instance_valid(hud):
		return
	var result: Dictionary = apply(hud, id, order, token)
	hud.open_training_planner(id)
	hud.set_status(str(result.reason))
	var body: VBoxContainer = hud.shared_body
	var tree: SceneTree = hud.get_tree()
	await tree.process_frame
	await tree.process_frame
	if is_instance_valid(hud) and is_instance_valid(body) and body == hud.shared_body and hud.modal.visible:
		_bound_current_planner(hud)
