class_name LivingSpecies
extends SquadEnemy
## M20 roaming research creature. Uses stable Field Guide IDs but never advances campaign stages.

const LARGE:Array[String]=["tyrannosaurus","deinosuchus","triceratops","stegosaurus","deinocheirus"]
var species_id:String=""
var sighted:=false

func _ready()->void:
 var profile:=FieldGuideCatalog.profile(species_id)
 boss=LARGE.has(species_id)
 display_name=str(profile.get("name","Unknown Species"))
 configured_hp=170.0 if boss else 72.0
 hit_damage=10.0 if boss else 5.5
 super._ready()
 enemy_id="field_"+species_id
 label.modulate=Color("d8d3a4")
 if boss:
  visual.scale*=0.92
 else:
  visual.scale*=0.88

func _visual_role()->String:
 return WorldCreatureRegistry.visual_role_for_species(species_id)

func _physics_process(delta:float)->void:
 if dead or not is_instance_valid(adventure) or adventure.transitioning:return
 if not sighted and global_position.distance_to(adventure.player.global_position)<=16.0:
  sighted=true
  adventure.record_species_event(species_id,"seen")
  adventure.player.emit_status("FIELD GUIDE / Sighted %s."%display_name)
 super._physics_process(delta)

func take_damage(amount:float,from_companion:bool)->void:
 if dead or amount<=0:return
 adventure.record_species_event(species_id,"fought")
 super.take_damage(amount,from_companion)

func defeat()->void:
 if dead:return
 clear_effects()
 dead=true;engaged=false;melee_pending=false;windup=0
 if is_instance_valid(warning_ring):warning_ring.hide()
 collision_layer=0
 velocity=Vector3.ZERO
 visual.set_dead(true)
 label.text=display_name+"\nField specimen defeated"
 adventure.field_species_defeated(self)
