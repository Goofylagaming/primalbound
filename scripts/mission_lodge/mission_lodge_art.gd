class_name MissionLodgeArt
extends Node3D
var staging:Node3D
var stage_signature:=""
func _ready()->void:
 var art:=WorldArt.new();add_child(art)
 # Open-front shelter; no invisible wall across the Board approach.
 for x in [-3.8,3.8]:
  for z in [2.5,7.0]:art.post(self,Vector3(x,1.8,z),0.16,3.6,Color("715537"))
 art.box(self,Vector3(0,3.7,4.75),Vector3(8.5,0.3,5.5),Color("345044"))
 for x in [-3.8,3.8]:
  art.box(self,Vector3(x,0.8,4.75),Vector3(0.15,0.15,4.5),Color("a8814a"))
 var label:=Label3D.new();label.text="EXPEDITION LODGE";label.position=Vector3(0,4.4,3);label.font_size=32;label.pixel_size=0.015;label.billboard=BaseMaterial3D.BILLBOARD_ENABLED;add_child(label)
 staging=Node3D.new();add_child(staging)
func refresh_staging(state:MissionLodgeState)->void:
 var ready:Array=[]
 for job in state.mission_lodge.jobs:
  if state.effective_now()>=job.ready_at:ready.append_array(job.members)
 ready.sort()
 var signature:=str(ready)
 if signature==stage_signature:return
 stage_signature=signature
 for child in staging.get_children():child.hide()
 for i in range(ready.size()):
  var visual:=staging.get_node_or_null("Returned_"+ready[i]) as ActorVisual
  if visual==null:
   visual=ActorVisual.new();visual.name="Returned_"+ready[i];staging.add_child(visual)
   visual.configure(CompanionCatalog.profile(ready[i]).visual_role);_retain_materials(visual)
  visual.position=Vector3(-2.2+i*2.2,0,4.5);visual.show()

var departing:Dictionary={}
var departure_tweens:Dictionary={}
func depart(members:Array)->void:
 for i in range(members.size()):
  var id:String=members[i]
  var visual:=departing.get(id) as ActorVisual
  if visual==null:
   visual=ActorVisual.new();add_child(visual);visual.configure(CompanionCatalog.profile(id).visual_role);_retain_materials(visual);departing[id]=visual
  if departure_tweens.has(id):departure_tweens[id].kill()
  visual.position=Vector3(-1.5+i*3,0,3.5);visual.show();visual.locomotion(3.0)
  var tween:=create_tween();departure_tweens[id]=tween
  tween.tween_property(visual,"position",visual.position+Vector3(0,0,9),2.0);tween.tween_callback(visual.hide)

# Imported actors share base meshes. Retain replaced material resources for the
# lifetime of the Lodge so renderer updates cannot reference a released RID.
var retained_materials:Array[Material]=[]
func _retain_materials(visual:ActorVisual)->void:
 for mesh in visual.meshes:
  for i in range(mesh.mesh.get_surface_count()):
   var material:=mesh.get_active_material(i)
   if material!=null:retained_materials.append(material)
