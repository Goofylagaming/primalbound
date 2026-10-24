class_name SpecialistFacilityMarker
extends Node3D

var facility_name := "SANCTUARY FACILITY"
var level := 1
var plaque:Label3D
var tier_lights:Node3D

func _ready() -> void:
	var art := WorldArt.new()
	add_child(art)
	art.box(self,Vector3(0,0.55,0),Vector3(1.15,1.1,0.3),Color("4d493e"))
	art.box(self,Vector3(0,1.12,0),Vector3(1.35,0.16,0.42),Color("a57d42"))
	plaque = Label3D.new()
	plaque.position = Vector3(0,1.55,0.05)
	plaque.font_size = 17
	plaque.pixel_size = 0.012
	plaque.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	plaque.modulate = PrimalPalette.AMBER_PALE
	add_child(plaque)
	tier_lights = Node3D.new()
	tier_lights.position = Vector3(0,0.25,0.32)
	add_child(tier_lights)
	set_level(level)

func set_level(value:int) -> void:
	level = clampi(value,0,3)
	if not is_instance_valid(plaque) or not is_instance_valid(tier_lights):
		return
	plaque.text = "%s\n%s" % [facility_name, "UNBUILT" if level == 0 else "LEVEL %s" % ["I","II","III"][level-1]]
	for child in tier_lights.get_children():
		child.queue_free()
	for index in level:
		var lamp := MeshInstance3D.new()
		var mesh := SphereMesh.new()
		mesh.radius = 0.12
		mesh.height = 0.24
		lamp.mesh = mesh
		lamp.position = Vector3(-0.3 + index * 0.3,0.15,0)
		lamp.material_override = PrimalPalette.material(Color("d6a844"))
		lamp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		tier_lights.add_child(lamp)
