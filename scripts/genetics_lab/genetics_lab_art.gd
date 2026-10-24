class_name GeneticsLabArt
extends Node3D

var art:WorldArt
var display_bits:Node3D

func _ready()->void:
	art=WorldArt.new();add_child(art)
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
	display_bits=Node3D.new();display_bits.name="GeneticsSpecimenStorage";add_child(display_bits)
	set_specimens(1,[])

func set_specimens(level:int,species:Array)->void:
	if not is_instance_valid(display_bits) or not is_instance_valid(art):return
	for child in display_bits.get_children():child.queue_free()
	var capacity:=2+2*clampi(level,0,3)
	var positions:Array[Vector3]=[
		Vector3(-2.4,0.62,2.0),Vector3(-0.8,0.62,2.0),Vector3(0.8,0.62,2.0),Vector3(2.4,0.62,2.0),
		Vector3(-2.4,0.62,-2.0),Vector3(-0.8,0.62,-2.0),Vector3(0.8,0.62,-2.0),Vector3(2.4,0.62,-2.0)
	]
	var colors:Array[Color]=[Color("91cbd1"),Color("a58cc9"),Color("d17458"),Color("8caf69"),Color("d0a34f"),Color("65a6aa"),Color("bd7f9f"),Color("b8b69a")]
	for index in capacity:
		var rack:=Node3D.new();rack.name="SpecimenSlot_%d"%(index+1);rack.position=positions[index];display_bits.add_child(rack)
		art.post(rack,Vector3.ZERO,0.38,0.16,Color("45545a"))
		var crystal:=MeshInstance3D.new()
		var mesh:=PrismMesh.new();mesh.size=Vector3(0.42,0.78,0.38)
		crystal.mesh=mesh;crystal.position=Vector3(0,0.48,0)
		crystal.material_override=PrimalPalette.material(colors[index%colors.size()])
		crystal.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		rack.add_child(crystal)
		var label:=Label3D.new()
		label.text=str(species[index]) if index<species.size() else "STORAGE"
		label.position=Vector3(0,0.98,0.05);label.font_size=11;label.pixel_size=0.008
		label.billboard=BaseMaterial3D.BILLBOARD_ENABLED;label.modulate=PrimalPalette.AMBER_PALE
		rack.add_child(label)

