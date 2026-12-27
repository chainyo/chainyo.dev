import {
  AdditiveBlending,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Raycaster,
  RedFormat,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { height, markerPoint, pitch, terrain, width } from "./terrain";
import { studio } from "./studio";
import daylight from "./daylight.glsl?raw";
import paint from "./paint.glsl?raw";
import dust from "./dust.glsl?raw";

function paperGrain() {
  const values = new Uint8Array(256 * 256);
  let seed = 59;
  for (let i = 0; i < values.length; i++) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    values[i] = seed >>> 24;
  }
  const map = new DataTexture(values, 256, 256, RedFormat);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export interface Frame {
  night?: ImageBitmap;
  width: number;
  height: number;
  clipLeft: number;
  progress: number;
  x: number;
  y: number;
  time: number;
}

export async function createAtlas(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  day: HTMLImageElement | ImageBitmap,
  locations: number[][],
  night?: HTMLImageElement,
) {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: true }) as WebGL2RenderingContext | null;
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context });
  const scene = new Scene();
  const camera = new OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 1, 5000);
  function orbit(yaw: number, tilt: number) {
    camera.position.setFromSphericalCoords(2400, Math.PI / 2 - pitch - tilt, yaw);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }
  orbit(0, 0);
  const uniforms = {
    day: { value: new Texture(day) },
    night: { value: new Texture<HTMLImageElement | ImageBitmap>(night) },
    grain: { value: paperGrain() },
    resolution: { value: new Vector2() },
    time: { value: 0 },
    tipPosition: { value: new Vector2(1378, 700) },
    progress: { value: 0 },
    scale: { value: 1 },
  };
  uniforms.day.value.needsUpdate = true;
  if (night) uniforms.night.value.needsUpdate = true;
  const atelier = studio(uniforms.day.value);
  const surface = terrain();
  const screen = new PlaneGeometry(2, 2);
  const project = `
    vec4 projectTerrain(vec3 p) {
      vec4 clip = projectionMatrix * modelViewMatrix * vec4(p,1.);
      vec2 original = uv * 2. - 1.;
      vec2 fade = smoothstep(vec2(.75), vec2(1.), abs(original));
      clip.xy = mix(clip.xy, original, fade);
      return clip;
    }
  `;
  const mountains = new Mesh(
    surface,
    new ShaderMaterial({
      uniforms,
      side: DoubleSide,
      vertexShader: `
      ${project}
      uniform float progress;
      varying vec2 mapUV;
      varying float light;
      void main() {
        mapUV = uv;
        light = .975 + .145 * dot(normalMatrix * normal, normalize(vec3(-.5,.85,.25)));
        gl_Position = progress == 0. ? vec4(position.xy,0.,1.) : projectTerrain(position);
      }
    `,
      fragmentShader: paint.replace("#include <daylight>", daylight),
    }),
  );
  scene.add(mountains);

  const particles = new BufferGeometry();
  particles.setAttribute("position", surface.attributes.position);
  particles.setAttribute("uv", surface.attributes.uv);
  const dustCloud = new Points(
    particles,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: project + dust,
      fragmentShader: `
      varying vec4 tint;
      void main() {
        gl_FragColor = tint * (1.-smoothstep(.15,.55,length(gl_PointCoord-.5)));
      }
    `,
    }),
  );
  scene.add(dustCloud);

  const ray = new Raycaster();
  const anchors = locations.map(([x, y]) => {
    ray.setFromCamera(new Vector2(2 * x - 1, 1 - 2 * y), camera);
    return markerPoint(surface, ray.ray);
  });
  const point = new Vector3();
  if (renderer.extensions.has("KHR_parallel_shader_compile")) {
    await Promise.all([
      renderer.compileAsync(scene, camera),
      renderer.compileAsync(atelier.scene, atelier.camera),
    ]);
  } else {
    renderer.compile(scene, camera);
    renderer.compile(atelier.scene, atelier.camera);
  }
  renderer.initTexture(uniforms.day.value);
  function animate(time: number) {
    const progress = uniforms.progress.value;
    uniforms.time.value = time;
    if (progress < 0.5) {
      const tip = atelier.pose(time, progress);
      uniforms.tipPosition.value.set(tip.x, height - tip.y);
    }
    renderer.render(scene, camera);
    atelier.draw(renderer, time, progress);
  }

  let lastX = NaN, lastY = NaN, lastClip = -1;
  return ({ width: w, height: h, clipLeft, progress, x, y, time, night }: Frame) => {
    if (night) {
      uniforms.night.value.image = night;
      uniforms.night.value.needsUpdate = true;
    }
    if (canvas.width !== w || canvas.height !== h || clipLeft !== lastClip) {
      lastClip = clipLeft;
      renderer.setSize(w, h, false);
      renderer.setScissor(clipLeft, 0, w - clipLeft, h);
      renderer.setScissorTest(clipLeft > 0);
      renderer.getDrawingBufferSize(uniforms.resolution.value);
      uniforms.scale.value = Math.max(0.54, canvas.width / width);
    }
    const changed = progress !== uniforms.progress.value || x !== lastX || y !== lastY;
    if (changed) {
      lastX = x;
      lastY = y;
      const turn = Math.sin(progress * Math.PI);
      orbit(0.075 * turn + 0.035 * x * progress, 0.04 * turn + 0.022 * y * progress);
      uniforms.progress.value = progress;
      dustCloud.visible = progress > 0;
      mountains.geometry = progress === 0 ? screen : surface;
    }
    animate(time);
    if (changed && progress > 0.86) {
      return anchors.map((anchor) => {
        point.copy(anchor).project(camera);
        return [(point.x + 1) / 2, (1 - point.y) / 2];
      });
    }
  };
}
