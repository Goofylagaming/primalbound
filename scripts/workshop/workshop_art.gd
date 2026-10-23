class_name WorkshopArt
extends RefCounted
## M18 physical Workbench and live work-order board beside every town Outfitter.

const BOARD_POS:=Vector3(-64.2,0,35.2)

static func summary_text(s:WorkshopState)->String:
 var info:Dictionary=s.workshop_summary()
 return "WORKSHOP LV.%d\nACTIVE %d / WAITING %d\nREADY %d"%[int(info.level),int(info.active),int(info.waiting),int(info.completed)]

static func _paper(parent:Node3D,index:int,color:Color)->void:
 var mesh:=MeshInstance3D.new();mesh.name="OrderSlip_%d"%index
 var shape:=BoxMesh.new();shape.size=Vector3(0.52,0.42,0.035);mesh.mesh=shape
 var mat:=StandardMaterial3D.new();mat.albedo_color=color;mat.roughness=0.9;mesh.material_override=mat
 var row:=index%3;var col:=int(index/3)
 mesh.position=BOARD_POS+Vector3(-0.72+row*0.72,2.35-col*0.62,0.60)
 parent.add_child(mesh)

static func dress(world:Node)->Label3D:
 if world.in_dungeon:return null
 var art:WorldArt=world.scenery
 var root:=Node3D.new();root.name="WorkshopJobBoard";root.add_to_group("workshop_board");world.zone_root.add_child(root)
 var style:Dictionary=FrontierTradeCatalog.style_for_map((world.fstate as WorkshopState).active_map_id())
 art.box(root,BOARD_POS+Vector3(0,0.65,0),Vector3(2.8,0.18,1.25),Color("674b34"))
 art.post(root,BOARD_POS+Vector3(-1.15,0.32,0),0.10,0.65,Color("4c3829"))
 art.post(root,BOARD_POS+Vector3(1.15,0.32,0),0.10,0.65,Color("4c3829"))
 for x in [-0.8,-0.25,0.3,0.85]:art.box(root,BOARD_POS+Vector3(x,0.88,-0.25),Vector3(0.18,0.42,0.10),style.trim)
 art.post(root,BOARD_POS+Vector3(-1.35,1.85,0.7),0.10,2.5,Color("5a422f"))
 art.post(root,BOARD_POS+Vector3(1.35,1.85,0.7),0.10,2.5,Color("5a422f"))
 art.box(root,BOARD_POS+Vector3(0,2.15,0.7),Vector3(2.9,1.65,0.14),Color("3c493d"))
 var label:=Label3D.new();label.name="WorkshopStatus"
 label.position=BOARD_POS+Vector3(0,3.55,0.7);label.font_size=19;label.pixel_size=0.012;label.outline_size=4
 label.billboard=BaseMaterial3D.BILLBOARD_ENABLED;label.modulate=style.banner;root.add_child(label)
 refresh(label,world.fstate as WorkshopState)
 return label

static func refresh(label:Label3D,s:WorkshopState)->void:
 if not is_instance_valid(label):return
 label.text=summary_text(s)
 var root:=label.get_parent() as Node3D
 if not is_instance_valid(root):return
 for child in root.get_children():
  if child.name.begins_with("OrderSlip_"):child.queue_free()
 var jobs:Array=s.workshop_jobs()
 for i in range(mini(6,jobs.size())):_paper(root,i,Color("dbc99e"))
 var completed:Array=s.workshop_completed()
 for i in range(mini(3,completed.size())):_paper(root,6+i,Color("d6b56e"))
