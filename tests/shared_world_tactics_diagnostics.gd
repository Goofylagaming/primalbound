extends "res://tests/shared_world_tactics.gd"
## Failure-only layout diagnostics plus independently verified fixture teardown.
## All inherited gameplay, save, cooldown and input assertions remain unchanged.
func within_clipping(control: Control) -> bool:
	var ok: bool = super.within_clipping(control)
	if not ok and is_instance_valid(control):
		var chain: Array = []
		var ancestor: Node = control
		while ancestor != null:
			if ancestor is Control:
				chain.append({"name": str(ancestor.name), "rect": str(ancestor.get_global_rect()), "minimum": str(ancestor.get_combined_minimum_size()), "custom_minimum": str(ancestor.custom_minimum_size), "clips": ancestor.clip_contents})
			ancestor = ancestor.get_parent()
		print("SC06_CLIPPING " + JSON.stringify({"control": str(control.name), "focused": control.has_focus(), "queued_for_deletion": control.is_queued_for_deletion(), "chain": chain, "viewport": str(get_viewport().get_visible_rect())}))
	return ok

func finish(world: Node) -> void:
	# Do not quit from inside the awaited test coroutine. Let run() unwind,
	# release its RefCounted locals, and dispose of the entire test fixture first.
	get_tree().paused = false
	M24Music.stop_for_exit()
	var references: Dictionary = {"test_runner": weakref(self)}
	if is_instance_valid(world):
		references["world"] = weakref(world)
		for property in ["fstate", "hud", "player", "companion"]:
			var value: Variant = world.get(property)
			if is_instance_valid(value):
				references[property] = weakref(value)
		for index in range(world.party_followers.size()):
			var follower: Variant = world.party_followers[index]
			if is_instance_valid(follower):
				references["follower_%d" % index] = weakref(follower)
	var finalizer: Node = load("res://tests/shared_world_tactics_exit.gd").new()
	get_tree().root.add_child(finalizer)
	finalizer.begin(checks, failures, references)
	if is_instance_valid(world):
		world.queue_free()
	queue_free()
