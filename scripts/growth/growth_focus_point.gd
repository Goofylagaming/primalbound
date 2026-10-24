class_name GrowthFocusPoint
extends ExpeditionPoint

func interact(explorer:Node)->void:
	if adventure is GrowthWorld:(adventure as GrowthWorld).open_growth_focus()
	super.interact(explorer)
