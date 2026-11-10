extends "res://tests/shared_world_tactics.gd"
## Failure-only layout diagnostics; inherited acceptance assertions remain unchanged.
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
