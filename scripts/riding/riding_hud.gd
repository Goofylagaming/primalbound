class_name RidingHUD
extends SquadHUD
var mount_prompt: Button
var saddle_button: Button
var ride_button: Button
var detach_button: Button

func setup(world: Node) -> void:
	super.setup(world)
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="M8 / THE BONDED HUNT": label.text="M9.1 / SADDLED TRAILS"
	reset_confirm.title="Start a new M9 expedition?"
	reset_confirm.dialog_text="Reset M9 only? The previous valid M9 save is backed up. Older milestones remain unchanged."
	import_confirm.title="Import your M8 expedition?"
	import_confirm.dialog_text="Replace this M9 expedition with a copy of M8? Equipment, companions and cooldowns are retained. One starter saddle is added. M8 stays unchanged; the previous valid M9 checkpoint is backed up."
	for connection in import_confirm.confirmed.get_connections(): import_confirm.confirmed.disconnect(connection.callable)
	import_confirm.confirmed.connect(func():
		get_tree().paused=false;pause_panel.hide();adventure.import_m8()
	)
	for button in pause_panel.find_children("*","Button",true,false):
		if button.text=="Import M7 progress...": button.text="Import M8 progress..."
	target_text.text="%s move / %s companion / %s skill" % [M31Controls.movement_hint(),M31Controls.key_label("interact"),M31Controls.key_label("companion_skill")]
	mount_prompt=_button(root_control,"",_interact_companion)
	mount_prompt.anchor_left=0.5;mount_prompt.anchor_right=0.5
	mount_prompt.anchor_top=1;mount_prompt.anchor_bottom=1
	mount_prompt.offset_left=-260;mount_prompt.offset_right=260
	mount_prompt.offset_top=-270;mount_prompt.offset_bottom=-231
	mount_prompt.focus_mode=Control.FOCUS_NONE
	for panel in [modal,atlas_panel,gear_panel,pause_panel]: root_control.move_child(panel,root_control.get_child_count()-1)
	set_status("Move with %s or click. Approach your companion and press %s. Attach the free Trail Saddle, then Ride. %s changes Assist/Passive." % [M31Controls.movement_hint(),M31Controls.key_label("interact"),M31Controls.key_label("companion_stance")])
	refresh()

func _interact_companion() -> void:
	if adventure.companion_menu_open:
		adventure.close_companion_menu();return
	adventure.request_mount_action("dismount" if adventure.is_riding() else "menu")

func open_companion_menu() -> void:
	var s:=adventure.fstate as RidingState
	var name_text:=str(s.active_profile().name)
	var has_saddle:=s.saddled_companions.has(s.active_companion)
	var body:=_service_title("%s / COMPANION" % name_text.to_upper())
	var info:=_label(body,"Trail Saddle: %s   /   Spare saddles: %d\nTravel speed: %.1f m/s   /   Stance: %s" % ["ATTACHED" if has_saddle else "NOT FITTED",s.loose_saddles,adventure.companion.ride_speed,s.companion_mode.to_upper()],16)
	info.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	saddle_button=_button(body,"Attach Trail Saddle",func(): adventure.request_mount_action("attach"))
	saddle_button.disabled=has_saddle or s.loose_saddles<1
	ride_button=_button(body,"Ride %s" % name_text,func(): adventure.request_mount_action("ride"))
	ride_button.disabled=not has_saddle or adventure.in_dungeon
	detach_button=_button(body,"Remove saddle / return to tack bag",func(): adventure.request_mount_action("detach"))
	detach_button.disabled=not has_saddle
	_button(body,"Switch to %s" % ("Passive" if s.companion_mode=="assist" else "Assist"),func(): adventure.request_mount_action("stance"))
	var note:=_label(body,"One starter saddle is included. Spare saddles cost 60 coins at town outfitters (three total maximum).\n\nMounts are for outdoor travel. %s or click to ride; press %s to dismount onto clear ground. Dismount before fighting, gathering or using services. You still take damage while riding.\n\nTravelling between maps or reloading returns you safely on foot, with your saddle still attached." % [M31Controls.movement_hint(),M31Controls.key_label("interact")],14,PrimalPalette.AMBER_PALE)
	note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	note.custom_minimum_size.x=570

func open_upgrades() -> void:
	super.open_upgrades()
	var body: Node=modal_content
	var button:=_button(body,"Buy spare Trail Saddle / 60 coins",func(): adventure.request_mount_action("buy"))
	modal_content.move_child(button,2)
	button.tooltip_text="One free starter saddle; maximum three total. Attach saddles through %s beside your companion." % M31Controls.key_label("interact")

func refresh() -> void:
	super.refresh()
	if not is_instance_valid(mount_prompt) or not is_instance_valid(adventure) or not adventure.fstate is RidingState: return
	var s:=adventure.fstate as RidingState
	var mounted: bool=adventure.is_riding()
	var overlay:=modal.visible or atlas_panel.visible or gear_panel.visible or pause_panel.visible or get_tree().paused
	var near: bool=adventure._near_companion()
	mount_prompt.visible=not overlay and (mounted or (near and not adventure.in_combat()))
	var interact_key:=M31Controls.key_label("interact")
	var stance_key:=M31Controls.key_label("companion_stance")
	var skill_key:=M31Controls.key_label("companion_skill")
	var movement_keys:="%s/%s/%s/%s" % [M31Controls.key_label("move_forward"),M31Controls.key_label("move_left"),M31Controls.key_label("move_back"),M31Controls.key_label("move_right")]
	mount_prompt.text="[%s] Dismount %s" % [interact_key,str(s.active_profile().name)] if mounted else "[%s] Interact with %s / Saddle & Ride" % [interact_key,str(s.active_profile().name)]
	var companion:=adventure.companion as RidingCompanion
	if is_instance_valid(companion.interaction_label):
		companion.interaction_label.text="[%s] %s / Companion" % [interact_key,companion.display_name]
		companion.interaction_label.visible=near and not overlay and not mounted and not adventure.in_combat()
	stance_button.text="%s [%s]" % ["ASSIST" if s.companion_mode=="assist" else "PASSIVE",M31Controls.key_label("companion_stance")]
	guard_bar.visible=not mounted
	if mounted:
		guard_text.text="RIDING / %.1f m/s / %s TO DISMOUNT" % [companion.ride_speed,interact_key]
		command_panel.hide()
	mount_prompt.offset_top=-174 if mounted else -270
	mount_prompt.offset_bottom=-135 if mounted else -231
	if mounted:
		command_hint.text="RIDING %s / %s movement or click / %s: dismount / dismount before combat and services" % [companion.display_name,movement_keys,interact_key]
		skill_button.text="DISMOUNT TO USE SKILL [%s]" % skill_key
	elif s.companion_mode=="passive": command_hint.text="PASSIVE: companion follows without attacking. Press %s to restore Assist." % stance_key
	if is_instance_valid(companion_roster_text):
		companion_roster_text.text=companion_roster_text.text.replace("F: Assist", "%s: Assist" % stance_key)
		companion_roster_text.text+="\nMOUNTS\n%s: interact nearby / dismount.\nSpare saddles: %d\nSaddled companions: %d\n" % [interact_key,s.loose_saddles,s.saddled_companions.size()]

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		var code: int=event.physical_keycode if event.physical_keycode!=0 else event.keycode
		if M31Controls.matches_event(event,"interact"):
			_interact_companion();get_viewport().set_input_as_handled();return
		if M31Controls.matches_event(event,"companion_stance"):
			if adventure.command_available(): _toggle_stance()
			get_viewport().set_input_as_handled();return
	super._unhandled_input(event)

func toggle_gear() -> void:
	if adventure.is_riding(): set_status("Press %s to dismount before changing equipment." % M31Controls.key_label("interact"));return
	super.toggle_gear()
