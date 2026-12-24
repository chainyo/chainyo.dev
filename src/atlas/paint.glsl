uniform sampler2D day, night, grain;
uniform vec2 resolution;
uniform float progress;
varying vec2 mapUV;
varying float light;

float noiseAt(vec2 xy) {
  return texture2D(grain, xy / 256.).r - .5;
}

#include <daylight>

vec3 lava(vec3 rock) {
  // Follow the orange pigment in the map as the camera moves.
  vec2 p = mapUV*vec2(1672.,941.) - vec2(568.,242.);
  float warmth = rock.r-rock.b;
  float offset = p.y-.60*p.x;
  if (warmth<.12 || p.x < -12. || offset < -114. || offset > 46.) return rock;

  float along = dot(p,vec2(.73,.68));
  float flow = along+time*76.;
  float ripples = noiseAt(vec2(flow*.072,offset*.046));
  float current = .5+.5*sin(flow*.021+.65*sin(flow*.048)+.4*ripples);
  float surge = smoothstep(.5,.99,current);
  float flecks = smoothstep(.18,.48,noiseAt(vec2(along*.19+time*17.,offset*.14)));
  float core = smoothstep(.48,.91,warmth);
  float glow = smoothstep(.12,.62,warmth);
  float heat = .68*surge+.22*current+.32*flecks+.16*ripples;
  vec3 light = vec3(.54,.18,.018)*glow*heat;
  light += vec3(.07,.53,.42)*core*heat*heat;
  return rock + light - vec3(.09,.24,.02)*core*(1.-current);
}

void main() {
  // Skip the painting and the brush effects when the map covers the screen.
  if (progress == 1.) {
    gl_FragColor = vec4(lava(texture2D(night, mapUV).rgb) * light,1.);
    return;
  }
  vec2 screen = gl_FragCoord.xy / resolution;
  vec2 xy = vec2(screen.x, 1. - screen.y) * vec2(1672., 941.);
  // Sample the painting outside the branches to keep the texture gradients continuous.
  vec2 dayUV = screen - vec2(grove(xy)/1672.,0.);
  vec3 painting = texture2D(day, dayUV).rgb;
  if(progress<.76) painting = daylight(xy,painting);
  if(progress == 0.) {
    gl_FragColor = vec4(painting,1.);
    return;
  }
  vec3 mountain = lava(texture2D(night, mapUV).rgb) * light;
  float x = xy.x, y = xy.y;
  float q = y + .51*x + 38.*sin(.008*x+.003*y) + 25.*sin(.013*y-.002*x)
          + 16.*noiseAt(xy * vec2(.012, .014));
  float graininess = noiseAt(xy);
  float sweep = 150.*noiseAt(xy*vec2(.0035,.005)) + 54.*noiseAt(xy*vec2(.009,.015))
              + 26.*noiseAt(xy*vec2(.021,.025));
  float hairs = 67.*noiseAt(vec2(x*.006,q*.087)) + 34.*noiseAt(vec2(x*.013,q*.25))
              + 20.*noiseAt(vec2(x*.031,q*.58)) + 5.*graininess;
  float distanceToEdge = .51*(1672.-x) + (941.-y) + sweep + hairs;
  float delta = progress - clamp(.041 + distanceToEdge / 2100., .033, .963);
  float streak = clamp(.38 + noiseAt(vec2(.015*x,.4*q)) + .36*noiseAt(vec2(.016*x,.12*q))
                       + .17*graininess, 0., 1.);
  float rim = clamp(.45 + .43*sin(.019*x-.017*y) + .45*noiseAt(xy*vec2(.021,.018)), 0., 1.);
  float brush = smoothstep(0.,1.,1.-abs(delta+.005)*43.) * (.91*streak+.08) * (.18+.82*rim);
  vec3 color = mix(painting, mountain, smoothstep(-.015,.015,delta));
  color = color*(1.-.44*brush) + vec3(.8,.44,.14)*brush
        + vec3(.16,.06,.008)*smoothstep(0.,1.,1.-abs(delta+.004)*11.)*rim*streak;
  float path = clamp(dot(vec2(mapUV.x*1672.-556., mapUV.y*941.-240.), vec2(.66,.83))/1046.,0.,1.);
  float pulse = smoothstep(.42,.91,progress)*1.18-.08;
  float ember = smoothstep(.78,.97,mountain.r) * (1.-smoothstep(.2,.48,mountain.b));
  color += vec3(.15,.43,.22) * ember * (1.-smoothstep(0.,.075,abs(path-pulse))) * step(0., delta);
  gl_FragColor = vec4(color,1.);
}
