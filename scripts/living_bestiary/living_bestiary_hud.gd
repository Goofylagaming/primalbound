class_name LivingBestiaryHUD
extends FieldGuideHUD

func setup(world:Node)->void:
 super.setup(world)
 reset_confirm.title="Start a new M20 expedition?"
 reset_confirm.dialog_text="Reset M20 Living Bestiary progress? M19 remains unchanged and the previous valid M20 checkpoint is backed up."
 import_confirm.title="Import M19 progress?"
 import_confirm.dialog_text="Replace M20 with a copy of M19? Field Guide, Workshop, Magic, Ranged, Melee, settlements and progression carry forward. M19 remains untouched."
 for c in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(c.callable)
 import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m19())
 for b in pause_panel.find_children("*","Button",true,false):
  if b.text=="Import M18 progress...":b.text="Import M19 progress..."
 for l in root_control.find_children("*","Label",true,false):
  if l.text=="PRIMALBOUND / M19":l.text="PRIMALBOUND / M20"
 set_status("M20 / Living Bestiary. Roaming species now fill Sighted, Fought and Defeated research in the Field Guide.")

func _guide_summary(s:FieldGuideState)->String:
 var text:=super._guide_summary(s)
 text+="\n\nLIVING BESTIARY\nApproach roaming specimens to record sightings. Click one to fight; field defeats never advance campaign stages."
 return text

func open_species(id:String)->void:
 super.open_species(id)
 if not is_instance_valid(modal_content):return
 _label(modal_content,"M20 live research: nearby roaming specimens automatically record Sighted; attacking records Fought; defeating records Defeated.",12,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
