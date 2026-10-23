class_name WorldPolishHUD
extends LivingBestiaryHUD
## M20.1 contextual combat clarity: exact spell, Aether, ammunition and companion ability feedback.

func setup(world:Node)->void:
	super.setup(world)
	reset_confirm.title="Start a new M20.1 expedition?"
	reset_confirm.dialog_text="Reset M20.1 polish progress? M20 remains unchanged and the previous valid M20.1 checkpoint is backed up."
	import_confirm.title="Import M20 progress?"
	import_confirm.dialog_text="Replace M20.1 with a copy of M20? Living Bestiary, Field Guide, Workshop, Magic, Ranged, settlements and progression carry forward. M20 remains untouched."
	for c in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(c.callable)
	import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m20())
	for b in pause_panel.find_children("*","Button",true,false):
		if b.text=="Import M19 progress...":b.text="Import M20 progress..."
	for l in root_control.find_children("*","Label",true,false):
		if l.text=="PRIMALBOUND / M20":l.text="PRIMALBOUND / M20.1"
	target_text.text="G summon / X recall / Q companion skill / F stance / 1-4 spells / M spellbook"
	set_status("M20.1 / Field Clarity. Combat HUD now identifies spells, Aether, ammunition and companion ability state.")

func spell_effect_text(s:MagicState,id:String)->String:
	var d:=MagicCatalog.spell(id)
	if d.is_empty():return "Unknown spell."
	var effect:=""
	match str(d.type):
		"projectile":effect="%.0f damage / %.0fm range"%[s.spell_damage(id),float(d.range)]
		"aoe":effect="%.0f area damage / %.1fm radius"%[s.spell_damage(id),float(d.radius)]
		"ward":effect="+%d Ward"%int(18+int(d.tier)*7)
		"heal":effect="Restore %d explorer health"%int(10+int(d.tier)*4)
		"movement":effect="Shift %.1fm forward"%float(d.range)
		_:effect=str(d.type).capitalize()
	var multiplier:=1.0
	if is_instance_valid(adventure) and adventure.has_method("_spell_multiplier"):multiplier=float(adventure.call("_spell_multiplier",d))
	var region_note:=""
	if multiplier>1.001:region_note=" / REGION +%d%%"%roundi((multiplier-1.0)*100.0)
	elif multiplier<0.999:region_note=" / REGION -%d%%"%roundi((1.0-multiplier)*100.0)
	return "%s / %s / %.0f Aether / %.1fs cooldown%s"%[effect,str(d.school),s.spell_cost(id),float(d.cooldown),region_note]

func spell_ready_text(s:MagicState,id:String)->String:
	var d:=MagicCatalog.spell(id)
	if d.is_empty():return "INVALID"
	if s.frontier<=int(d.required):return "LOCKED"
	var cooldown:=float(s.spell_cooldowns.get(id,0.0))
	if cooldown>0:return "CD %.1fs"%cooldown
	if s.aether<s.spell_cost(id):return "LOW AETHER"
	return "READY"

func open_spellbook()->void:
	var body:=_service_title("SPELLBOOK / FOUR ACTIVE SLOTS")
	var s:=adventure.fstate as MagicState
	_label(body,"Aether %d/%d / Ward %d / Magic Lv.%d. Press 1-4 to cast equipped slots; slot 1 is also click-to-attack."%[int(s.aether),int(s.max_aether()),int(s.ward_points),s.magic_level()],13,PrimalPalette.AMBER_PALE)
	var components:=s.arcane_components()
	_label(body,"Local Arcane components — Aetherglass %d / Ember Resin %d / Storm Core %d / Rift Dust %d. These are crafting materials, not spell charges."%[int(components.get("Aetherglass",0)),int(components.get("Ember Resin",0)),int(components.get("Storm Core",0)),int(components.get("Rift Dust",0))],12,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	for slot in range(4):
		var id:=s.active_spell(slot);var d:=MagicCatalog.spell(id)
		_label(body,"SLOT %d / %s / Mastery %d / %s"%[slot+1,d.name,s.mastery_rank(id),spell_ready_text(s,id)],15,MagicCatalog.school_color(d.school))
		var detail:=_label(body,spell_effect_text(s,id),12)
		detail.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	for t in range(1,11):
		if s.frontier<=(t-1)*1000:continue
		_label(body,"TIER %d"%t,17,PrimalPalette.AMBER)
		for id in MagicCatalog.spell_ids(t):
			var d:=MagicCatalog.spell(id)
			var detail:=_label(body,"%s / %s"%[d.name,spell_effect_text(s,id)],13)
			detail.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
			detail.tooltip_text=spell_effect_text(s,id)
			var row:=HBoxContainer.new();body.add_child(row)
			for slot in range(4):_button(row,"Slot %d"%(slot+1),_assign_spell.bind(slot,id))
	_button(body,"Close",func():modal.hide())

func _companion_unavailable_reason(s:SquadState)->String:
	if not adventure.companion_is_summoned():return "DISMISSED"
	if s.companion_mode!="assist":return "PASSIVE"
	var target:=adventure.player.combat_target as SquadEnemy
	if not is_instance_valid(target) or target.dead:return "SELECT TARGET"
	var cooldown:=float(s.skill_cooldowns.get(s.active_companion,0.0))
	if cooldown>0:return "COOLDOWN %.1fs"%cooldown
	if not adventure.command_available():return "UNAVAILABLE"
	return "READY"

func refresh()->void:
	super.refresh()
	if not is_instance_valid(adventure) or not is_instance_valid(guard_text):return
	var s:=adventure.fstate
	if s is MagicState and (s as MagicState).combat_class()=="magic":
		var magic:=s as MagicState
		var slots:Array[String]=[]
		for slot in range(4):
			var id:=magic.active_spell(slot);var d:=MagicCatalog.spell(id)
			slots.append("%d %s %s"%[slot+1,str(d.name),spell_ready_text(magic,id)])
		guard_text.visible=not adventure.is_riding()
		guard_text.text="MAGIC / AETHER %d/%d / WARD %d / LV.%d\n%s"%[int(magic.aether),int(magic.max_aether()),int(magic.ward_points),magic.magic_level(),"  |  ".join(PackedStringArray(slots))]
		var spell_help:Array[String]=[]
		for slot in range(4):
			var id:=magic.active_spell(slot);spell_help.append("%d. %s — %s"%[slot+1,str(MagicCatalog.spell(id).name),spell_effect_text(magic,id)])
		guard_text.tooltip_text="\n".join(PackedStringArray(spell_help))
		health_text.get_parent().get_parent().offset_bottom=182
	elif s is RangedState and (s as RangedState).combat_class()=="ranged":
		var ranged:=s as RangedState
		var weapon:=ranged.main_item()
		var ammo:=RangedCatalog.ammo_data(str(weapon.get("ammo","")))
		var count:=ranged.ammo_count()
		var state_text:="NO AMMO" if count<=0 else ("LOW" if count<=10 else "READY")
		guard_text.visible=not adventure.is_riding()
		guard_text.text="RANGED / %s / %s x%d / %s / LV.%d"%[str(weapon.get("name","Ranged weapon")),str(ammo.get("name","Ammunition")),count,state_text,ranged.ranged_level()]
		guard_text.tooltip_text="%s / %s / %.1f damage / %.0fm reach\n%s: %d held; one charge consumed per released shot."%[str(weapon.get("name","Ranged weapon")),str(weapon.get("category","Ranged")),float(weapon.get("damage",0.0)),float(weapon.get("reach",0.0)),str(ammo.get("name","Ammunition")),count]
	if s is SquadState and is_instance_valid(skill_button):
		var squad:=s as SquadState
		var info:=SquadCatalog.skill(squad.active_companion)
		skill_button.tooltip_text="%s\n%s\nStatus: %s"%[str(info.get("name","Companion skill")),str(info.get("description","")), _companion_unavailable_reason(squad)]
		if is_instance_valid(command_hint) and not str(info.get("description","")).is_empty() and squad.companion_mode=="assist":
			command_hint.text="%s / %s / %s"%[str(squad.active_profile().name),str(info.description),_companion_unavailable_reason(squad)]
