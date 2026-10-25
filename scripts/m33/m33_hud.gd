class_name M33HUD
extends M32HUD
## M33 adds a permanent palaeontology index and creature model atlas.

var paleontology_notice:=""

func setup(world:Node)->void:
	super.setup(world)
	reset_confirm.title="Start a new M33 expedition?"
	reset_confirm.dialog_text="Reset campaign progress? Your M32 source save and M33 palaeontology collection remain unchanged. The previous M33 save is backed up."
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="PRIMALBOUND / M32":label.text="PRIMALBOUND / M33"
	set_status("M33 / Field Guide, palaeontology and species models. Fossil specimens are found at excavation sites; research and collection progress persist across campaigns.")
	_button(pause_menu,"PALAEONTOLOGY INDEX",open_palaeontology_index)
	_button(pause_menu,"CREATURE MODEL ATLAS",open_visual_atlas)

func _guide_summary(s:FieldGuideState)->String:
	var text:=super._guide_summary(s)
	if adventure.fstate is M33State:
		var summary:Dictionary=(adventure.fstate as M33State).collection_summary()
		text+="\nPALAEONTOLOGY / %d species sampled · %d studied · %d trophies\n"%[int(summary.species),int(summary.researched),int(summary.trophies)]
	return text

func open_field_guide()->void:
	super.open_field_guide()
	if is_instance_valid(modal_content):
		_button(modal_content,"OPEN PALAEONTOLOGY INDEX",open_palaeontology_index)
		_button(modal_content,"OPEN CREATURE MODEL ATLAS",open_visual_atlas)

func open_species(id:String)->void:
	super.open_species(id)
	if not is_instance_valid(modal_content) or not adventure.fstate is M33State:return
	var state:=adventure.fstate as M33State
	var count:=state.specimen_count(id)
	if count>0 or state.researched(id):
		var profile:=M33Catalog.note(id)
		_label(modal_content,"PALAEONTOLOGY / %s\n%s\n%s"%[str(profile.get("period","Field record")),str(profile.get("note","")),"Research complete" if state.researched(id) else "%d specimens in the Archive collection"%count],12,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_append_model_preview(modal_content,id)

func open_companion_party()->void:
	super.open_companion_party()
	if not party_view or not is_instance_valid(modal_content) or not adventure.fstate is CompanionPartyState:return
	var roster:=modal_content.find_child("CompanionRoster",true,false) as VBoxContainer
	if not is_instance_valid(roster):return
	var state:=adventure.fstate as CompanionPartyState
	var heading:=_label(roster,"3D CREATURE INSPECTION",13,PrimalPalette.AMBER)
	for id in state.owned_creature_ids():
		var record:Dictionary=state.creature(str(id))
		var button:=_button(roster,"INSPECT / %s · %s"%[str(record.get("display_name",id)),str(record.get("species_id","unknown"))],open_creature_inspection.bind(str(record.get("species_id",""))))
		button.set_meta("creature_id",str(id))
	if is_instance_valid(heading):_filter_roster(roster,state)

func open_specialist_facilities(id:String)->void:
	super.open_specialist_facilities(id)
	if id!="archive" or not is_instance_valid(modal_content):return
	_button(modal_content,"OPEN PALAEONTOLOGY INDEX",open_palaeontology_index)

func open_palaeontology_index()->void:
	if not adventure.fstate is M33State:return
	var state:=adventure.fstate as M33State
	var world:=adventure as M33World
	var physical:=world.specialist_facility_available("archive")
	var level:=state.facility_level("archive")
	var summary:=state.collection_summary()
	var body:=_service_title("PALAEONTOLOGY / FIELD COLLECTION")
	_label(body,"%d / 21 species found · %d researched · %d trophies · %d dig regions"%[int(summary.species),int(summary.researched),int(summary.trophies),int(summary.sites)],14,PrimalPalette.AMBER_PALE)
	_label(body,"Excavate fossils at marked dig sites. Recover three matching specimens; studying two leaves one physical specimen for display. No Bones or combat power is spent on research. Research requires the physical Fossil Archive in Mosswatch.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	if not paleontology_notice.is_empty():_label(body,paleontology_notice,12,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var scroll:=ScrollContainer.new();scroll.custom_minimum_size=Vector2(0,340);scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED;body.add_child(scroll)
	var list:=VBoxContainer.new();list.size_flags_horizontal=Control.SIZE_EXPAND_FILL;scroll.add_child(list)
	for id in FieldGuideCatalog.ORDER:
		var profile:=M33Catalog.note(id);var count:=state.specimen_count(id);var studied:=state.researched(id)
		var row:=HBoxContainer.new();list.add_child(row)
		var text:=_label(row,"%s / %s\n%s · %s"%[str(profile.get("name",id)),str(profile.get("period","")),"STUDIED" if studied else "%d specimens"%count,str(profile.get("note",""))],11,PrimalPalette.AMBER_PALE if count>0 else Color("879188"))
		text.custom_minimum_size.x=420;text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		var quote:=state.fossil_research_quote(id,level)
		var study:=_button(row,"STUDY TWO",Callable(self,"_research_species").bind(id,str(quote.get("token",""))))
		study.disabled=not physical or not bool(quote.get("ok",false))
		study.tooltip_text=str(quote.get("reason","Study two duplicates at the physical Fossil Archive."))
	_button(body,"CLOSE",func():modal.hide())

func _research_species(species_id:String,token:String)->void:
	var result:Dictionary=(adventure as M33World).research_archive_specimen(species_id,token)
	paleontology_notice=str(result.get("reason",""))
	open_palaeontology_index()

func open_visual_atlas()->void:
	var body:=_service_title("CREATURE MODEL ATLAS")
	_label(body,"Stable species IDs select distinct silhouettes and profiles. If a preferred model is unavailable, the registered fallback keeps the creature and save valid.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var scroll:=ScrollContainer.new();scroll.custom_minimum_size=Vector2(0,390);scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED;body.add_child(scroll)
	var list:=VBoxContainer.new();list.size_flags_horizontal=Control.SIZE_EXPAND_FILL;scroll.add_child(list)
	_label(list,"FIELD GUIDE SPECIES",14,PrimalPalette.AMBER)
	for id in FieldGuideCatalog.ORDER:_atlas_row(list,id,M33Catalog.species_name(id))
	_label(list,"HYBRIDS",14,PrimalPalette.AMBER)
	for id in CreatureVisualCatalog.hybrid_ids():
		var name:=str(GeneticsCatalog.hybrid(id).get("name",id))
		_atlas_row(list,id,name)
	_label(list,"MUTANT GUARDIANS",14,PrimalPalette.AMBER)
	for id in MutantCatalog.BOSS_IDS:
		var mutant_id:="mutant-"+str(id)
		_atlas_row(list,mutant_id,str(MutantCatalog.profile(str(id)).get("name",id)))
	_label(list,"WORLD LEGACY COMPANIONS",14,PrimalPalette.AMBER)
	_atlas_row(list,"world-velociraptor","Ember · World Velociraptor")
	_atlas_row(list,"tyrannosaurus","Cinder · Tyrannosaurus")
	_atlas_row(list,"world-austroraptor","Tide · World Austroraptor")
	_button(body,"CLOSE",func():modal.hide())

func _atlas_row(parent:Node,id:String,display_name:String)->void:
	var row:=HBoxContainer.new();parent.add_child(row)
	var visual_profile:=CreatureVisualCatalog.visual_profile(id)
	var label:=_label(row,"%s · %s\nFallback family: %s"%[display_name,id,str(visual_profile.get("fallback_family","species"))],11)
	label.custom_minimum_size.x=380;label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_button(row,"INSPECT 3D",open_creature_inspection.bind(id))

func open_creature_inspection(species_id:String)->void:
	var profile:Dictionary={}
	var display_name:=species_id
	var role:=CreatureVisualCatalog.role_for_species(species_id)
	if species_id.begins_with("mutant-"):
		var mutant_id:=species_id.trim_prefix("mutant-");profile=CreatureVisualCatalog.profile_for_mutant(mutant_id)
		display_name=str(MutantCatalog.profile(mutant_id).get("name",mutant_id));role=CreatureVisualCatalog.role_for_mutant(mutant_id)
	else:
		profile=WorldCreatureRegistry.profile(species_id)
		display_name=str(profile.get("name",M33Catalog.species_name(species_id)))
	if profile.is_empty():return
	var body:=_service_title(display_name.to_upper()+" / SPECIES INSPECTION")
	var details:=CreatureVisualCatalog.visual_profile(species_id)
	_label(body,"Stable species ID: %s\nVisual role: %s\nPreferred model: %s\nFallback family: %s\nAnimation family: %s"%[species_id,role,str(details.get("preferred_model","procedural fallback")),str(details.get("fallback_family","species")),str(details.get("animation_family","biped"))],12,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_append_model_preview(body,species_id)
	_button(body,"BACK TO MODEL ATLAS",open_visual_atlas)

func _append_model_preview(parent:VBoxContainer,species_id:String)->void:
	var id:=species_id.trim_prefix("mutant-") if species_id.begins_with("mutant-") else species_id
	var role:=CreatureVisualCatalog.role_for_mutant(id) if species_id.begins_with("mutant-") else CreatureVisualCatalog.role_for_species(id)
	var container:=SubViewportContainer.new();container.name="CreaturePreview";container.custom_minimum_size=Vector2(440,210);container.stretch=true;parent.add_child(container)
	var viewport:=SubViewport.new();viewport.name="CreaturePreviewViewport";viewport.size=Vector2i(880,420);viewport.own_world_3d=true;viewport.render_target_update_mode=SubViewport.UPDATE_ALWAYS;container.add_child(viewport)
	var stage:=Node3D.new();stage.name="PreviewStage";viewport.add_child(stage)
	var environment:=WorldEnvironment.new();var settings:=Environment.new()
	settings.background_mode=Environment.BG_COLOR;settings.background_color=Color("253a31");settings.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR;settings.ambient_light_color=Color("c8d0b9");settings.ambient_light_energy=0.75;environment.environment=settings;stage.add_child(environment)
	var light:=DirectionalLight3D.new();light.rotation_degrees=Vector3(-38,-28,0);light.light_energy=1.2;stage.add_child(light)
	var visual:=ActorVisual.new();visual.name="PreviewCreature";visual.configure(role);stage.add_child(visual)
	visual.rotation.y=-0.52
	var camera:=Camera3D.new();camera.projection=Camera3D.PROJECTION_ORTHOGONAL;camera.size=5.5;camera.position=Vector3(4.5,3.1,6.0);stage.add_child(camera);camera.look_at(Vector3(0.0,1.05,0.0),Vector3.UP)
