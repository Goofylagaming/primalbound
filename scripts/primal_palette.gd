class_name PrimalPalette
extends RefCounted

const CHARCOAL := Color("#18221d")
const CHARCOAL_LIGHT := Color("#25312b")
const FOREST_GREEN := Color("#1e4a35")
const DEEP_GREEN := Color("#153526")
const MOSS := Color("#7f9b61")
const MOSS_DARK := Color("#526942")
const AMBER := Color("#d89a3b")
const AMBER_PALE := Color("#f1c36c")
const BARK := Color("#594634")
const STONE := Color("#66706b")
const CLOTH := Color("#b7aa83")
const SKY := Color("#91a89a")

static func material(color: Color, roughness: float = 0.88, emission: Color = Color(0, 0, 0, 0)) -> StandardMaterial3D:
	var result := StandardMaterial3D.new()
	result.albedo_color = color.srgb_to_linear().lerp(color, 0.45)
	result.roughness = roughness
	if emission.a > 0.0:
		result.emission_enabled = true
		result.emission = emission
	return result
