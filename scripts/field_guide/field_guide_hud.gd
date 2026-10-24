class_name FieldGuideHUD
extends WorkshopHUD
## M19 travel-accessible Explorer Field Guide inside the existing Journal.

var guide_tab_index:=-1
var guide_text:Label

func setup(world:Node)->void:
 super.setup(world)
 reset_confirm.title="Start a new M19 expedition?"
 reset_confirm.dialog_text="Reset M19 Field Guide progress? M18 remains unchanged and the previous valid M19 checkpoint is backed up."
 import_confirm.title="Import M18 progress?"
 import_confirm.dialog_text="Replace M19 with a copy of M18? Workshop, Magic, Ranged, Melee, settlements and progression carry forward. M18 remains untouched."
 for c in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(c.callable)
 import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m18())
 for b in pause_panel.find_children("*","Button",true,false):
  if b.text=="Import M17 progress...":b.text="Import M18 progress..."
 for l in root_control.find_children("*","Label",true,false):
  if l.text=="PRIMALBOUND / M18":l.text="PRIMALBOUND / M19"
 var scroll:=ScrollContainer.new();scroll.name="Field Guide";scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 tabs.add_child(scroll);guide_tab_index=tabs.get_tab_count()-1
 var col:=VBoxContainer.new();col.size_flags_horizontal=Control.SIZE_EXPAND_FILL;scroll.add_child(col)
 guide_text=_label(col,"",13);guide_text.custom_minimum_size=Vector2(238,220);guide_text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 _button(col,"Open full Field Guide",open_field_guide)
 set_status("M19 / Explorer Field Guide. Press J for species research; study tracks and nests while travelling.")
 refresh()

func _guide_summary(s:FieldGuideState)->String:
 var summary:=s.codex_summary()
 var text:="FIELD GUIDE\n%d/%d discovered\n%d owned / %d mastered\n"%[int(summary.discovered),int(summary.total),int(summary.owned),int(summary.mastered)]
 var discovered:=s.discovered_species()
 if discovered.is_empty():text+="\nNo species documented yet. Study tracks or nests in the world."
 else:
  text+="\nRECENT KNOWLEDGE\n"
  var start:=maxi(0,discovered.size()-6)
  for i in range(start,discovered.size()):
   var id:=discovered[i];var profile:=FieldGuideCatalog.profile(id);var entry:=s.codex_entry(id)
   text+="%s / %s\n"%[profile.name,FieldGuideCatalog.status_label(entry)]
 var unmapped:=s.unmapped_companions()
 if not unmapped.is_empty():
  text+="\nWORLD-ONLY / UNMAPPED\n"
  for companion in unmapped:text+="%s / %s / Lv.%d\n"%[companion.name,companion.species,int(companion.level)]
  text+="These companions keep their World identity until a real shared Web species ID exists."
 return text

func refresh()->void:
 super.refresh()
 if not is_instance_valid(adventure) or not adventure.fstate is FieldGuideState or not is_instance_valid(guide_text):return
 guide_text.text=_guide_summary(adventure.fstate as FieldGuideState)

func open_field_guide()->void:
 var body:=_service_title("EXPLORER FIELD GUIDE / SPECIES CODEX")
 var s:=adventure.fstate as FieldGuideState
 var summary:=s.codex_summary()
 _label(body,"%d/%d discovered   /   %d owned   /   %d mastered"%[int(summary.discovered),int(summary.total),int(summary.owned),int(summary.mastered)],14,PrimalPalette.AMBER_PALE)
 _label(body,"Stable species IDs are shared with Web. Missing entries fill through field research, companions and future encounter hooks.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 for id in FieldGuideCatalog.ORDER:
  var profile:=FieldGuideCatalog.profile(id);var entry:=s.codex_entry(id);var status:=FieldGuideCatalog.status_label(entry)
  var row:=HBoxContainer.new();body.add_child(row)
  var title:=_label(row,"%s / %s\n%s / %s"%[profile.name,status,profile.diet,profile.role],13,PrimalPalette.AMBER_PALE if status!="MISSING" else Color("849188"))
  title.custom_minimum_size.x=430;title.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
  _button(row,"View",open_species.bind(id))
 var unmapped:=s.unmapped_companions()
 if not unmapped.is_empty():
  _label(body,"WORLD COMPANIONS WITHOUT A SHARED WEB ID",14,PrimalPalette.AMBER)
  for companion in unmapped:_label(body,"%s / %s / Lv.%d — kept unmapped rather than inventing a conflicting species ID."%[companion.name,companion.species,int(companion.level)],12)
 _append_additional_research(body)
 _button(body,"Close",func():modal.hide())

func _append_additional_research(_body:VBoxContainer)->void:
  pass

func open_species(id:String)->void:
 var profile:=FieldGuideCatalog.profile(id)
 if profile.is_empty():return
 var s:=adventure.fstate as FieldGuideState;var entry:=s.codex_entry(id);var status:=FieldGuideCatalog.status_label(entry)
 var body:=_service_title("%s / %s"%[str(profile.name).to_upper(),status])
 _label(body,"Stable ID: %s   /   %s species"%[id,"HYBRID" if bool(profile.hybrid) else "NORMAL"],13,PrimalPalette.AMBER_PALE)
 if status=="MISSING":
  _label(body,"This species is still missing from your Field Guide. Find tracks, a nest, a sighting or another research event to reveal its reference entry.",14).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 else:
  _label(body,"%s / %s / %s"%[profile.diet,profile.role,profile.social],15)
  var desc:=_label(body,str(profile.description),13);desc.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
  _label(body,"WORLD ABILITY REFERENCE\n%s"%FieldGuideCatalog.ability_text(id),13,PrimalPalette.AMBER_PALE)
  var evidence:Array[String]=[]
  for key in ["seen","tracks","nest","fought","defeated","recruited","hatched","mutant"]:
   if bool(entry[key]):evidence.append(key.capitalize())
  _label(body,"RESEARCH\n%s"%(", ".join(evidence) if not evidence.is_empty() else "Sighted only"),13)
  _label(body,"Encounters %d   /   Best companion Lv.%d   /   Best growth %d%%"%[int(entry.encounters),int(entry.best_level),int(entry.best_growth)],13)
 _button(body,"Back to Field Guide",open_field_guide)

func _unhandled_input(event:InputEvent)->void:
 if event is InputEventKey and event.pressed and not event.echo:
  var code:int=event.physical_keycode if event.physical_keycode!=0 else event.keycode
  if code==KEY_J and guide_tab_index>=0:
   tabs.current_tab=guide_tab_index
   set_status("Explorer Field Guide opened. Study world tracks/nests or select a species for details.")
   get_viewport().set_input_as_handled()
   return
 super._unhandled_input(event)
