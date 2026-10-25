class_name MissionLodgeArt
extends Node3D
var staging:Node3D
var stage_signature:=""
var facility_art:WorldArt
var facility_bits:Node3D
var facility_beams:Array[MeshInstance3D]=[]
var trophy_displays:Array[Node3D]=[]
var trophy_crests:Array[MeshInstance3D]=[]
var trophy_labels:Array[Label3D]=[]
var trophy_route_ids:Array[String]=[]
func _ready()->void:
 facility_art=WorldArt.new();add_child(facility_art)
 # Open-front shelter; no invisible wall across the Board approach.
 for x in [-3.8,3.8]:
  for z in [2.5,7.0]:facility_art.post(self,Vector3(x,1.8,z),0.16,3.6,Color("715537"))
 facility_art.box(self,Vector3(0,3.7,4.75),Vector3(8.5,0.3,5.5),Color("345044"))
 for x in [-3.8,3.8]:
  facility_art.box(self,Vector3(x,0.8,4.75),Vector3(0.15,0.15,4.5),Color("a8814a"))
 var label:=Label3D.new();label.text="EXPEDITION LODGE";label.position=Vector3(0,4.4,3);label.font_size=32;label.pixel_size=0.015;label.billboard=BaseMaterial3D.BILLBOARD_ENABLED;add_child(label)
 staging=Node3D.new();add_child(staging)
 facility_bits=Node3D.new();facility_bits.name="LodgeFacilityUpgrades";add_child(facility_bits)
 for index in range(3):
  var beam:=facility_art.box(facility_bits,Vector3(-2.8+float(index)*2.8,3.94,1.72),Vector3(0.12,0.2,0.62),Color("d0a34f"))
  beam.rotation.z=PI/2;beam.visible=index==0;facility_beams.append(beam)
 for index in range(6):
  var trophy_x:float=-2.5+float(index)*1.0
  var display:=Node3D.new();display.name="RouteTrophySlot_%d"%index;display.visible=false;facility_bits.add_child(display)
  facility_art.post(display,Vector3(trophy_x,1.42,1.82),0.12,0.92,Color("795c3d"))
  var crest:=MeshInstance3D.new();var crest_mesh:=PrismMesh.new();crest_mesh.size=Vector3(0.62,0.72,0.18)
  crest.mesh=crest_mesh;crest.position=Vector3(trophy_x,1.95,1.84);display.add_child(crest)
  var trophy_label:=Label3D.new();trophy_label.position=Vector3(trophy_x,2.42,1.84);trophy_label.font_size=11;trophy_label.pixel_size=0.009
  trophy_label.billboard=BaseMaterial3D.BILLBOARD_ENABLED;trophy_label.modulate=PrimalPalette.AMBER_PALE;display.add_child(trophy_label)
  trophy_displays.append(display);trophy_crests.append(crest);trophy_labels.append(trophy_label);trophy_route_ids.append("")
 set_facility_state(1,[])

func set_facility_state(level:int,route_trophies:Array[Dictionary])->void:
 if not is_instance_valid(facility_bits) or not is_instance_valid(facility_art):return
 var safe_level:=clampi(level,0,3)
 for index in facility_beams.size():facility_beams[index].visible=index<safe_level
 var visible_trophies:=mini(mini(route_trophies.size(),safe_level*2),trophy_displays.size())
 for index in trophy_displays.size():
  var display:=trophy_displays[index]
  display.visible=index<visible_trophies
  trophy_route_ids[index]=""
  if index>=visible_trophies:continue
  var entry:Dictionary=route_trophies[index]
  var route_id:=str(entry.get("route_id",""))
  var route_index:=MissionLodgeCatalog.IDS.find(route_id)
  if route_index<0:
   display.visible=false
   continue
  var rank:=clampi(int(entry.get("rank",1)),1,3)
  var rank_colors:Array[Color]=[Color("b98246"),Color("aebbb7"),Color("e2c66d")]
  trophy_route_ids[index]=route_id
  trophy_crests[index].material_override=PrimalPalette.material(rank_colors[rank-1])
  trophy_labels[index].text=MissionLodgeCatalog.NAMES[route_index].replace(" ","\n")+"\nRANK "+["I","II","III"][rank-1]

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
