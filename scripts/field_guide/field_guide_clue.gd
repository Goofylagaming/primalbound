class_name FieldGuideClue
extends Area3D
## Physical M19 field-research clue: tracks or nest.

var adventure:Node
var species_id:String=""
var clue_kind:String="tracks"
var display_name:String=""
var label:Label3D

func _ready()->void:
 add_to_group("interactable")
 add_to_group("field_guide_clue")
 collision_layer=2;collision_mask=0
 var shape:=CylinderShape3D.new();shape.radius=0.9;shape.height=0.35
 var hit:=CollisionShape3D.new();hit.shape=shape;hit.position.y=0.18;add_child(hit)
 var profile:=FieldGuideCatalog.profile(species_id)
 display_name="%s %s / Study"%[str(profile.get("name","Unknown")),"Tracks" if clue_kind=="tracks" else "Nest"]
 var art:=WorldArt.new();add_child(art)
 if clue_kind=="tracks":
  for i in range(3):
   var print:=art.box(self,Vector3(-0.45+i*0.45,0.035,(i%2)*0.35-0.18),Vector3(0.26,0.035,0.44),Color("5a4a37"))
   print.rotation.y=0.25*(-1 if i%2 else 1)
 else:
  for i in range(8):
   var angle:=float(i)*TAU/8.0
   art.rock(self,Vector3(cos(angle)*0.58,0.05,sin(angle)*0.58),Vector3(0.28,0.18,0.24),Color("78684e"),900+i)
  art.box(self,Vector3(0,0.025,0),Vector3(0.9,0.04,0.9),Color("8c744f"))
 label=Label3D.new();label.text=display_name;label.position.y=1.15
 label.font_size=24;label.pixel_size=0.010;label.outline_size=4
 label.billboard=BaseMaterial3D.BILLBOARD_ENABLED;label.modulate=PrimalPalette.AMBER_PALE
 add_child(label)

func interact(explorer:Node)->void:
 if not is_instance_valid(adventure) or adventure.transitioning or explorer.global_position.distance_to(global_position)>2.8:return
 adventure.study_field_clue(species_id,clue_kind)

func get_display_name()->String:return display_name
func get_interaction_position()->Vector3:return global_position+Vector3(0,0,1.4)
