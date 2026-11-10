class_name M36HUD
extends "res://scripts/shared_core/world_hud.gd"
## M36 adds account status, safe cloud sync and recoverable local profiles to the pause menu.

var recovery_export_dialog: FileDialog
var recovery_import_dialog: FileDialog
var _shared_escape_panel: bool = false

func setup(world: Node) -> void:
	super.setup(world)
	for label in root_control.find_children("*", "Label", true, false):
		if label.text == "PRIMALBOUND / M35":
			label.text = "PRIMALBOUND / M36"
	_button(pause_menu, "ACCOUNT & SAVE RECOVERY", open_account_recovery)
	_create_recovery_dialogs()
	if not get_viewport().size_changed.is_connected(_layout_shared_panel):
		get_viewport().size_changed.connect(_layout_shared_panel)
	set_status("M36 / local profiles, optional cloud saves and recovery history.")

func _default_welcome_status() -> String:
	return "Ready to explore. Open the Journal for routes and services."

func _service_title(title: String) -> VBoxContainer:
	var body: VBoxContainer = super._service_title(title)
	_shared_escape_panel = title in ["WEB / WORLD CREATURE REFERENCE", "COMPANION / NEXT MILESTONE PLAN", "REVIEW / REACH NEXT MILESTONE"]
	if _shared_escape_panel or title == "EXPLORER FIELD GUIDE / SPECIES CODEX":
		var scroll := body.get_parent() as ScrollContainer
		if scroll != null:
			scroll.follow_focus = true
		call_deferred("_finish_shared_scrolling", body)
	return body

func _layout_shared_panel() -> void:
	if not _shared_escape_panel or not is_instance_valid(modal) or not modal.visible:
		return
	# Shared screens use responsive content, not inherited fixed desktop widths.
	if is_instance_valid(shared_body):
		shared_body.custom_minimum_size.x = 0.0
		var outer_scroll := shared_body.get_parent() as ScrollContainer
		if outer_scroll != null:
			outer_scroll.custom_minimum_size.x = 0.0
	# Intrinsic widths from inherited title/status labels must not enlarge the
	# PanelContainer beyond its requested bounds. New-panel text wraps instead.
	for node in modal.find_children("*", "Label", true, false):
		var label := node as Label
		label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		label.custom_minimum_size.x = 0.0
		label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var viewport_size: Vector2 = get_viewport().get_visible_rect().size
	var width: float = maxf(1.0, minf(720.0, viewport_size.x - 24.0))
	var height: float = maxf(1.0, minf(510.0, viewport_size.y - 24.0))
	modal.custom_minimum_size = Vector2.ZERO
	modal.offset_left = -width * 0.5
	modal.offset_right = width * 0.5
	modal.offset_top = -height * 0.5
	modal.offset_bottom = height * 0.5

func _finish_shared_scrolling(body: VBoxContainer) -> void:
	if not is_instance_valid(body) or body != shared_body or not modal.visible:
		return
	_layout_shared_panel()
	for scroll in body.find_children("*", "ScrollContainer", true, false):
		(scroll as ScrollContainer).follow_focus = true
	for child in body.find_children("*", "Control", true, false):
		var control := child as Control
		if control.focus_mode == Control.FOCUS_NONE:
			continue
		var callback: Callable = _shared_control_focused.bind(control)
		if not control.focus_entered.is_connected(callback):
			control.focus_entered.connect(callback)
	if shared_screen == "catalogue" and is_instance_valid(shared_catalogue_search):
		if not shared_catalogue_search.gui_input.is_connected(_shared_search_input):
			shared_catalogue_search.gui_input.connect(_shared_search_input)

func _shared_control_focused(control: Control) -> void:
	call_deferred("_scroll_shared_control", control)

func _scroll_shared_control(control: Control) -> void:
	if not is_instance_valid(control) or not control.has_focus() or not modal.visible or not modal.is_ancestor_of(control):
		return
	var ancestor: Node = control.get_parent()
	while ancestor != null and ancestor != modal:
		if ancestor is ScrollContainer:
			(ancestor as ScrollContainer).ensure_control_visible(control)
		ancestor = ancestor.get_parent()

func _shared_search_input(event: InputEvent) -> void:
	# LineEdit consumes Escape before inherited unhandled-input menu logic.
	if shared_screen != "catalogue" or not modal.visible:
		return
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		shared_catalogue_search.accept_event()
		_close_modal_to_pause()

func _unhandled_input(event: InputEvent) -> void:
	# New service screens return to their entry context, not a new pause state.
	if _shared_escape_panel and is_instance_valid(modal) and modal.visible and event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		_close_modal_to_pause()
		return
	super._unhandled_input(event)

func open_account_recovery() -> void:
	var body := _service_title("ACCOUNT & SAVE RECOVERY")
	modal.offset_left = -340
	modal.offset_top = -255
	modal.offset_right = 340
	modal.offset_bottom = 255
	var profile := M36Profiles.active_profile()
	var cloud_name := str(profile.get("cloud_username", ""))
	var cloud_text := "not linked"
	if not cloud_name.is_empty():
		cloud_text = "%s · revision %d" % [cloud_name, int(profile.get("cloud_revision", 0))]
	_label(body, "LOCAL PROFILE / %s\nCLOUD / %s" % [str(profile.get("name", "Unknown")), cloud_text], 13, PrimalPalette.AMBER_PALE)
	_label(body, "Local saves are the playable copy. Sync checks the server revision first and stops if another device changed the cloud save.", 11).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if M36CloudClient.is_signed_in():
		_button(body, "SYNC LOCAL SAVE TO CLOUD", _sync_cloud)
		_button(body, "SIGN OUT OF CLOUD", _logout_cloud)
	else:
		_label(body, "Cloud is signed out. Connect from the profile screen before using cloud sync.", 11, Color("e4c780")).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var actions := HBoxContainer.new()
	actions.add_theme_constant_override("separation", 8)
	body.add_child(actions)
	_button(actions, "EXPORT JSON BACKUP", _choose_recovery_export)
	_button(actions, "IMPORT AS NEW PROFILE", _choose_recovery_import)
	_label(body, "LOCAL RECOVERY POINTS", 13, PrimalPalette.AMBER)
	var store := adventure.frontier_store as M36Save
	var entries := store.history(adventure.m36_profile_id(), adventure.m36_profile_path())
	if entries.is_empty():
		_label(body, "No local history yet. Each later save will retain up to ten earlier valid copies.", 11)
	else:
		var scroll := ScrollContainer.new()
		scroll.custom_minimum_size = Vector2(0, 160)
		scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		body.add_child(scroll)
		var list := VBoxContainer.new()
		list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		scroll.add_child(list)
		for entry in entries:
			var item := entry.duplicate(true)
			_button(list, "RESTORE LOCAL REVISION %d · %s" % [int(item.revision), str(item.updated_at)], func(): _restore_local_history(item))
	_button(body, "CLOSE", _close_modal_to_pause)

func _sync_cloud() -> void:
	var result := await (adventure as M36World).sync_cloud_profile()
	set_status(str(result.get("reason", "Cloud sync finished.")))
	open_account_recovery()

func _logout_cloud() -> void:
	await M36CloudClient.logout()
	set_status("Signed out. The local profile and cloud save were left unchanged.")
	open_account_recovery()

func _restore_local_history(entry: Dictionary) -> void:
	var world := adventure as M36World
	if not world.save_progress(false):
		set_status("Save locally first. Recovery is unavailable during combat, travel, or a blocked save.")
		return
	var store := world.m36_save()
	if not store.restore_history(world.m36_profile_id(), world.m36_profile_path(), str(entry.get("path", ""))):
		set_status(store.last_error)
		return
	world.load_progress(true)
	set_status("Recovery point restored. Your previous local save is retained in history.")
	open_account_recovery()

func _create_recovery_dialogs() -> void:
	recovery_export_dialog = FileDialog.new()
	recovery_export_dialog.file_mode = FileDialog.FILE_MODE_SAVE_FILE
	recovery_export_dialog.access = FileDialog.ACCESS_FILESYSTEM
	recovery_export_dialog.add_filter("*.json ; Primalbound save backup")
	recovery_export_dialog.file_selected.connect(_export_recovery_selected)
	root_control.add_child(recovery_export_dialog)
	recovery_import_dialog = FileDialog.new()
	recovery_import_dialog.file_mode = FileDialog.FILE_MODE_OPEN_FILE
	recovery_import_dialog.access = FileDialog.ACCESS_FILESYSTEM
	recovery_import_dialog.add_filter("*.json ; Primalbound save backup")
	recovery_import_dialog.file_selected.connect(_import_recovery_selected)
	root_control.add_child(recovery_import_dialog)

func _choose_recovery_export() -> void:
	recovery_export_dialog.current_file = "Primalbound-M36-backup.json"
	recovery_export_dialog.popup_centered_ratio(0.75)

func _export_recovery_selected(path: String) -> void:
	var world := adventure as M36World
	var store := world.m36_save()
	if store.export_profile(world.m36_profile_id(), world.m36_profile_path(), path):
		set_status("Verified JSON backup exported.")
	else:
		set_status(store.last_error)

func _choose_recovery_import() -> void:
	recovery_import_dialog.popup_centered_ratio(0.75)

func _import_recovery_selected(path: String) -> void:
	var store := M36Save.new()
	var imported := store.import_profile(path)
	if imported.is_empty():
		set_status(store.last_error)
		return
	var profile_id := M36Profiles.create_profile_from_payload("Imported Backup", imported.payload)
	if profile_id.is_empty():
		set_status(M36Profiles.last_error)
		return
	set_status("Backup validated as a new local profile. Your active profile was not changed.")
