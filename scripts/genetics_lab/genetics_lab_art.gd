class_name GeneticsLabArt
extends Node3D

func _ready()->void:
	var art:=WorldArt.new();add_child(art)
	art.box(self,Vector3(0,0.3,0),Vector3(7.4,0.6,6.4),Color("454d58"))
	art.box(self,Vector3(0,2.3,0),Vector3(6.8,0.28,5.6),Color("59616c"))
	for x in [-2.8,2.8]:
		for z in [-2.1,2.1]:art.post(self,Vector3(x,1.2,z),0.25,2.1,Color("69747c"))
	art.box(self,Vector3(0,0.8,0),Vector3(1.6,1.3,1.6),Color("33434b"))
	var crystal:=MeshInstance3D.new();var mesh:=PrismMesh.new();mesh.size=Vector3(0.8,1.6,0.8);crystal.mesh=mesh
	crystal.position=Vector3(0,2.1,0);crystal.material_override=PrimalPalette.material(Color("91cbd1"));crystal.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;add_child(crystal)
	for index in 4:
		var shard:=MeshInstance3D.new();var shard_mesh:=PrismMesh.new();shard_mesh.size=Vector3(0.35,0.8,0.35);shard.mesh=shard_mesh
		shard.position=Vector3(cos(float(index)*TAU/4.0)*1.8,1.8,sin(float(index)*TAU/4.0)*1.8)
		shard.rotation.z=float(index%2)*0.35;shard.material_override=PrimalPalette.material(Color("a58cc9"));add_child(shard)
	var sign:=Label3D.new();sign.text="GENETICS LAB";sign.position=Vector3(0,3.2,2.5);sign.font_size=27;sign.pixel_size=0.015;sign.billboard=BaseMaterial3D.BILLBOARD_ENABLED;sign.modulate=PrimalPalette.AMBER_PALE;add_child(sign)

