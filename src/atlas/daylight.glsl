uniform float time;
uniform vec2 tipPosition;

float haze(vec2 xy) {
  return noiseAt(xy) + .5*noiseAt(2.07*xy) + .25*noiseAt(4.21*xy) + .125*noiseAt(8.35*xy);
}

float area(vec2 d,vec2 size) {
  vec2 r = d / size;
  return 1.-smoothstep(.0,1.,dot(r,r));
}


vec3 pigment(vec2 pixel) {
  return texture2D(day,vec2(pixel.x/1672.,1.-pixel.y/941.)).rgb;
}

float cypress(vec2 p, vec2 crown, float height, float radius) {
  vec2 d = p - crown;
  float h = clamp(1.-d.y/height,0.,1.);
  float edge = radius*(1.-.52*h*h);
  float mask = smoothstep(-9.,-2.,d.y)*(1.-smoothstep(edge,edge+9.,abs(d.x)));
  return mask*h*h*height*.024;
}

float grove(vec2 p) {
  if (progress>=.32 || p.y<=364. || p.y>=755.) return 0.;
  float bend = 0.;
  if (p.x > 494. && p.x < 590.) {
    bend = cypress(p,vec2(514.,416.),117.,10.)
         + cypress(p,vec2(542.,374.),176.,17.)
         + cypress(p,vec2(567.,447.),100.,11.);
  } else if (p.x > 624. && p.x < 705.) {
    bend = cypress(p,vec2(650.,531.),146.,14.)
         + cypress(p,vec2(683.,574.),117.,10.);
  } else if (p.x > 857. && p.x < 975.) {
    bend = cypress(p,vec2(892.,540.),214.,20.)
         + cypress(p,vec2(925.,626.),125.,12.)
         + cypress(p,vec2(953.,623.),123.,12.);
  } else if (p.x > 1598.) {
    bend = cypress(p,vec2(1625.,414.),155.,18.)
         + cypress(p,vec2(1664.,440.),139.,13.);
  }
  // The wind reaches the crown before the lower branches.
  float t = time - p.x*.003 - (p.y-650.)*.0015;
  float gust = sin(1.48*t) + .43*sin(2.56*t+.7) + .22*sin(4.2*t);
  float twigs = .1*sin(p.y*.16+time*5.);
  return bend*(.35+gust+twigs)*(1.-smoothstep(.06,.32,progress));
}

// Continue the landscape and paper behind the moving figure.
vec3 background(vec2 p,vec3 base) {
  float x=p.x,y=p.y;
  if (y<460. || x<1360. || progress>.17) return base;
  float mask=0.;
  vec3 fill=base;
  if(y<600. && x>1466. && x<1610.) {
    float edge=1491.-22.*smoothstep(464.,502.,y)+13.*smoothstep(502.,517.,y);
    float right=1599.-10.*smoothstep(533.,552.,y);
    mask=smoothstep(edge-4.,edge,x)*(1.-smoothstep(right,right+11.,x));
    mask*=smoothstep(460.,464.,y)*(1.-smoothstep(563.,600.,y+clamp(x-1483.,0.,32.)));
    fill=pigment(vec2(1458.-abs(x-1481.),y-3.));
    vec3 hill=pigment(vec2(x-30.,453.-abs(y-460.)*.57));
    fill=mix(fill,hill,smoothstep(1520.,1565.,x));
    vec3 gap=pigment(vec2(1601.+abs(x-1601.)*.22,y));
    fill=mix(fill,gap,smoothstep(1577.,1601.,x));
  } else if(y>=589. && y<705. && x<1460.) {
    // Blend the fill along the left leg of the dividers.
    float left=1392.-.295*clamp(y-640.,0.,60.);
    float high=611.+.67*abs(x-1418.);
    mask=smoothstep(high-22.,high-14.,y)*(1.-smoothstep(700.,704.,y));
    mask*=smoothstep(left-12.,left,x)*(1.-smoothstep(1440.,1460.,x));
    fill=pigment(vec2(1373.-abs(1396.-x)*.65,y));
  }
  return mix(base,fill,mask*(1.-smoothstep(.14,.17,progress)));
}

vec3 cloudBank(vec2 p, vec3 base) {
  float ridge=312.-max(0.,p.x-840.)*.295;
  float sky=smoothstep(18.,65.,ridge-p.y)*smoothstep(550.,688.,p.x-.56*(211.-p.y));
  if(sky<=0.) return base;
  float wind=6.*time;
  float phase=mod(wind,146.);
  vec2 offset=vec2(phase,0.);
  vec2 prev=offset-vec2(146.,0.);
  vec2 nearSky=p-offset;
  vec2 nextSky=p-prev;
  float fade=smoothstep(54.,146.,phase);
  float edge=548.+.54*(215.-p.y);
  nearSky.x=edge+abs(nearSky.x-edge);
  vec3 vapor=mix(pigment(nearSky),pigment(nextSky),fade);
  float veil=haze((p-vec2(wind*.52,-time))*vec2(.011,.026));
  float billows=haze((p-vec2(wind*1.35,time*.43))*vec2(.009,.014));
  vec3 mist=mix(vapor,vec3(1.,.876,.744),.30*smoothstep(.02,.61,billows+.24*veil));
  return mix(base,mist+veil*.075,sky);
}

vec3 daylight(vec2 xy,vec3 base) {
  float x=xy.x, y=xy.y;
  vec3 gold = vec3(1.,.69,.32);
  float wind = time*5.;
  base=background(xy,base);
  if (y<325. && x>510.) base=cloudBank(xy,base);

  if(x>520. && x<1500. && y>320. && y<570.) {
    float fog = area(xy-vec2(775.,478.),vec2(225.,38.)) + area(xy-vec2(1280.,474.),vec2(201.,44.));
    float mist = haze(vec2((x-wind)*.011,y*.06 + sin(time*.3)));
    base = mix(base,vec3(.93,.862,.768),fog*smoothstep(-.35,.65,mist)*.34);
  }

  if(x>735. && x<1180. && y>415. && y<675.) {
    float river = smoothstep(.72,.94,base.r)*smoothstep(.18,.4,base.r-base.b);
    float sparkle = noiseAt(vec2(x*.17+time*1.4,y*1.4-time*2.));
    base += gold * river * (smoothstep(.08,.47,sparkle)*.57-.072);
  }

  float sunlight = .5+.5*sin(x*.016-y*.009+time*.78+sin(time*.41));
  float rays = .5+.5*sin(x*.039-y*.022+time*.93);
  float window = smoothstep(316.,536.,x)*(1.-smoothstep(1150.,1780.,x));
  base += gold * window * (.019+.059*sunlight*sunlight) * (.54+rays*.46);
  if(x>990. && y>380.) {
    float sleeve = area(xy-vec2(1500.,677.),vec2(209.,297.));
    base *= 1.+sleeve*(.28*sunlight-.16);
    vec2 brass = xy-vec2(1285.,576.);
    vec2 glint = brass-vec2(cos(time*.76)*61.,sin(time*.76)*56.);
    base += gold*(.57*area(glint,vec2(6.))+.16*area(glint,vec2(23.)));
    vec2 tip = xy-tipPosition;
    float shine = pow(.5+.5*cos(time*1.2),3.)*smoothstep(694.,700.,tipPosition.y);
    base += gold*shine*(area(tip,vec2(4.,4.))+.42*area(tip,vec2(28.)));
    vec2 map = (xy-vec2(1417.,700.))*vec2(1.,1.62);
    float angle = atan(map.y,-map.x);
    float stroke = smoothstep(1.7,2.4,2.2+sin(time*.8)*1.8-abs(angle))*smoothstep(693.,700.,tipPosition.y);
    float arc = abs(length(map)-39.);
    base += gold*stroke*(1.-smoothstep(.35,1.8,arc))*.44;
    float line = y-706.-.275*(1378.-x)+12.*sin((x-1200.)*.036)+3.*sin(x*.11);
    float trace = smoothstep(1180.,1220.,x)*(1.-smoothstep(1360.,1382.,x));
    float pen = 1378.-mod(time*40.,290.);
    base += trace*gold*area(vec2(line,x-pen),vec2(5.,72.))*.36;
  }
  return base;
}
