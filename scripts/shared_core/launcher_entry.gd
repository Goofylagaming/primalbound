extends CanvasLayer
## SC01 launcher-only reference panel. Closing it never changes game/save state.
@export var start_open: bool = false
const Catalog = preload("res://scripts/shared_core/catalog.gd")
var entry_button: Button
var overlay: CanvasLayer
var search: LineEdit
var item_list: ItemList
var details: RichTextLabel
var count_label: Label
var _catalog: Dictionary = {}
var _visible_entries: Array = []

func _ready() -> void:
	entry_button = Button.new()
	entry_button.name = "SharedCoreButton"
	entry_button.text = "WEB CREATURE CATALOGUE"
	entry_button.tooltip_text = "Read-only SC01 preview. No progression or rewards are transferred."
	entry_button.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	entry_button.offset_left = -280
	entry_button.offset_right = -20
	entry_button.offset_top = 18
	entry_button.offset_bottom = 58
	entry_button.pressed.connect(open_catalog)
	add_child(entry_button)
	set_process_input(false)
	if start_open:
		call_deferred("open_catalog")

func open_catalog() -> void:
	if is_instance_valid(overlay):
		return
	entry_button.hide()
	overlay = CanvasLayer.new()
	overlay.layer = 50
	add_child(overlay)
	var shade := ColorRect.new()
	shade.color = Color(0.04, 0.06, 0.08, 1.0)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	overlay.add_child(shade)
	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + side, 24)
	overlay.add_child(margin)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 12)
	margin.add_child(box)
	var heading := Label.new()
	heading.text = "WEB -> WORLD / SHARED CREATURE CATALOGUE"
	heading.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	heading.add_theme_font_size_override("font_size", 24)
	box.add_child(heading)
	var notice := Label.new()
	notice.text = "Reference preview only. Web roles and abilities are descriptions, not active World abilities.\nBase roster only: expanded species and hybrids are not included. Saves, stats and unlocks remain separate."
	notice.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(notice)
	var loaded: Dictionary = Catalog.load_catalog()
	count_label = Label.new()
	count_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(count_label)
	if loaded.ok:
		_catalog = loaded.catalog
		var provenance := Label.new()
		provenance.text = "SC01 | Content %s | Schema %s | Web source %s" % [_catalog.content_version, _catalog.schema_version, str(_catalog.source.commit).substr(0, 12)]
		provenance.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		box.add_child(provenance)
		search = LineEdit.new()
		search.placeholder_text = "Search species, name, diet, role or ability..."
		search.text_changed.connect(_refresh_list)
		box.add_child(search)
		var split := HBoxContainer.new()
		split.size_flags_vertical = Control.SIZE_EXPAND_FILL
		split.add_theme_constant_override("separation", 16)
		box.add_child(split)
		item_list = ItemList.new()
		item_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		item_list.size_flags_stretch_ratio = 0.45
		item_list.item_selected.connect(_select_entry)
		split.add_child(item_list)
		details = RichTextLabel.new()
		details.bbcode_enabled = false
		details.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		details.selection_enabled = true
		split.add_child(details)
		_refresh_list("")
		search.grab_focus()
	else:
		count_label.text = "Catalogue unavailable: " + str(loaded.error) + "\nYou can close this panel and play normally."
	var close := Button.new()
	close.text = "CLOSE / ESC"
	close.pressed.connect(close_catalog)
	box.add_child(close)
	set_process_input(true)

func _refresh_list(query: String) -> void:
	_visible_entries = Catalog.entries(_catalog, query)
	item_list.clear()
	for entry in _visible_entries:
		item_list.add_item("%s / %s" % [entry.species, entry.name])
	count_label.text = "%s of %s base creatures" % [_visible_entries.size(), _catalog.creatures.size()]
	if _visible_entries.is_empty():
		details.text = "No matching creatures. Try another name, role or ability."
	else:
		item_list.select(0)
		_select_entry(0)

func _select_entry(index: int) -> void:
	if index < 0 or index >= _visible_entries.size():
		return
	var entry: Dictionary = _visible_entries[index]
	details.text = "%s\n%s\n\nShared ID: %s\nDiet: %s\nWeb role: %s\nWeb rarity: %s\nWeb ability: %s\nAbility key: %s\n\nWorld status: reference only. This entry does not grant a creature, ability, unlock or reward." % [entry.species, entry.name, entry.id, entry.diet, entry.role, entry.rarity, entry.ability, entry.skill]

func close_catalog() -> void:
	set_process_input(false)
	if is_instance_valid(overlay):
		remove_child(overlay)
		overlay.queue_free()
	overlay = null
	_catalog.clear()
	_visible_entries.clear()
	entry_button.show()
	entry_button.grab_focus()

func _input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		close_catalog()
