class_name CompanionArmouryArt
extends Node3D

func _ready() -> void:
	var art := WorldArt.new()
	add_child(art)
	# A compact forge stall, visually distinct from the Expedition Lodge.
	for x in [-3.2,3.2]:
		art.post(self,Vector3(x,1.25,1.8),0.15,2.5,Color("76583a"))
	art.box(self,Vector3(0,2.55,2.1),Vector3(7.2,0.28,4.8),Color("594736"))
	art.box(self,Vector3(0,0.75,0.5),Vector3(2.4,1.25,1.35),Color("4b5050"))
	art.post(self,Vector3(0,1.48,0.45),0.42,0.28,Color("9aa1a0"),0.34)
	art.box(self,Vector3(2.0,0.72,0.5),Vector3(0.85,1.1,0.85),Color("70543a"))
	var sign := Label3D.new()
	sign.text = "COMPANION ARMOURY"
	sign.position = Vector3(0,3.25,1.7)
	sign.font_size = 24
	sign.pixel_size = 0.015
	sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sign.modulate = PrimalPalette.AMBER_PALE
	add_child(sign)
