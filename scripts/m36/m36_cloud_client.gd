extends Node
## M36 cloud access is explicit, session-only, and isolated from the Web save API.

const API_BASE := "https://primalbound-cloud-preview.onrender.com"
const API_ORIGIN := "https://primalbound-cloud-preview.onrender.com"
const SESSION_COOKIE := "__Host-primalbound_session"
const MAX_WORLD_SAVE_BYTES := 20971520

var session_token := ""
var user_id := ""
var username := ""
var capabilities: Dictionary = {}
var preview_acknowledged := false
var last_error := ""

func is_signed_in() -> bool:
	return not session_token.is_empty() and not user_id.is_empty()

func get_capabilities() -> Dictionary:
	var result := await _request("/api/capabilities", HTTPClient.METHOD_GET)
	if not bool(result.get("ok", false)):
		capabilities = {}
		last_error = str(result.get("error", "Cloud account status could not be checked."))
		return {}
	capabilities = result.data
	return capabilities.duplicate(true)

func sign_in(display_name: String, password: String, register_account: bool = false) -> Dictionary:
	last_error = ""
	if display_name.strip_edges().is_empty() or password.length() < 12 or password.length() > 128:
		last_error = "Enter a valid username and a password of at least 12 characters."
		return {"ok": false, "error": last_error}
	var path := "/api/auth/register" if register_account else "/api/auth/login"
	var result := await _request(path, HTTPClient.METHOD_POST, {"username": display_name.strip_edges(), "password": password})
	if not bool(result.get("ok", false)):
		last_error = str(result.get("error", "Cloud sign-in failed."))
		return {"ok": false, "error": last_error}
	var user: Dictionary = result.data.get("user", {})
	if user.is_empty() or user.get("id", "").is_empty() or user.get("username", "").is_empty() or session_token.is_empty():
		last_error = "The account service did not return a complete session."
		clear_session()
		return {"ok": false, "error": last_error}
	user_id = str(user.id)
	username = str(user.username)
	return {"ok": true, "user_id": user_id, "username": username, "new_account": bool(result.data.get("newAccount", false))}

func fetch_world_save() -> Dictionary:
	if not is_signed_in():
		return {"ok": false, "error": "Sign in before reading a cloud save."}
	var result := await _request("/api/world-save", HTTPClient.METHOD_GET)
	if not bool(result.get("ok", false)):
		return result
	return decode_world_save(result.data)

func decode_world_save(data: Dictionary) -> Dictionary:
	var payload: Variant = data.get("data")
	var raw_payload: Variant = data.get("payloadJson")
	if raw_payload == null:
		if int(data.get("revision", 0)) != 0:
			return {"ok": false, "error": "The cloud account returned an incomplete campaign record."}
		payload = null
	elif raw_payload is String and not raw_payload.is_empty():
		var parsed := JSON.new()
		var parse_error := parsed.parse(raw_payload)
		if parse_error != OK or not parsed.data is Dictionary:
			return {"ok": false, "error": "The cloud account returned unreadable campaign data."}
		payload = parsed.data
		if str(data.get("checksum", "")) not in [M36Save.payload_checksum(payload), M36Save.legacy_payload_checksum(payload)]:
			return {"ok": false, "error": "The cloud campaign checksum did not match; it was not loaded."}
	else:
		return {"ok": false, "error": "The cloud account returned an invalid save record."}
	if not payload is Dictionary and payload != null:
		return {"ok": false, "error": "The cloud account returned an invalid save record."}
	if payload is Dictionary and not M33Save.valid(payload):
		return {"ok": false, "error": "The cloud campaign failed local validation; it was not loaded."}
	return {"ok": true, "payload": payload, "revision": int(data.get("revision", 0)), "updated_at": str(data.get("updatedAt", "")), "checksum": str(data.get("checksum", M36Save.payload_checksum(payload) if payload is Dictionary else ""))}

func upload_world_save(payload: Dictionary, expected_revision: int) -> Dictionary:
	if not is_signed_in():
		return {"ok": false, "error": "Sign in before uploading a cloud save."}
	if not preview_acknowledged:
		return {"ok": false, "error": "Review and acknowledge the preview storage warning before uploading."}
	if not M33Save.valid(payload):
		return {"ok": false, "error": "The local campaign failed validation; no cloud data was sent."}
	var raw := M36Save.payload_json(payload)
	if raw.to_utf8_buffer().size() > MAX_WORLD_SAVE_BYTES:
		return {"ok": false, "error": "This save is larger than the 20 MiB cloud limit."}
	var result := await _request("/api/world-save", HTTPClient.METHOD_PUT, {"revision": expected_revision, "payloadJson": raw, "checksum": M36Save.payload_checksum(payload)})
	if bool(result.get("ok", false)):
		return {"ok": true, "revision": int(result.data.get("revision", 0)), "updated_at": str(result.data.get("updatedAt", "")), "checksum": M36Save.payload_checksum(payload)}
	return result

func fetch_history() -> Dictionary:
	if not is_signed_in():
		return {"ok": false, "error": "Sign in before viewing cloud recovery history."}
	return await _request("/api/world-save/history", HTTPClient.METHOD_GET)

func fetch_history_revision(revision: int) -> Dictionary:
	if not is_signed_in() or revision < 1:
		return {"ok": false, "error": "Choose a valid cloud recovery point after signing in."}
	return await _request("/api/world-save/history?revision=%d" % revision, HTTPClient.METHOD_GET)

func restore_cloud_save(expected_revision: int, restore_revision: int) -> Dictionary:
	if not is_signed_in() or not preview_acknowledged:
		return {"ok": false, "error": "Sign in and review the preview warning before restoring a cloud backup."}
	var result := await _request("/api/world-save/restore", HTTPClient.METHOD_POST, {"revision": expected_revision, "restoreRevision": restore_revision})
	if not bool(result.get("ok", false)):
		return result
	if not result.data.get("data") is Dictionary or not M33Save.valid(result.data.data):
		return {"ok": false, "error": "The restored cloud save failed validation and was not applied locally."}
	if str(result.data.get("checksum", "")) not in [M36Save.payload_checksum(result.data.data), M36Save.legacy_payload_checksum(result.data.data)]:
		return {"ok": false, "error": "The restored cloud save checksum did not match; it was not applied locally."}
	return {"ok": true, "payload": result.data.data, "revision": int(result.data.get("revision", 0)), "updated_at": str(result.data.get("updatedAt", "")), "checksum": M36Save.payload_checksum(result.data.data)}

func logout() -> void:
	if is_signed_in():
		await _request("/api/auth/logout", HTTPClient.METHOD_POST, {})
	clear_session()

func clear_session() -> void:
	session_token = ""
	user_id = ""
	username = ""

func _request(path: String, method: int, body: Dictionary = {}) -> Dictionary:
	var request_node := HTTPRequest.new()
	request_node.timeout = 20.0
	request_node.max_redirects = 2
	add_child(request_node)
	var headers := PackedStringArray(["Origin: " + API_ORIGIN])
	if method != HTTPClient.METHOD_GET:
		headers.append("Content-Type: application/json")
	if not session_token.is_empty():
		headers.append("Cookie: " + SESSION_COOKIE + "=" + session_token)
	var request_body := "" if method == HTTPClient.METHOD_GET else JSON.stringify(body)
	var start_error := request_node.request(API_BASE + path, headers, method, request_body)
	if start_error != OK:
		request_node.queue_free()
		return {"ok": false, "error": "The cloud request could not be started."}
	var response: Array = await request_node.request_completed
	request_node.queue_free()
	var response_code := int(response[1])
	var response_headers: PackedStringArray = response[2]
	for header in response_headers:
		var line := str(header)
		if line.to_lower().begins_with("set-cookie:"):
			var cookie := line.substr(line.find(":") + 1).strip_edges().split(";", false, 1)[0]
			if cookie.begins_with(SESSION_COOKIE + "="):
				session_token = cookie.substr((SESSION_COOKIE + "=").length())
	var raw: PackedByteArray = response[3]
	var parsed := JSON.new()
	var parse_error := parsed.parse(raw.get_string_from_utf8())
	if parse_error != OK or not parsed.data is Dictionary:
		return {"ok": false, "status": response_code, "error": "The cloud service returned an unreadable response."}
	var data: Dictionary = parsed.data
	if response_code < 200 or response_code >= 300:
		return {"ok": false, "status": response_code, "error": str(data.get("error", "Cloud request failed.")), "data": data}
	return {"ok": true, "status": response_code, "data": data}
