class_name PersistentResourceNode
extends ResourceNode

const LABEL_DISTANCE:=9.0

var resource_id:String
var map_key:String
var hotspot_id:=""
var fossil_visual:=false
var site_id:=""
var site_required_skill:=""
var site_required_level:=0
var site_base_yield:=0
var resource_state:WorldResourcesState
var adventure:Node
var ready_timestamp:=0.0
var depleted:=false
var hit_shape:CollisionShape3D

func _ready()->void:
 gathered.connect(_gathered)
 super._ready()
 hit_shape=_collision_shape()
 ready_timestamp=resource_state.ready_at(map_key,node_id)
 _sync_availability(true)
 _update_label_visibility()

func gather_cooldown_seconds()->float:return WorldResourceCatalog.respawn(resource_id)
func gather_yield()->int:
 var d:=WorldResourceCatalog.definition(resource_id)
 var base:=site_base_yield if site_base_yield>0 else int(d.base_yield if hotspot_id.is_empty() else d.hotspot_yield)
 var state:=_profession_state()
 if is_instance_valid(state) and state.has_method("preview_gather_yield"):
  return int(state.call("preview_gather_yield",skill,base).get("amount",base))
 return base

func _profession_state()->Object:
 if not is_instance_valid(adventure):return null
 var candidate:Variant=adventure.get("fstate")
 return candidate as Object if candidate is Object else null

func _site_lock_reason()->String:
 if site_required_level<=0 or site_required_skill.is_empty():return ""
 var state:=_profession_state()
 if not is_instance_valid(state) or not state.has_method("level"):return "This field site is not available in the current expedition."
 var current:=int(state.call("level",site_required_skill))
 return "" if current>=site_required_level else "%s requires %s Lv.%d (you are Lv.%d)."%[display_name,site_required_skill,site_required_level,current]

func on_gather_completed(_player:PlayerController,_amount:int)->void:
 var state:=_profession_state()
 if is_instance_valid(state) and state.has_method("complete_gather"):
  var d:=WorldResourceCatalog.definition(resource_id)
  var base:=site_base_yield if site_base_yield>0 else int(d.base_yield if hotspot_id.is_empty() else d.hotspot_yield)
  state.call("complete_gather",skill,base)
 if skill=="Fossil Excavation" and site_id in M33Catalog.FOSSIL_SITES and is_instance_valid(adventure) and adventure.has_method("record_fossil_sample"):
  adventure.call("record_fossil_sample",site_id,map_key,node_id)

func _collision_shape()->CollisionShape3D:
 for child in get_children():
  if child is CollisionShape3D:return child as CollisionShape3D
 return null

func _gathered(_id:String,_item:String,_amount:int)->void:
 resource_state.deplete(map_key,node_id,resource_id,hotspot_id)
 ready_timestamp=resource_state.ready_at(map_key,node_id)
 _sync_availability(true)
 if is_instance_valid(adventure):adventure.save_progress(false)

func _set_depleted(value:bool,force:bool=false)->void:
 if depleted==value and not force:return
 depleted=value
 collision_layer=0 if depleted else 2
 if is_instance_valid(hit_shape):hit_shape.set_deferred("disabled",depleted)
 if is_instance_valid(visual):
  visual.visible=not depleted
  # Never reuse the old ResourceNode 40% cooldown scale. A harvested node is
  # either present at full size or fully depleted.
  visual.scale=Vector3.ONE
 if is_instance_valid(label):
  label.visible=false if depleted else _label_should_show()

func _sync_availability(force:bool=false)->void:
 cooldown=maxf(0,(ready_timestamp-WorldResourcesState.now_ms())/1000.0)
 if cooldown<=0 and ready_timestamp>0:
  resource_state.expire(map_key,node_id);ready_timestamp=0
 _set_depleted(cooldown>0,force)

func _label_should_show()->bool:
 if depleted:return false
 if is_instance_valid(actor):return true
 if not is_instance_valid(adventure) or not is_instance_valid(adventure.player):return false
 return adventure.player.global_position.distance_to(global_position)<=LABEL_DISTANCE

func _update_label_visibility()->void:
 if is_instance_valid(label):label.visible=_label_should_show()

func _physics_process(delta:float)->void:
 _sync_availability()
 if depleted:
  _update_label_visibility()
  return
 super._physics_process(delta)
 if actor==null:
  var locked:=_site_lock_reason()
  label.text=display_name+"\n"+(locked if not locked.is_empty() else "Click to gather / "+skill)
 _update_label_visibility()

func interact(player:Node)->void:
 _sync_availability()
 if depleted:return
 var locked:=_site_lock_reason()
 if not locked.is_empty():
  if player is PlayerController:player.emit_status(locked)
  _update_label_visibility();return
 if player is PlayerController and player.state!=null and actor==null and cooldown<=0 and player.state.used()<player.state.capacity() and player.global_position.distance_to(global_position)<=2.4:
  if is_instance_valid(player._visual_root):player._visual_root.set_gather_tool(skill)
 super.interact(player)
 _update_label_visibility()

func _exit_tree()->void:
 if is_instance_valid(actor):actor.cancel_action()
 actor=null

func _create_resource_visual()->void:
 var family:String=WorldResourceCatalog.definition(resource_id).visual_family
 if not site_id.is_empty():
  _create_site_visual(family);return
 if family in ["timber","fern","stone"] and not fossil_visual:
  super._create_resource_visual();return
 var art:=WorldArt.new();visual.add_child(art)
 if family=="reed":
  for i in range(7):
   var angle:=i*TAU/7;var pos:=Vector3(cos(angle)*0.55,0,sin(angle)*0.55)
   var height:=1.3+float(i%3)*0.23
   art.post(visual,pos+Vector3(0,height/2,0),0.035,height,Color("6e8849"))
   art.post(visual,pos+Vector3(0,height,0),0.09,0.32,Color("8c663d"))
   art.box(visual,pos+Vector3(0.12,0.6,0),Vector3(0.36,0.045,0.09),Color("698f51"))
 else:
  art.rock(visual,Vector3.ZERO,Vector3(1.0,0.65,0.85),Color("343940") if family=="ash" else Color("73736c"),81)
  for i in range(4):
   if fossil_visual:
    var bone:=art.post(visual,Vector3(-0.4+i*0.26,0.64,0),0.09,0.7,Color("d2c5a6"))
    bone.rotation.z=PI/2
   else:
    var shard:=PrismMesh.new();shard.size=Vector3(0.16,0.45 if family=="ash" else 0.85,0.2)
    var mesh:=art.mesh_at(visual,shard,Vector3(-0.4+i*0.26,0.65,0),Color("c58455") if family=="ash" else Color("8fc7bc"))
    mesh.rotation.z=-0.2+i*0.14

func _create_site_visual(family:String)->void:
 var art:=WorldArt.new();visual.add_child(art)
 if site_id=="advanced-reedbed-0":
  for i in range(10):
   var angle:=float(i)*TAU/10.0;var pos:=Vector3(cos(angle)*0.65,0,sin(angle)*0.65)
   var height:=1.35+float(i%4)*0.2
   art.post(visual,pos+Vector3(0,height*0.5,0),0.045,height,Color("668b55"))
   art.post(visual,pos+Vector3(0,height,0),0.11,0.28,Color("b78a4f"))
  return
 var rock_color:=Color("353a3c") if site_id=="deep-ash-seam-0" else Color("6a6860")
 art.rock(visual,Vector3.ZERO,Vector3(1.15,0.7,0.95),rock_color,97)
 for i in range(4):
  if site_id in ["fossil-quarry-0", "amber-bonebed-0", "titan-graveyard-0", "relic-excavation-0"]:
   var length:=1.15 if site_id=="titan-graveyard-0" else 0.72
   var bone:=art.post(visual,Vector3(-0.48+i*0.32,0.72,0.0),0.1,length,Color("dbceb1"))
   bone.rotation.z=PI/2
   if site_id=="amber-bonebed-0":
    var amber:=SphereMesh.new();amber.radius=0.18;amber.height=0.36
    art.mesh_at(visual,amber,Vector3(-0.3+i*0.2,0.52,0.27),Color("c58a3e"))
  else:
   var shard:=PrismMesh.new();shard.size=Vector3(0.18,0.65,0.2)
   var mesh:=art.mesh_at(visual,shard,Vector3(-0.42+i*0.28,0.74,0),Color("d18248") if site_id=="deep-ash-seam-0" else Color("92c6b3"))
   mesh.rotation.z=-0.24+i*0.16
