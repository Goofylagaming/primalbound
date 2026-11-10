extends "res://tests/shared_world_sc05.gd"
## Temporary fixture diagnostics. Every inherited assertion remains active.
func inspect_visual(visual: ActorVisual, expected: String, context: String) -> void:
	print("SC05_TRACE inspect / " + context)
	super.inspect_visual(visual, expected, context)

func catalogue_gallery() -> void:
	print("SC05_TRACE gallery begin")
	await super.catalogue_gallery()
	print("SC05_TRACE gallery freed")

func run() -> void:
	print("SC05_TRACE full acceptance begin")
	await super.run()
	print("SC05_TRACE acceptance returned")
