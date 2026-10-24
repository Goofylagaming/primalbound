class_name SpecialistFacilityArt
extends Node3D

var facility_id := "archive"
var facility_name := "FOSSIL ARCHIVE"
var level := 0
var art:WorldArt
var level_bits:Node3D

func _ready() -> void:
	art = WorldArt.new()
	add_child(art)
	level_bits = Node3D.new()
	level_bits.name = "LevelDetails"
	add_child(level_bits)
	if facility_id == "herbalist":
		_build_herbalist()
	else:
		_build_archive()
	set_level(level)

func _build_herbalist() -> void:
	art.box(self, Vector3(0,0.15,0), Vector3(8.5,0.3,7.0), Color("74614a"))
	for x in [-3.5,3.5]:
		for z in [-2.7,2.7]: art.post(self, Vector3(x,1.5,z), 0.16, 3.0, Color("76583a"))
	art.box(self, Vector3(0,3.15,0), Vector3(8.2,0.28,6.7), Color("385647"))
	art.box(self, Vector3(0,1.0,2.15), Vector3(3.4,0.18,1.2), Color("a58252"))
	for i in 3:
		var pot := art.box(self, Vector3(-2.2 + i * 2.2,0.75,1.55), Vector3(0.75,0.7,0.7), [Color("9e7549"),Color("c09b58"),Color("718d57")][i])
		pot.rotation.y = float(i) * 0.35

func _build_archive() -> void:
	art.box(self, Vector3(0,0.15,0), Vector3(9.0,0.3,7.5), Color("625b50"))
	for x in [-3.6,3.6]:
		for z in [-2.9,2.9]: art.post(self, Vector3(x,1.6,z), 0.18, 3.2, Color("5c4e40"))
	art.box(self, Vector3(0,3.35,0), Vector3(8.7,0.3,7.2), Color("4d514b"))
	for x in [-2.55,2.55]:
		art.box(self, Vector3(x,1.15,1.9), Vector3(1.1,1.7,0.55), Color("765d45"))
		art.box(self, Vector3(x,2.0,1.9), Vector3(1.15,0.12,0.65), Color("ab8a5e"))
	var fossil := MeshInstance3D.new()
	var mesh := TorusMesh.new()
	mesh.inner_radius = 0.42
	mesh.outer_radius = 0.62
	fossil.mesh = mesh
	fossil.position = Vector3(0,1.35,1.65)
	fossil.rotation.x = 1.2
	fossil.material_override = PrimalPalette.material(Color("dbc79a"))
	fossil.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(fossil)

func set_level(value:int) -> void:
	level = clampi(value,0,3)
	if not is_instance_valid(level_bits):
		return
	for child in level_bits.get_children():
		child.queue_free()
	var label := Label3D.new()
	label.text = "UNBUILT" if level == 0 else "LEVEL %s" % ["I","II","III"][level-1]
	label.position = Vector3(0,4.3,2.8)
	label.font_size = 25
	label.pixel_size = 0.014
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.modulate = PrimalPalette.AMBER_PALE
	level_bits.add_child(label)
	for index in level:
		var lamp := MeshInstance3D.new()
		var mesh := SphereMesh.new()
		mesh.radius = 0.24
		mesh.height = 0.48
		lamp.mesh = mesh
		lamp.position = Vector3(-0.65 + index * 0.65,0.5,3.75)
		lamp.material_override = PrimalPalette.material(Color("d6a844"))
		lamp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		level_bits.add_child(lamp)
	var name_label := Label3D.new()
	name_label.text = facility_name
	name_label.position = Vector3(0,4.9,2.8)
	name_label.font_size = 26
	name_label.pixel_size = 0.014
	name_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	name_label.modulate = PrimalPalette.AMBER
	level_bits.add_child(name_label)
