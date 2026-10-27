class_name M35World
extends M34World
## M35 adds separate accessibility preferences, lightweight readiness notices and scene quality scaling.

var readiness_clock := 0.0
var readiness_state_id := 0
var readiness_baseline: Dictionary = {}
var readiness_warmup := 4.0

func _enter_tree() -> void:
	M35AssetStreamer.enabled = true

func _ready() -> void:
	super._ready()
	name = "PrimalboundWorldM35"
	M35Preferences.apply_scene(self)
	if not get_tree().node_added.is_connected(_on_node_added):
		get_tree().node_added.connect(_on_node_added)

func _make_mission_hud() -> MissionLodgeHUD:
	return M35HUD.new()

func _exit_tree() -> void:
	M35AssetStreamer.enabled = false

func _acquire_magic_projectile() -> MagicProjectile:
	return M35Pools.acquire_magic_projectile()

func _acquire_ranged_projectile() -> RangedProjectile:
	return M35Pools.acquire_ranged_projectile()

func _acquire_damage_label() -> Label3D:
	return M35Pools.acquire_damage_label()

func _release_damage_label(label: Label3D) -> void:
	M35Pools.release_damage_label(label)

func _process(delta: float) -> void:
	super._process(delta)
	if not ready_for_play:
		return
	readiness_clock -= delta
	if readiness_clock > 0.0:
		return
	readiness_clock = 1.0
	if readiness_warmup > 0.0:
		readiness_warmup = maxf(0.0, readiness_warmup - 1.0)
		readiness_baseline = (fstate as M32State).readiness_index() if fstate is M32State else {}
		readiness_state_id = fstate.get_instance_id() if is_instance_valid(fstate) else 0
		return
	_update_readiness_notice()

func _on_node_added(node: Node) -> void:
	if not is_instance_valid(node) or node == self:
		return
	# A short-lived encounter node can be freed before deferred quality work runs.
	# Pass a WeakRef to avoid Godot attempting to decode a deleted typed Object.
	call_deferred("_apply_new_node_quality", weakref(node))

func _apply_new_node_quality(reference: WeakRef) -> void:
	var node := reference.get_ref() as Node
	if not is_instance_valid(node) or not is_ancestor_of(node):
		return
	M35Preferences.apply_node(node)

func _update_readiness_notice() -> void:
	if not fstate is M32State:
		return
	var state := fstate as M32State
	var state_id := state.get_instance_id()
	var index := state.readiness_index()
	if state_id != readiness_state_id:
		readiness_state_id = state_id
		readiness_baseline = index.duplicate(true)
		return
	var increased: Array[String] = []
	var labels := {"events": "field events", "missions": "Lodge returns", "eggs": "eggs", "crafts": "work orders", "contracts": "Field Contracts", "journey": "Journey rewards"}
	for key in labels:
		var gained := int(index.get(key, 0)) - int(readiness_baseline.get(key, 0))
		if gained > 0:
			increased.append("%d %s" % [gained, str(labels[key])])
	readiness_baseline = index.duplicate(true)
	if increased.is_empty():
		return
	var hud := get_tree().get_first_node_in_group("hud")
	if is_instance_valid(hud) and hud.has_method("set_status"):
		hud.call("set_status", "READY TO REVIEW / " + " · ".join(PackedStringArray(increased)) + ". Open the Journal when convenient.")
