class_name TrainingGroundArt
extends Node3D

func _ready() -> void:
	var art := WorldArt.new()
	add_child(art)
	# Low, open corner posts mark the yard without fencing in combat movement.
	for x in [-8.5,8.5]:
		for z in [-7.5,7.5]:
			art.post(self,Vector3(x,1.15,z),0.18,2.3,Color("75583a"))
			art.box(self,Vector3(x,2.45,z),Vector3(0.7,0.45,0.7),PrimalPalette.AMBER)
	art.box(self,Vector3(0,0.04,0),Vector3(16.5,0.08,14.5),Color("71694f"))
	var sign := Label3D.new()
	sign.text = "TRAINING GROUNDS"
	sign.position = Vector3(0,3.1,7.4)
	sign.font_size = 27
	sign.pixel_size = 0.015
	sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sign.modulate = PrimalPalette.AMBER_PALE
	add_child(sign)
