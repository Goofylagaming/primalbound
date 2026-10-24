class_name WorldResourcesHUD
extends WorldPolishHUD

func setup(world:Node)->void:
 super.setup(world)
 reset_confirm.title="Start a new M20.2 expedition?"
 reset_confirm.dialog_text="Reset M20.2 resource progress? M20.1 remains unchanged and the previous valid M20.2 checkpoint is backed up."
 import_confirm.title="Import M20.1 progress?"
 import_confirm.dialog_text="Replace M20.2 with a copy of M20.1? Living Bestiary, Field Guide, Workshop, Magic, Ranged, settlements and progression carry forward. M20.1 remains untouched."
 for c in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(c.callable)
 import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m20_1())
 for b in pause_panel.find_children("*","Button",true,false):
  if b.text=="Import M20 progress...":b.text="Import M20.1 progress..."
 for l in root_control.find_children("*","Label",true,false):
  if l.text=="PRIMALBOUND / M20.1":l.text="PRIMALBOUND / M20.2"
 target_text.text="G summon / X recall / Q companion skill / F stance / 1-4 spells / M spellbook"
 set_status("M20.2 / World Resources. Explore biome gathering sites; %s opens the Journal." % M31Controls.key_label("journal"))


func resource_summary()->String:
 var s:=adventure.fstate as WorldResourcesState
 if s==null:return ""
 var key:=WorldResourceCatalog.key(adventure.tier,adventure.region)
 var text:="\nCURRENT MAP / GATHERING\n"
 var ids:Array=s.world_resources.discovered_resources.get(key,[])
 if ids.is_empty():text+="Gather a material to record it here.\n"
 for id in ids:
  text+="%s / %ds regrowth\n"%[WorldResourceCatalog.definition(id).display_name,int(WorldResourceCatalog.respawn(id))]
 for id in s.world_resources.discovered_hotspots.get(key,[]):
  text+="Discovered: %s\n"%id.trim_suffix("-0").capitalize()
 return text

func _guide_summary(s:FieldGuideState)->String:
 return super._guide_summary(s)+resource_summary()

func _service_title(title:String)->VBoxContainer:
 var body:=super._service_title(title)
 if title=="EXPLORER FIELD GUIDE / SPECIES CODEX":_label(body,resource_summary(),13)
 return body
