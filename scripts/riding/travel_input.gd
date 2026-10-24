class_name TravelInput
extends Node
## Unhandled physical keys drive movement; releases always arrive, even over UI.
## Kept separate from click-to-move and never serialized into a save.
const ACTIONS := ["move_forward", "move_back", "move_left", "move_right"]
const KEYS := [KEY_W, KEY_A, KEY_S, KEY_D] # Compatibility for inherited movement regression tests.
var actor: RidingPlayer
var held: Dictionary = {}
var focused := true

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

func available() -> bool:
	if not focused or not is_instance_valid(actor) or not is_instance_valid(actor.adventure):
		return false
	var world: Node = actor.adventure
	if not world.ready_for_play or world.transitioning or world.pending_spawn or get_tree().paused:
		return false
	if not is_instance_valid(world.hud):
		return false
	var hud: Node = world.hud
	if hud.modal.visible or hud.atlas_panel.visible or hud.gear_panel.visible or hud.pause_panel.visible:
		return false
	if hud.reset_confirm.visible or hud.import_confirm.visible:
		return false
	var control := get_viewport().gui_get_focus_owner()
	return not (control is LineEdit or control is TextEdit)

func clear() -> void:
	held.clear()
	if is_instance_valid(actor):
		actor.stop_keyboard_motion()

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		focused = false
		clear()
	elif what == NOTIFICATION_APPLICATION_FOCUS_IN:
		focused = true
		clear()

func _process(_delta: float) -> void:
	# This runs even when paused, so closing a menu cannot resume a stale key.
	if not available():
		clear()

func _input(event: InputEvent) -> void:
	if event is InputEventKey and not event.pressed:
		for action in ACTIONS:
			if M31Controls.matches_event(event, action):
				held.erase(action)

func _unhandled_key_input(event: InputEvent) -> void:
	if not event is InputEventKey or not event.pressed or event.echo:
		return
	if event.ctrl_pressed or event.alt_pressed or event.meta_pressed:
		return
	var matched := ""
	for action in ACTIONS:
		if M31Controls.matches_event(event, action):
			matched = action
			break
	if matched.is_empty():
		return
	if not available():
		clear()
		return
	held[matched] = true
	get_viewport().set_input_as_handled()

func direction() -> Vector3:
	if not available():
		clear()
		return Vector3.ZERO
	var axes := Vector2(float(held.has("move_right")) - float(held.has("move_left")),
		float(held.has("move_back")) - float(held.has("move_forward"))).limit_length(1.0)
	if axes.is_zero_approx():
		return Vector3.ZERO
	var camera := get_viewport().get_camera_3d()
	if not is_instance_valid(camera):
		return Vector3.ZERO
	var right := camera.global_basis.x
	var backward := camera.global_basis.z
	right.y = 0.0
	backward.y = 0.0
	# Flatten camera pitch before normalization: no uphill drift or pitch speed boost.
	return (right.normalized() * axes.x + backward.normalized() * axes.y).limit_length(1.0)
