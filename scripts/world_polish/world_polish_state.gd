class_name WorldPolishState
extends LivingBestiaryState
## M20.1 persistent companion presentation preference.

var companion_runtime:Dictionary={"summoned":false}

func set_companion_summoned(value:bool)->void:
	if bool(companion_runtime.get("summoned",false))==value:return
	companion_runtime.summoned=value
	changed.emit()

func companion_summoned()->bool:
	return bool(companion_runtime.get("summoned",false))

func snapshot()->Dictionary:
	var data:=super.snapshot()
	data.companion_runtime=companion_runtime.duplicate(true)
	return data

func restore(data:Dictionary)->void:
	var raw:Variant=data.get("companion_runtime",{"summoned":false})
	companion_runtime={"summoned":bool((raw as Dictionary).get("summoned",false)) if raw is Dictionary else false}
	super.restore(data)
