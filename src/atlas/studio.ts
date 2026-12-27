import {
  AdditiveBlending,
  AmbientLight,
  BufferGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Texture,
  WebGLRenderer,
} from "three";
import { cartographer } from "./cartographer";
import { height, width } from "./terrain";

function wing(side: number, material: MeshBasicMaterial) {
  const shape = new BufferGeometry();
  shape.setAttribute(
    "position",
    new Float32BufferAttribute([0, 0, 0, 5 * side, 1, 1, 4 * side, -1, 0, 0, -1.7, -1], 3),
  );
  shape.setIndex([0, 1, 2, 2, 3, 0]);
  const arm = new Mesh(shape, material);
  const feathers = new BufferGeometry();
  feathers.setAttribute(
    "position",
    new Float32BufferAttribute([0, 1, 1, 6 * side, -0.5, -1, -side, -1, 0], 3),
  );
  const tip = new Mesh(feathers, material);
  tip.position.x = 5 * side;
  arm.add(tip);
  return { arm, tip, side };
}

function flock(scene: Scene) {
  const ink = new MeshBasicMaterial({ color: 0x372c25, side: DoubleSide, transparent: true });
  const birds = Array.from({ length: 9 }, (_, i) => {
    const bird = new Group();
    const body = new Mesh(new SphereGeometry(1, 8, 6), ink);
    body.scale.set(1.7, 1, 3.8);
    body.rotation.x = 0.27;
    const wings = [wing(-1, ink), wing(1, ink)];
    bird.add(body, ...wings.map((w) => w.arm));
    scene.add(bird);
    return { bird, wings, offset: Math.sin(i * 42) * 24, size: 0.44 + 0.46 * (0.5 + 0.5 * Math.cos(i * 23)) };
  });
  return (time: number, progress: number) => {
    ink.opacity = 0.78 * (1 - progress);
    birds.forEach(({ bird, wings, offset, size }, i) => {
      const t = (time / 24 + 0.38 + i * 0.046 + offset * 0.001) % 1;
      const beat = time * (8.3 + 0.14 * i) + i * 4;
      const effort = 0.54 + 0.46 * Math.sin(time * 1.8 + i);
      bird.position.set(
        553 + 808 * t,
        height - 220 + 100 * t + offset + 13 * Math.sin(time * 0.82 + i),
        8 + i,
      );
      bird.rotation.z = 0.16 + 0.28 * Math.sin(time * 0.92 + i);
      bird.rotation.y = Math.sin(i + time * 0.35) * 0.6;
      bird.scale.setScalar(size * Math.min(1, t * 9, (1 - t) * 9));
      for (const { arm, tip, side } of wings) {
        arm.rotation.z = side * (0.24 + 0.65 * effort * Math.sin(beat));
        tip.rotation.z = side * (-0.36 + 0.56 * effort * Math.sin(beat - 0.94));
      }
    });
  };
}

function instrument(scene: Scene) {
  const brass = new MeshStandardMaterial({
    color: 0xac6c2c,
    metalness: 0.65,
    roughness: 0.32,
    transparent: true,
  });
  const gold = new MeshStandardMaterial({
    color: 0xffc97d,
    metalness: 0.3,
    roughness: 0.21,
    transparent: true,
  });
  const sun = new DirectionalLight(0xffe6bf, 4.2);
  sun.position.set(-100, 150, 95);
  scene.add(sun, new AmbientLight(0xffdeb3, 1.35));
  const axis = new Group();
  axis.position.set(1285, height - 576, 0);
  scene.add(axis);
  const orbit = new Mesh(new TorusGeometry(51, 1.24, 10, 112), brass);
  const inner = new Mesh(new TorusGeometry(39, 0.85, 8, 92), gold);
  const bead = new Mesh(new SphereGeometry(3.2, 14, 10), gold);
  orbit.add(bead);
  axis.add(orbit, inner);
  return (time: number, progress: number) => {
    brass.opacity = gold.opacity = Math.max(0, 1 - progress / 0.21);
    orbit.rotation.set(0.21, time * 0.42, 0.4);
    inner.rotation.set(time * 0.35, -0.3, -0.25);
    bead.position.set(51 * Math.cos(time * 0.76), 51 * Math.sin(time * 0.76), 0);
    bead.visible = Math.sin(time * 0.76) * Math.sin(0.21) > Math.cos(time * 0.76) * Math.sin(time * 0.42);
  };
}

function dust(scene: Scene) {
  const positions = [];
  for (let i = 1; i <= 360; i++)
    positions.push((i * 0.75487766) % 1, (i * 0.56984029) % 1, (i * 0.61803399) % 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const uniforms = { time: { value: 0 }, fade: { value: 1 }, scale: { value: 1 } };
  const motes = new Points(
    geometry,
    new ShaderMaterial({
      uniforms,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform float time, scale, fade;
      varying float glow;
      void main() {
        float z = position.z;
        float age = fract(position.y+time*(.023+.042*z));
        float angle = time*(.36+z*.55)+position.x*40.;
        float x = 440.+position.x*1240.+27.*sin(angle)-age*45.;
        float y = 12.+age*540.+13.*cos(angle);
        glow = fade * sin(age*3.14159) * (.44+.24*sin(angle*2.7)) * (.4+z*.7);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(x,y,100.*z,1.);
        gl_PointSize = max(1.5,scale*(1.9+5.*pow(z,6.)));
      }
    `,
      fragmentShader: `
      varying float glow;
      void main() {
        float r = length(gl_PointCoord-.5);
        gl_FragColor = vec4(1.,.75,.39,glow*(1.-smoothstep(.0,.48,r)));
      }
    `,
    }),
  );
  motes.frustumCulled = false;
  scene.add(motes);
  return (time: number, progress: number, scale: number) => {
    uniforms.time.value = time;
    uniforms.fade.value = Math.max(0, 1 - progress / 0.33);
    uniforms.scale.value = scale;
  };
}

export function studio(day: Texture) {
  const scene = new Scene();
  const camera = new OrthographicCamera(0, width, height, 0, 1, 1200);
  camera.position.z = 600;
  const fly = flock(scene);
  const turn = instrument(scene);
  const { head, pose } = cartographer(scene, day);
  const flutter = plume(head);
  const drift = dust(scene);
  function draw(renderer: WebGLRenderer, time: number, progress: number) {
    if (progress >= 0.5) return;
    fly(time, Math.min(1, Math.max(0, (progress - 0.27) / 0.23)));
    turn(time, progress);

    flutter(time, progress);
    drift(time, progress, renderer.domElement.width / width);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.autoClear = true;
  }
  return { pose, draw, scene, camera };
}

function plume(head: Group) {
  const shape = new BufferGeometry();
  const vertices = [],
    indices = [];
  for (let n = 0; n <= 64; n++) {
    const t = n / 64;
    vertices.push(t, -1, 0, t, 1, 0);
    const j = n * 2;
    if (n) indices.push(j - 2, j - 1, j, j - 1, j + 1, j);
  }
  shape.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  shape.setIndex(indices);
  const uniforms = { time: { value: 0 }, fade: { value: 1 } };
  const feather = new Mesh(
    shape,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      side: DoubleSide,
      vertexShader: `
      uniform float time;
      varying vec2 vane;
      void main() {
        float t=position.x;
        vane=position.xy;
        float breeze = 7.*sin(time*1.6-3.*t)+2.4*sin(time*3.1-5.*t);
        vec3 stem = vec3(1500.+t*(57.+42.*t), 941.-481.+t*(162.-90.*t+breeze*t), t*22.);
        vec3 crossbar = normalize(vec3(180.*t-162.,57.+84.*t,34.*sin(t*3.+time)));
        float span = .68+12.6*pow(max(0.,sin(3.14159*t)),.69)*smoothstep(.0,.32,t);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(stem+crossbar*span*position.y,1.);
      }
    `,
      fragmentShader: `
      uniform float fade;
      varying vec2 vane;
      void main() {
        float t=vane.x, d=abs(vane.y);
        float thread=t-d*.102*sin(t*3.14);
        float ribs=sin(thread*348.)*.12+sin(thread*172.)*.095;
        float split = smoothstep(.92,1.,sin(thread*77.))*smoothstep(.45,1.,d);
        float edge = 1.-smoothstep(.76+ribs,.98+ribs,d+split*.43);
        vec3 ink=mix(vec3(.26,.122,.059),vec3(.88,.592,.276),.38+.34*vane.y+ribs+.12*sin(thread*39.));
        ink=mix(ink,vec3(.99,.757,.387),1.-smoothstep(.02,.105,d));
        gl_FragColor=vec4(ink,fade*edge);
      }
    `,
    }),
  );
  feather.frustumCulled = false;
  feather.position.set(-1539, 569 - height, 64);
  head.add(feather);
  return (time: number, progress: number) => {
    uniforms.time.value = time;
    uniforms.fade.value = Math.max(0, Math.min(1, (0.22 - progress) / 0.14));
  };
}
