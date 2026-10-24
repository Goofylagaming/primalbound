class_name TrainingGroundArt
extends Node3D

var art:WorldArt
var facility_bits:Node3D

func _ready() -> void:
	art = WorldArt.new()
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
	facility_bits=Node3D.new();facility_bits.name="TrainingFacilityUpgrades";add_child(facility_bits)
	set_facility_level(1)

func set_facility_level(level:int)->void:
	if not is_instance_valid(facility_bits) or not is_instance_valid(art):return
	for child in facility_bits.get_children():child.queue_free()
	var rank:=clampi(level,0,3)
	var sign:=Label3D.new()
	sign.text="TRAINING YARD · LEVEL %s"%("UNBUILT" if rank==0 else ["I","II","III"][rank-1])
	sign.position=Vector3(0,2.8,7.25);sign.font_size=15;sign.pixel_size=0.01
	sign.billboard=BaseMaterial3D.BILLBOARD_ENABLED;sign.modulate=PrimalPalette.AMBER_PALE
	facility_bits.add_child(sign)
	if rank>=2:
		for x in [-6.5,6.5]:
			art.post(facility_bits,Vector3(x,1.0,5.2),0.18,2.0,Color("735437"))
			art.box(facility_bits,Vector3(x,1.85,5.2),Vector3(0.9,0.65,0.68),Color("9d8053"))
			art.box(facility_bits,Vector3(x,2.45,5.2),Vector3(1.4,0.12,0.12),Color("d0a34f"))
	if rank>=3:
		art.box(facility_bits,Vector3(0,0.28,-5.4),Vector3(4.0,0.42,2.8),Color("77715d"))
		art.box(facility_bits,Vector3(0,0.56,-5.4),Vector3(3.1,0.18,2.0),Color("c4a15c"))
		var crystal:=MeshInstance3D.new()
		var mesh:=PrismMesh.new();mesh.size=Vector3(0.9,1.35,0.75)
		crystal.mesh=mesh;crystal.position=Vector3(0,1.28,-5.4)
		crystal.material_override=PrimalPalette.material(Color("91cbd1"))
		crystal.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		facility_bits.add_child(crystal)
