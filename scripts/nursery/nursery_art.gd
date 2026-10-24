class_name NurseryArt
extends Node3D

func _ready()->void:
	var art:=WorldArt.new();add_child(art)
	# A small open-front breeding shelter with a protected nest area.
	for x in [-2.8,2.8]:
		art.post(self,Vector3(x,1.4,1.8),0.14,2.8,Color("76583a"))
		art.post(self,Vector3(x,1.4,5.6),0.14,2.8,Color("76583a"))
	art.box(self,Vector3(0,2.9,3.7),Vector3(6.6,0.28,4.8),Color("795a3d"))
	art.box(self,Vector3(0,0.22,4.3),Vector3(3.8,0.22,2.2),Color("a8895e"))
	for i in range(3):
		var stone:=art.box(self,Vector3(float(i-1),0.52,4.1+absf(float(i-1))*0.12),Vector3(0.72,0.48,0.62),Color("d9c58f"))
		stone.rotation.y=float(i)*0.22
	var sign:=Label3D.new();sign.text="NURSERY";sign.position=Vector3(0,3.55,1.9)
	sign.font_size=32;sign.pixel_size=0.015;sign.billboard=BaseMaterial3D.BILLBOARD_ENABLED
	sign.modulate=PrimalPalette.AMBER_PALE;add_child(sign)
