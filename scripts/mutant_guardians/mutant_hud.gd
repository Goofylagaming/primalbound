class_name MutantHUD
extends GeneticsHUD

var mutant_notice:=""
var selected_mutant:="two-headed-tyrant"

func setup(world:Node)->void:
	super.setup(world)
	reset_confirm.title="Start a new M25 expedition?"
	reset_confirm.dialog_text="Reset M25 Mutant Guardian progress? Earlier milestone saves remain unchanged. The previous M25 save is backed up."
	import_confirm.title="Import M24 progress?"
	import_confirm.dialog_text="Copy M24 or earlier progress into a separate M25 Guardian save. Source saves remain unchanged."
	for c in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(c.callable)
	import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m24())
	for b in pause_panel.find_children("*","Button",true,false):
		if b.text.find("Import M23")>=0:b.text="Import M24 progress..."
	for l in root_control.find_children("*","Label",true,false):
		if l.text=="PRIMALBOUND / M24":l.text="PRIMALBOUND / M25"
	set_status("M25 / Mutant Guardians. Find a physical lair on its home region; mutant DNA is awarded on the first clear only.")
	_button(pause_panel,"MUTANT SET COLLECTION",open_set_collection)

func _append_additional_research(body:VBoxContainer)->void:
	if not adventure.fstate is MutantState:return
	var state:=adventure.fstate as MutantState
	_label(body,"MUTANT GUARDIANS / RESEARCH",14,PrimalPalette.AMBER)
	_label(body,"Research is part of this Field Guide. Find a lair to mark a Guardian seen; victories record DNA and set sources.",11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	for profile in MutantCatalog.all_profiles():
		var id:=str(profile.id);var record:Dictionary=state.mutant_research.get(id,{})
		var status:="Seen" if record.get("seen",false) else "Unseen"
		if record.get("fought",false):status="Defeated ×%d"%int(record.get("victories",0))
		var DNA:="DNA recovered" if record.get("dna_recovered",false) else "DNA unknown"
		_label(body,"%s / %s / %s / %s / set sources %d"%[str(profile.name),str(profile.biome),status,DNA,record.get("set_sources_discovered",[]).size()],12)

func open_mutant_lair(id:String)->void:
	var profile:=MutantCatalog.profile(id)
	if profile.is_empty():return
	selected_mutant=id
	var body:=_service_title(str(profile.name).to_upper()+" / MUTANT LAIR")
	var state:=adventure.fstate as MutantState
	var record:Dictionary=state.mutant_research.get(id,{})
	var gate:=MutantRewardState.can_start_mutant(state,id,int(adventure.tier),CompanionPartyState.GEAR_CAPACITY-state.gear_used())
	_label(body,"Home: Tier map %s / region %d\nFrontier gate: %d / current frontier %d\nThreat: ×%.2f\n%s"%[str(profile.biome),int(profile.region),int(profile.frontier),int(state.frontier),float(profile.threat),str(profile.mechanic)],13,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_label(body,"First clear: %d DNA + 1 Prime Essence. Every win: tier-scaled Bones, Shards, Ancient Fragments and one guaranteed set piece."%MutantCatalog.hybrid_dna_amount(id),12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_label(body,"Research: %s / %d victories / %d set sources"%["DNA recovered" if record.get("dna_recovered",false) else "no DNA recovered",int(record.get("victories",0)),record.get("set_sources_discovered",[]).size()],12)
	if not gate.ok:_label(body,str(gate.reason),12,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	if not mutant_notice.is_empty():_label(body,mutant_notice,12,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var button:=_button(body,"BEGIN TIER %d HUNT"%int(adventure.tier),func():
		var result:Dictionary=adventure.start_mutant_hunt(id)
		mutant_notice=str(result.get("reason",""))
		if result.get("ok",false):modal.hide()
		else:open_mutant_lair(id))
	button.disabled=not gate.ok
	_button(body,"CLOSE",func():modal.hide())

func open_set_collection()->void:
	var body:=_service_title("MUTANT SETS / COMPANION GEAR")
	var state:=adventure.fstate as CompanionPartyState
	_label(body,"Guardian set bonuses count pieces on one creature. Different tiers can complete a set. Each set requires Fang, Carapace and Talisman.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	for set_id in MutantCatalog.SETS:
		var set:Dictionary=MutantCatalog.SETS[set_id]
		var count:=0
		for uid in state.companion_gear.items:
			var item:Dictionary=state.companion_gear.items[uid]
			if str(item.get("set_id",""))==str(set_id) and not str(item.get("equipped_by","")).is_empty():count+=1
		_label(body,"%s / %d equipped pieces\n2 pieces: %s\n3 pieces: %s"%[str(set.name),count,str(set.two),str(set.three)],12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_button(body,"CLOSE",func():modal.hide())

