extends "res://scripts/shared_core/world_hud.gd"
## Session goal tracking and SC06 orders extend the existing companion planner.
const MilestoneGoal = preload("res://scripts/shared_core/milestone_goal.gd")
const CompanionOrders = preload("res://scripts/shared_core/companion_order_panel.gd")
var milestone_goal = MilestoneGoal.new()
var milestone_panel: PanelContainer
var milestone_title: Label
var milestone_progress: ProgressBar
var milestone_detail: Label
var milestone_timer: Timer

func setup(world: Node) -> void:
	super.setup(world)
	_button(pause_menu, "COMPANION TACTICS", open_training_planner)
	milestone_panel = PanelContainer.new()
	milestone_panel.name = "CompanionMilestoneTracker"
	milestone_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root_control.add_child(milestone_panel)
	milestone_panel.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	milestone_panel.offset_left = -318
	milestone_panel.offset_right = -16
	# Keep the existing Journal control clear at both reviewed viewport sizes.
	milestone_panel.offset_top = 64
	milestone_panel.offset_bottom = 198
	var margin := MarginContainer.new()
	for side in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + side, 10)
	milestone_panel.add_child(margin)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 6)
	margin.add_child(column)
	milestone_title = _shared_text(column, "COMPANION GOAL", 14)
	milestone_progress = ProgressBar.new()
	milestone_progress.show_percentage = false
	milestone_progress.custom_minimum_size.y = 10
	column.add_child(milestone_progress)
	milestone_detail = _shared_text(column, "", 12)
	for child in milestone_panel.find_children("*", "Control", true, false):
		(child as Control).mouse_filter = Control.MOUSE_FILTER_IGNORE
	milestone_panel.hide()
	milestone_timer = Timer.new()
	milestone_timer.name = "CompanionGoalRefresh"
	milestone_timer.wait_time = 0.25
	milestone_timer.process_mode = Node.PROCESS_MODE_ALWAYS
	milestone_timer.timeout.connect(refresh_milestone_goal)
	add_child(milestone_timer)
	milestone_timer.start()

func _milestone_scope() -> String:
	if not is_instance_valid(adventure) or not adventure.fstate is GrowthState:
		return ""
	var profile: String = str(adventure.m36_profile_id()) if adventure.has_method("m36_profile_id") else "world"
	return "%s/%s/%s" % [profile, adventure.get_instance_id(), adventure.fstate.get_instance_id()]

func open_training_planner(selected_id: String = "") -> void:
	super.open_training_planner(selected_id)
	if not is_instance_valid(shared_body) or shared_screen != "planner":
		return
	var picker := shared_body.find_child("GrowthPlanCompanion", true, false) as OptionButton
	if picker == null or picker.selected < 0:
		return
	var id: String = str(picker.get_item_metadata(picker.selected))
	var state := adventure.fstate as GrowthState
	if int(state.creature(id).get("growth", 100)) < 100:
		_shared_button_before_close("TRACK THIS MILESTONE WHILE PLAYING", pin_companion_milestone.bind(id), "PinCompanionMilestone")
	if not milestone_goal.creature_id.is_empty():
		_shared_button_before_close("CLEAR TRACKED MILESTONE", clear_companion_milestone, "ClearCompanionMilestone")
	CompanionOrders.append_controls(self, id)

func pin_companion_milestone(id: String) -> Dictionary:
	if not is_instance_valid(adventure) or not adventure.fstate is GrowthState:
		return {"ok": false, "reason": "No World companion profile is active."}
	var state := adventure.fstate as GrowthState
	if not state.owned_creature_ids().has(id) or bool(adventure.get("training_session_active")):
		return {"ok": false, "reason": "Choose an owned companion outside practice."}
	var result: Dictionary = milestone_goal.pin(state.creature(id), state.growth_xp(id), _milestone_scope())
	if bool(result.ok):
		open_training_planner(id)
		set_status(str(result.reason))
	refresh_milestone_goal()
	return result

func clear_companion_milestone() -> void:
	var selected: String = milestone_goal.creature_id
	milestone_goal.clear()
	refresh_milestone_goal()
	if shared_screen == "planner" and is_instance_valid(modal) and modal.visible:
		open_training_planner(selected)

func milestone_goal_view() -> Dictionary:
	if not is_instance_valid(adventure) or not adventure.fstate is GrowthState:
		milestone_goal.clear()
		return {"visible": false}
	var state := adventure.fstate as GrowthState
	var id: String = milestone_goal.creature_id
	return milestone_goal.view(state.creature(id), state.growth_xp(id), _milestone_scope(), state.active_party.has(id), bool(adventure.get("training_session_active")))

func refresh_milestone_goal() -> void:
	if not is_instance_valid(milestone_panel):
		return
	var view: Dictionary = milestone_goal_view()
	var overlay_open: bool = get_tree().paused or (is_instance_valid(modal) and modal.visible) or (is_instance_valid(pause_panel) and pause_panel.visible) or (is_instance_valid(gear_panel) and gear_panel.visible)
	milestone_panel.visible = bool(view.get("visible", false)) and not overlay_open
	if not bool(view.get("visible", false)):
		return
	milestone_title.text = "%s / %s" % [view.name, "MILESTONE REACHED" if bool(view.complete) else "NEXT MILESTONE"]
	milestone_progress.value = float(view.progress_percent)
	milestone_detail.text = "%s / %d%%\n%s" % [view.target_name, view.target_growth,
		"Reached through World progression. No extra reward is granted." if bool(view.complete) else "%d XP remaining / %s\nSession-only tracker; manage in the planner." % [view.remaining_xp, "active party" if bool(view.active_party) else "reserve: combat does not train it"]]
