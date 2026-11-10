extends "res://scripts/m36/m36_world.gd"
## Real World services; only the save result can be deliberately failed by the test.
var reject_growth_save: bool = false

func save_progress(manual: bool = true) -> bool:
	if reject_growth_save:
		return false
	return super.save_progress(manual)
