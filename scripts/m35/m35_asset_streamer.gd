extends Node
## M35 loads optional imported creature models off the main thread and keeps procedural fallbacks visible.

signal model_streamed(path: String, recipient_count: int)
signal model_stream_failed(path: String, reason: String)

var enabled := false
var requests: Dictionary = {}
var streamed_count := 0
var failed_count := 0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

func request_model(path: String, actor: ActorVisual, role: String, tint: Color) -> bool:
	if not enabled or not is_instance_valid(actor):
		return false
	if not ResourceLoader.exists(path):
		failed_count += 1
		model_stream_failed.emit(path, "Optional model is not available; the procedural fallback remains active.")
		return false
	var status := ResourceLoader.load_threaded_get_status(path)
	if status == ResourceLoader.THREAD_LOAD_LOADED:
		var loaded := ResourceLoader.load_threaded_get(path) as PackedScene
		if is_instance_valid(loaded) and actor.install_streamed_model(loaded, role, tint):
			streamed_count += 1
			return true
		failed_count += 1
		model_stream_failed.emit(path, "Optional model could not be installed; the procedural fallback remains active.")
		return false
	if not requests.has(path):
		var result := ResourceLoader.load_threaded_request(path, "PackedScene", true)
		if result != OK and result != ERR_BUSY:
			failed_count += 1
			model_stream_failed.emit(path, "Optional model could not be queued; the procedural fallback remains active.")
			return false
		requests[path] = []
	var recipients: Array = requests[path]
	recipients.append({"actor": weakref(actor), "role": role, "tint": tint})
	requests[path] = recipients
	return true

func _process(_delta: float) -> void:
	for path_value in requests.keys().duplicate():
		var path := str(path_value)
		var status := ResourceLoader.load_threaded_get_status(path)
		if status == ResourceLoader.THREAD_LOAD_IN_PROGRESS:
			continue
		var recipients: Array = requests[path]
		requests.erase(path)
		if status != ResourceLoader.THREAD_LOAD_LOADED:
			failed_count += 1
			model_stream_failed.emit(path, "Optional model failed to load; the procedural fallback remains active.")
			continue
		var packed := ResourceLoader.load_threaded_get(path) as PackedScene
		if not is_instance_valid(packed):
			failed_count += 1
			model_stream_failed.emit(path, "Optional model data was invalid; the procedural fallback remains active.")
			continue
		var applied := 0
		for recipient in recipients:
			var reference: WeakRef = recipient.get("actor")
			var actor: ActorVisual = null
			if is_instance_valid(reference):
				actor = reference.get_ref() as ActorVisual
			if is_instance_valid(actor):
				if actor.install_streamed_model(packed, str(recipient.get("role", "raptor")), recipient.get("tint", Color.WHITE)):
					applied += 1
				else:
					failed_count += 1
					model_stream_failed.emit(path, "Optional model could not be installed; the procedural fallback remains active.")
		streamed_count += applied
		model_streamed.emit(path, applied)

func pending_count() -> int:
	var count := 0
	for recipients in requests.values():
		count += (recipients as Array).size()
	return count
