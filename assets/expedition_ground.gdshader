shader_type spatial;
render_mode unshaded;
varying vec3 world_pos;
uniform vec4 low_color : source_color = vec4(0.18,0.30,0.19,1.0);
uniform vec4 high_color : source_color = vec4(0.33,0.40,0.23,1.0);
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
void vertex(){world_pos=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz;}
void fragment(){float n=noise(world_pos.xz*0.13)*0.55+noise(world_pos.xz*1.4)*0.3+noise(world_pos.xz*5.0)*0.15;ALBEDO=mix(low_color.rgb,high_color.rgb,n);ROUGHNESS=1.0;}
