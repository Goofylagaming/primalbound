extends Control
## M36's start screen chooses a local profile first and keeps every cloud change explicit.

var profile_picker: OptionButton
var profile_name: LineEdit
var username_field: LineEdit
var password_field: LineEdit
var register_toggle: CheckBox
var preview_ack: CheckBox
var status_text: Label
var cloud_panel: VBoxContainer
var cloud_actions: VBoxContainer
var cloud_history_panel: VBoxContainer
var export_dialog: FileDialog
var import_dialog: FileDialog
var busy := false
var last_remote: Dictionary = {}
var selected_local_payload: Dictionary = {}

func _ready() -> void:
	_build_ui()
	_refresh_profiles()
	_set_status("Choose a local profile to play offline. Cloud sign-in is optional and never replaces local progress automatically.")

func _build_ui() -> void:
	var background := ColorRect.new()
	background.color = Color("101916")
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(background)
	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(center)
	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(660, 0)
	panel.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	var panel_style := StyleBoxFlat.new()
	panel_style.bg_color = Color("17251f")
	panel_style.border_color = Color("77824c")
	panel_style.set_border_width_all(2)
	panel_style.set_corner_radius_all(8)
	panel_style.set_content_margin_all(22)
	panel.add_theme_stylebox_override("panel", panel_style)
	center.add_child(panel)
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(620, 610)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	panel.add_child(scroll)
	var content := VBoxContainer.new()
	content.add_theme_constant_override("separation", 12)
	content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(content)
	var title := Label.new()
	title.text = "PRIMALBOUND / M" + str(ProjectSettings.get_setting("application/config/version", "0.36.7")).trim_prefix("0.").trim_suffix(".0")
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 28)
	title.add_theme_color_override("font_color", Color("e0a13b"))
	content.add_child(title)
	var subtitle := Label.new()
	subtitle.text = "LOCAL PROFILES · ACCOUNT & SAVE RECOVERY"
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	subtitle.add_theme_font_size_override("font_size", 14)
	content.add_child(subtitle)
	content.add_child(HSeparator.new())
	_add_heading(content, "CHOOSE A LOCAL PROFILE")
	profile_picker = OptionButton.new()
	profile_picker.name = "M36ProfilePicker"
	profile_picker.custom_minimum_size.y = 38
	content.add_child(profile_picker)
	var create_row := HBoxContainer.new()
	create_row.add_theme_constant_override("separation", 8)
	content.add_child(create_row)
	profile_name = LineEdit.new()
	profile_name.placeholder_text = "New profile name"
	profile_name.max_length = 32
	profile_name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	create_row.add_child(profile_name)
	_add_button(create_row, "CREATE LOCAL", _create_profile)
	var button_row := HBoxContainer.new()
	button_row.add_theme_constant_override("separation", 8)
	content.add_child(button_row)
	_add_button(button_row, "PLAY OFFLINE", _continue_offline, true)
	_add_button(button_row, "EXPORT BACKUP", _choose_export)
	_add_button(button_row, "IMPORT BACKUP", _choose_import)
	content.add_child(HSeparator.new())
	_add_heading(content, "OPTIONAL CLOUD ACCOUNT")
	var warning := Label.new()
	warning.text = "Local saves stay on this device. Cloud storage is a preview service; keep a JSON backup and continue offline whenever you prefer."
	warning.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	warning.add_theme_color_override("font_color", Color("e4c780"))
	content.add_child(warning)
	var login_row := HBoxContainer.new()
	login_row.add_theme_constant_override("separation", 8)
	content.add_child(login_row)
	username_field = LineEdit.new()
	username_field.placeholder_text = "Username"
	username_field.max_length = 24
	username_field.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	login_row.add_child(username_field)
	password_field = LineEdit.new()
	password_field.placeholder_text = "Password (12+ characters)"
	password_field.secret = true
	password_field.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	login_row.add_child(password_field)
	register_toggle = CheckBox.new()
	register_toggle.text = "Create account"
	content.add_child(register_toggle)
	preview_ack = CheckBox.new()
	preview_ack.text = "I understand cloud storage is temporary preview storage without backups."
	preview_ack.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	preview_ack.visible = false
	content.add_child(preview_ack)
	preview_ack.toggled.connect(func(value: bool): M36CloudClient.preview_acknowledged = value)
	_add_button(content, "SIGN IN / CREATE ACCOUNT", _connect_cloud)
	cloud_panel = VBoxContainer.new()
	cloud_panel.add_theme_constant_override("separation", 8)
	cloud_panel.visible = false
	content.add_child(cloud_panel)
	cloud_actions = VBoxContainer.new()
	cloud_actions.add_theme_constant_override("separation", 7)
	cloud_panel.add_child(cloud_actions)
	cloud_history_panel = VBoxContainer.new()
	cloud_history_panel.add_theme_constant_override("separation", 6)
	cloud_history_panel.visible = false
	cloud_panel.add_child(cloud_history_panel)
	status_text = Label.new()
	status_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	status_text.custom_minimum_size.y = 36
	status_text.add_theme_color_override("font_color", Color("e5d9bc"))
	content.add_child(status_text)
	export_dialog = FileDialog.new()
	export_dialog.file_mode = FileDialog.FILE_MODE_SAVE_FILE
	export_dialog.access = FileDialog.ACCESS_FILESYSTEM
	export_dialog.add_filter("*.json ; Primalbound save backup")
	export_dialog.file_selected.connect(_export_selected)
	add_child(export_dialog)
	import_dialog = FileDialog.new()
	import_dialog.file_mode = FileDialog.FILE_MODE_OPEN_FILE
	import_dialog.access = FileDialog.ACCESS_FILESYSTEM
	import_dialog.add_filter("*.json ; Primalbound save backup")
	import_dialog.file_selected.connect(_import_selected)
	add_child(import_dialog)

func _add_heading(parent: VBoxContainer, title: String) -> void:
	var label := Label.new()
	label.text = title
	label.add_theme_font_size_override("font_size", 16)
	label.add_theme_color_override("font_color", Color("e0a13b"))
	parent.add_child(label)

func _add_button(parent: Control, title: String, action: Callable, primary: bool = false) -> Button:
	var button := Button.new()
	button.text = title
	button.custom_minimum_size.y = 38
	button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	if primary:
		button.add_theme_color_override("font_color", Color("ffe6a2"))
	parent.add_child(button)
	button.pressed.connect(action)
	return button

func _refresh_profiles() -> void:
	profile_picker.clear()
	for profile in M36Profiles.list_profiles():
		profile_picker.add_item("%s%s" % [str(profile.name), " · cloud linked" if not str(profile.get("cloud_username", "")).is_empty() else ""])
		profile_picker.set_item_metadata(profile_picker.item_count - 1, str(profile.id))
		if str(profile.id) == M36Profiles.active_profile_id:
			profile_picker.select(profile_picker.item_count - 1)

func _selected_profile_id() -> String:
	if not is_instance_valid(profile_picker) or profile_picker.item_count == 0 or profile_picker.selected < 0:
		return ""
	return str(profile_picker.get_item_metadata(profile_picker.selected))

func _create_profile() -> void:
	var created := M36Profiles.create_local_profile(profile_name.text)
	if created.is_empty():
		_set_status(M36Profiles.last_error)
		return
	profile_name.clear()
	M36Profiles.set_active(created)
	_refresh_profiles()
	_set_status("Local profile created. Existing profiles and saves are unchanged.")

func _continue_offline() -> void:
	var profile_id := _selected_profile_id()
	if profile_id.is_empty() or not M36Profiles.set_active(profile_id):
		_set_status(M36Profiles.last_error if not M36Profiles.last_error.is_empty() else "Choose a local profile first.")
		return
	_enter_world()

func _enter_world() -> void:
	var packed := load("res://scenes/m36_world.tscn") as PackedScene
	if packed == null or get_tree().change_scene_to_packed(packed) != OK:
		_set_status("The world could not be opened. Your profile was not changed.")

func _connect_cloud() -> void:
	if busy:
		return
	if username_field.text.strip_edges().is_empty() or password_field.text.length() < 12:
		_set_status("Enter your username and password. Passwords are used only for this sign-in and are not saved on this device.")
		return
	busy = true
	_set_status("Checking cloud account availability…")
	var caps := await M36CloudClient.get_capabilities()
	if caps.is_empty() or not bool(caps.get("accounts", false)) or not bool(caps.get("worldSaves", false)):
		busy = false
		_set_status(str(M36CloudClient.last_error) if not M36CloudClient.last_error.is_empty() else "This cloud service does not support M36 World saves yet. You can continue with a local profile.")
		return
	preview_ack.visible = bool(caps.get("temporaryDatabase", false))
	var auth := await M36CloudClient.sign_in(username_field.text.strip_edges(), password_field.text, register_toggle.button_pressed)
	password_field.clear()
	if not bool(auth.get("ok", false)):
		busy = false
		_set_status(str(auth.get("error", "Sign-in failed.")))
		return
	var cloud := await M36CloudClient.fetch_world_save()
	if not bool(cloud.get("ok", false)):
		busy = false
		cloud_panel.visible = true
		_set_status("Signed in as %s, but cloud saves are not available yet: %s. Your local profile remains safe." % [str(auth.username), str(cloud.get("error", "request failed"))])
		return
	last_remote = cloud
	var profile_id := _selected_profile_id()
	if profile_id.is_empty() or not M36Profiles.set_active(profile_id):
		busy = false
		_set_status("Cloud sign-in worked, but the selected local profile could not be opened.")
		return
	var store := M36Save.new()
	selected_local_payload = store.load_profile(profile_id, M36Profiles.profile_path(profile_id))
	cloud_panel.visible = true
	for child in cloud_actions.get_children():
		child.queue_free()
	var remote_payload: Variant = cloud.get("payload")
	var remote_revision := int(cloud.get("revision", 0))
	var updated := str(cloud.get("updated_at", ""))
	if remote_payload is Dictionary:
		var remote_checksum := M36Save.payload_checksum(remote_payload)
		if not selected_local_payload.is_empty() and M36Save.payload_checksum(selected_local_payload) == remote_checksum:
			M36Profiles.link_account(profile_id, M36CloudClient.user_id, M36CloudClient.username, "main")
			M36Profiles.record_cloud_revision(profile_id, remote_revision, updated, remote_checksum)
			_add_button(cloud_actions, "CONTINUE WITH MATCHING PROFILE", _continue_offline, true)
			_set_status("Cloud and local copies match at revision %d. Signed in as %s. Save locally and sync only when you choose." % [remote_revision, M36CloudClient.username])
		else:
			_add_button(cloud_actions, "OPEN CLOUD COPY AS A NEW LOCAL PROFILE", _open_cloud_copy, true)
			if not selected_local_payload.is_empty():
				_add_button(cloud_actions, "REPLACE CLOUD WITH THIS LOCAL SAVE", _upload_selected_local)
			_set_status("Cloud profile revision %d exists%s. Choose a separate local copy or explicitly replace the cloud save. The local profile will not be overwritten." % [remote_revision, " · updated " + updated if not updated.is_empty() else ""])
		if remote_revision > 1:
			_add_button(cloud_actions, "VIEW CLOUD RECOVERY HISTORY", _show_cloud_history)
	else:
		if not selected_local_payload.is_empty():
			_add_button(cloud_actions, "UPLOAD THIS LOCAL SAVE", _upload_selected_local, true)
		else:
			if _link_empty_cloud_profile(profile_id):
				_add_button(cloud_actions, "START OFFLINE WITH THIS LINKED PROFILE", _continue_offline, true)
				_set_status("Signed in as %s. This account has no campaign yet. Start offline; your first local save can be synced when you choose." % M36CloudClient.username)
			else:
				_set_status("Signed in, but this local profile could not be linked. It remains playable offline.")
	busy = false

func _link_empty_cloud_profile(profile_id: String) -> bool:
	if not M36Profiles.link_account(profile_id, M36CloudClient.user_id, M36CloudClient.username, "main"):
		return false
	return M36Profiles.record_cloud_revision(profile_id, 0, "", "")

func _show_cloud_history() -> void:
	if busy:
		return
	busy = true
	cloud_history_panel.visible = true
	for child in cloud_history_panel.get_children():
		child.queue_free()
	_add_heading(cloud_history_panel, "CLOUD RECOVERY HISTORY")
	_set_status("Loading saved cloud recovery points…")
	var result := await M36CloudClient.fetch_history()
	busy = false
	if not bool(result.get("ok", false)):
		_set_status(str(result.get("error", "Cloud recovery history is unavailable.")))
		return
	var rows: Variant = result.get("data", {}).get("history", [])
	if not rows is Array or rows.is_empty():
		_set_status("There are no earlier cloud recovery points yet.")
		return
	for row in rows:
		if row is Dictionary and int(row.get("revision", 0)) > 0:
			var revision := int(row.revision)
			var label := Label.new()
			label.text = "Revision %d · %s" % [revision, str(row.get("savedAt", ""))]
			label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			cloud_history_panel.add_child(label)
			_add_button(cloud_history_panel, "OPEN REVISION %d AS A NEW LOCAL PROFILE" % revision, func(): _open_cloud_history_revision(revision))
	_add_button(cloud_history_panel, "HIDE RECOVERY HISTORY", func(): cloud_history_panel.visible = false)
	_set_status("Each recovery point opens in a new local profile. Your current local save and cloud head remain unchanged.")

func _open_cloud_history_revision(revision: int) -> void:
	if busy:
		return
	busy = true
	_set_status("Validating cloud revision %d…" % revision)
	var response := await M36CloudClient.fetch_history_revision(revision)
	busy = false
	if not bool(response.get("ok", false)):
		_set_status(str(response.get("error", "That recovery point could not be read.")))
		return
	var data: Dictionary = response.get("data", {})
	var raw: Variant = data.get("payloadJson")
	var parsed := JSON.new()
	if not raw is String or parsed.parse(str(raw)) != OK or not parsed.data is Dictionary:
		_set_status("That cloud recovery point could not be read; no local profile was created.")
		return
	var payload: Dictionary = parsed.data
	if not M33Save.valid(payload) or str(data.get("checksum", "")) != M36Save.payload_checksum(payload):
		_set_status("That cloud recovery point failed validation; no local profile was created.")
		return
	var name := _unique_profile_name("Cloud Recovery %d" % revision)
	if name.is_empty():
		_set_status("No free local profile slot is available for this recovery point.")
		return
	var created := M36Profiles.create_profile_from_payload(name, payload)
	if created.is_empty():
		_set_status(M36Profiles.last_error)
		return
	M36Profiles.set_active(created)
	_refresh_profiles()
	_set_status("Cloud revision copied to a new local profile. Existing local and cloud saves are unchanged.")
	_enter_world()

func _unique_profile_name(base: String) -> String:
	var existing: Dictionary = {}
	for profile in M36Profiles.list_profiles():
		existing[str(profile.get("name", "")).to_lower()] = true
	if not existing.has(base.to_lower()):
		return base
	for suffix in range(2, 100):
		var candidate := "%s (%d)" % [base, suffix]
		if candidate.length() > 32:
			candidate = "Cloud Recovery %d (%d)" % [suffix, suffix]
		if not existing.has(candidate.to_lower()):
			return candidate
	return ""

func _open_cloud_copy() -> void:
	var payload: Variant = last_remote.get("payload")
	if not payload is Dictionary or not M33Save.valid(payload):
		_set_status("The cloud copy failed validation; it was not imported.")
		return
	var profile_name_text := "Cloud - " + M36CloudClient.username.substr(0, 24)
	profile_name_text = _unique_profile_name(profile_name_text)
	if profile_name_text.is_empty():
		_set_status("No free local profile slot is available for the cloud copy.")
		return
	var created := M36Profiles.create_profile_from_payload(profile_name_text, payload, M36CloudClient.user_id, M36CloudClient.username, int(last_remote.get("revision", 0)), str(last_remote.get("updated_at", "")))
	if created.is_empty():
		_set_status(M36Profiles.last_error)
		return
	if not M36Profiles.set_active(created):
		_set_status("Cloud copy was saved as a separate profile, but it could not be selected: " + M36Profiles.last_error)
		return
	_refresh_profiles()
	_set_status("Cloud campaign copied to a new local profile. Your previous profile remains unchanged.")
	_enter_world()

func _upload_selected_local() -> void:
	if busy:
		return
	if bool(M36CloudClient.capabilities.get("temporaryDatabase", false)) and not preview_ack.button_pressed:
		_set_status("Check the preview storage acknowledgement before uploading. Keep a JSON backup; this cloud database is temporary and has no backups.")
		return
	if selected_local_payload.is_empty():
		_set_status("The selected profile has no valid campaign save to upload.")
		return
	busy = true
	var result := await M36CloudClient.upload_world_save(selected_local_payload, int(last_remote.get("revision", 0)))
	busy = false
	if not bool(result.get("ok", false)):
		_set_status("Cloud upload was not applied: %s. Local progress is unchanged." % str(result.get("error", "request failed")))
		return
	var profile_id := _selected_profile_id()
	M36Profiles.link_account(profile_id, M36CloudClient.user_id, M36CloudClient.username, "main")
	M36Profiles.record_cloud_revision(profile_id, int(result.revision), str(result.get("updated_at", "")), str(result.get("checksum", "")))
	_set_status("Cloud save updated to revision %d. Your local save remains on this device as well." % int(result.revision))
	_add_button(cloud_actions, "CONTINUE WITH THIS PROFILE", _continue_offline, true)

func _choose_export() -> void:
	var profile_id := _selected_profile_id()
	if profile_id.is_empty():
		_set_status("Choose a profile to export.")
		return
	export_dialog.current_file = "Primalbound-%s-M36-backup.json" % str(M36Profiles.active_profile().get("name", "profile")).validate_filename()
	export_dialog.popup_centered_ratio(0.75)

func _export_selected(path: String) -> void:
	var profile_id := _selected_profile_id()
	var store := M36Save.new()
	if store.export_profile(profile_id, M36Profiles.profile_path(profile_id), path):
		_set_status("A verified local backup was exported. Keep it somewhere separate from the game folder.")
	else:
		_set_status(store.last_error)

func _choose_import() -> void:
	import_dialog.popup_centered_ratio(0.75)

func _import_selected(path: String) -> void:
	var store := M36Save.new()
	var envelope: Dictionary = store.import_profile(path)
	if envelope.is_empty():
		_set_status(store.last_error)
		return
	var created := M36Profiles.create_profile_from_payload("Imported Backup", envelope.payload)
	if created.is_empty():
		_set_status(M36Profiles.last_error)
		return
	M36Profiles.set_active(created)
	_refresh_profiles()
	_set_status("Backup validated and imported into a new local profile. Existing profiles were not changed.")

func _set_status(message: String) -> void:
	if is_instance_valid(status_text):
		status_text.text = message
