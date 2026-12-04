class_name CameraController
extends Node3D

@export var min_zoom := 7.0
@export var max_zoom := 18.0
@export var zoom_step := 1.25
@export var follow_smoothing := 8.0
@export var rotation_sensitivity := 0.007
@export var focus_height := 1.25

var target: Node3D
var _pitch_pivot: Node3D
var _camera: Camera3D
var _zoom := 14.0
var _yaw := deg_to_rad(-38.0)
var _pitch := deg_to_rad(-44.0)
var _rotating := false
var _shake_remaining := 0.0
var _shake_power := 0.0
var _camera_base_position := Vector3.ZERO

func _ready() -> void:
	name = "WorldCamera"
	add_to_group("camera_controller")
	_pitch_pivot = Node3D.new()
	_pitch_pivot.name = "PitchPivot"
	add_child(_pitch_pivot)
	_camera = Camera3D.new()
	_camera.name = "Camera3D"
	_camera.current = true
	_camera.fov = 52.0
	_camera.near = 0.1
	_camera.far = 350.0
	_pitch_pivot.add_child(_camera)
	_apply_camera_transform()

func setup(follow_target: Node3D) -> void:
	target = follow_target
	if is_instance_valid(target):
		global_position = target.global_position + Vector3(0, focus_height, 0)

func _process(delta: float) -> void:
	if is_instance_valid(target):
		var desired := target.global_position + Vector3(0, focus_height, 0)
		var blend := 1.0 - exp(-follow_smoothing * delta)
		global_position = global_position.lerp(desired, blend)
	rotation.y = _yaw
	_pitch_pivot.rotation.x = _pitch
	if is_instance_valid(_camera):
		if _shake_remaining > 0.0:
			_shake_remaining = maxf(0.0, _shake_remaining - delta)
			var fade := _shake_remaining / 0.22
			var phase := float(Time.get_ticks_msec()) * 0.058
			var amplitude := _shake_power * fade
			_camera.position = _camera_base_position + Vector3(sin(phase) * amplitude, cos(phase * 1.37) * amplitude * 0.62, 0.0)
		else:
			_shake_power = 0.0
			_camera.position = _camera_base_position

func _input(event: InputEvent) -> void:
	# A release over UI must not leave camera rotation latched.
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_RIGHT and not event.pressed:
		_rotating = false

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_RIGHT:
			_rotating = event.pressed
		elif event.pressed and event.button_index == MOUSE_BUTTON_WHEEL_UP:
			set_zoom(_zoom - zoom_step)
			get_viewport().set_input_as_handled()
		elif event.pressed and event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			set_zoom(_zoom + zoom_step)
			get_viewport().set_input_as_handled()
	elif event is InputEventMouseMotion and _rotating:
		_yaw -= event.relative.x * rotation_sensitivity
		_pitch = clampf(_pitch - event.relative.y * rotation_sensitivity, deg_to_rad(-72.0), deg_to_rad(-28.0))
		get_viewport().set_input_as_handled()

func set_zoom(value: float) -> void:
	_zoom = clampf(value, min_zoom, max_zoom)
	_apply_camera_transform()

func get_zoom() -> float:
	return _zoom

func get_camera() -> Camera3D:
	return _camera

func request_shake(intensity: float) -> void:
	_shake_remaining = 0.22
	_shake_power = clampf(intensity, 0.0, 1.0) * 0.16

func _apply_camera_transform() -> void:
	if is_instance_valid(_camera):
		_camera_base_position = Vector3(0, 0, _zoom)
		_camera.position = _camera_base_position
