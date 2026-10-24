class_name GrowthFocusArt
extends Node3D

func _ready() -> void:
	var art := WorldArt.new()
	add_child(art)
	art.box(self,Vector3(0,0.18,0),Vector3(5.2,0.36,5.2),Color("71684b"))
	art.box(self,Vector3(0,0.62,0),Vector3(2.0,0.65,2.0),Color("4a6650"))
	var crystal := MeshInstance3D.new()
	var mesh := PrismMesh.new()
	mesh.size = Vector3(1.0,2.2,1.0)
	crystal.mesh = mesh
	crystal.position = Vector3(0,1.95,0)
	crystal.material_override = PrimalPalette.material(Color("9acb91"))
	crystal.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(crystal)
	var sign := Label3D.new()
	sign.text = "GROWTH / PRIME"
	sign.position = Vector3(0,3.55,1.7)
	sign.font_size = 24
	sign.pixel_size = 0.015
	sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sign.modulate = PrimalPalette.AMBER_PALE
	add_child(sign)
