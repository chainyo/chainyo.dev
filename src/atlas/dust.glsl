uniform float progress, scale, time;
uniform sampler2D night;
varying vec4 tint;

void main() {
  float seed = fract(sin(dot(uv,vec2(23.7,87.1)))*4951.6);
  float phase = progress - (.041 + dot(vec2(1.-uv.x,uv.y),vec2(.406,.448)));
  float lift = smoothstep(-.13,.0,phase) * (1.-smoothstep(.0,.12,phase));
  vec3 p = position;
  p.y += lift * seed * (80. + 120.*seed);
  p.x += lift * (seed-.74)*235.;
  p.z += lift * 160. * seed;
  vec3 terrain = texture2D(night, uv).rgb;
  float shine = smoothstep(.075,.52,terrain.r) * smoothstep(.0,.12,phase);
  float scatter = lift * smoothstep(.02,.17,progress) * (1.-smoothstep(.81,.985,progress));
  tint = vec4(mix(vec3(1.,.51,.19),vec3(.98,.96,1.),step(.42,seed)),
              scatter * (.14+.41*seed) * smoothstep(.3,.9,scale) + .22*shine);
  gl_PointSize = scale * (.63 + .62*seed + scatter * seed);
  if (progress > .82 && seed < .05 && terrain.r > .05) {
    float drift = smoothstep(.88,1.,progress);
    float speed = fract(seed*293.);
    float age = fract(time*(.12+.11*speed) + seed*20.);
    float pulse = sin(age*3.141593);
    float glow = pulse*pulse * smoothstep(.05,.29,terrain.r);
    float sway = sin(age*5. + speed*6.28);
    p += drift * vec3(9.*sway, age*(19.+25.*speed), age*8.);
    vec3 color = mix(vec3(.86,.91,1.),vec3(1.,.51,.16),smoothstep(.01,.08,terrain.r-terrain.b));
    tint = mix(tint,vec4(color,drift*glow),smoothstep(.82,.88,progress));
    gl_PointSize += drift * max(scale,.85) * (1.6+2.9*glow);
  }
  gl_Position = projectTerrain(p);
}
