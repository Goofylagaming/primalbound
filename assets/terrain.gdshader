shader_type spatial;
render_mode cull_back;
varying vec3 world_pos;
float random2(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise2(vec2 p) {
 vec2 i=floor(p); vec2 f=fract(p); vec2 u=f*f*(3.0-2.0*f);
 return mix(mix(random2(i),random2(i+vec2(1,0)),u.x),mix(random2(i+vec2(0,1)),random2(i+vec2(1,1)),u.x),u.y);
}
void vertex() { world_pos=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz; }
void fragment() {
 float patch=noise2(world_pos.xz*0.35)*0.7+noise2(world_pos.xz*2.5)*0.3;
 ALBEDO=mix(vec3(0.13,0.22,0.14),vec3(0.28,0.37,0.20),patch);
 ROUGHNESS=1.0;
}
