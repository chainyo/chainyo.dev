import type { Frame } from "./render";
import type { Scene } from "./atlas.worker";

const painting = document.querySelector<HTMLElement>("#painting")!;
const stage = document.querySelector<HTMLElement>(".stage")!;
let canvas = document.querySelector("canvas")!;
const day = document.querySelector<HTMLImageElement>("#day")!;
const night = document.querySelector<HTMLImageElement>("#night")!;
const landmarks = document.querySelector<HTMLElement>("#landmarks")!;
const pins = [...landmarks.querySelectorAll("a")];
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const locations = pins.map(({ dataset }) => [Number(dataset.x) / 1672, Number(dataset.y) / 941]);

const preview = stage.querySelector<HTMLImageElement>(".underpainting")!;
if (!day.complete) stage.classList.add("loading");
const paintingReady = day.decode().then(() => {
  stage.classList.remove("loading");
  window.setTimeout(() => preview.remove(), 400);
  return true;
}, () => {
  day.hidden = true;
  stage.classList.remove("loading");
  return false;
});

function clamp(n: number) {
  return Math.max(0, Math.min(1, n));
}
function smooth(from: number, to: number, p: number) {
  const t = clamp((p - from) / (to - from));
  return t * t * (3 - 2 * t);
}

function placeMarkers(p: number, positions: number[][]) {
  landmarks.hidden = p <= 0.86;
  if (landmarks.hidden) return;
  landmarks.style.opacity = String(smooth(0.86, 0.97, p));
  pins.forEach((pin, i) => {
    const [x, y] = positions[i];
    pin.style.left = x * 100 + "%";
    pin.style.top = y * 100 + "%";
  });
}

let render: ((state: Frame) => void) | undefined;
let busy = false;
let ready = false;
let visible = false;
let started = false;
let width = 0, height = 0, clipLeft = 0;
let positions = locations;
let x = 0,
  y = 0,
  targetX = 0,
  targetY = 0,
  frame = 0,
  lastDraw = 0;
let distance = 0,
  end = 0;
let dirty = true;
function invalidate() {
  dirty = true;
  if (!frame) frame = requestAnimationFrame(draw);
}

function draw(now: number) {
  frame = 0;
  if (document.hidden) return;
  if (scrollY >= end) return;
  const scroll = scrollY / distance;
  const p = motion.matches ? Number(scroll >= 0.5) : clamp(scroll / 0.91);
  const active = ready && !motion.matches;
  if (!dirty && now - lastDraw < 1000 / 30 - 1) {
    if (active && !busy) frame = requestAnimationFrame(draw);
    return;
  }
  if (dirty) {
    dirty = false;
    painting.style.setProperty("--progress", String(p));
    painting.style.setProperty("--lift", String(smooth(0.18, 0.84, p)));
    if (!active) canvas.hidden = true;
    placeMarkers(p, active ? positions : locations);
  }
  if (active && render && !busy) {
    lastDraw = now;
    x += (targetX - x) * 0.105;
    y += (targetY - y) * 0.105;
    if (Math.abs(targetX - x) < .001) x = targetX;
    if (Math.abs(targetY - y) < .001) y = targetY;
    if (x !== targetX || y !== targetY) dirty = true;
    render({ width, height, clipLeft, progress: p, x, y, time: now / 1000 });
  }
}

function resize() {
  end = painting.offsetHeight;
  distance = Math.max(1, end - stage.offsetHeight);
  const world = canvas.parentElement!;
  const w = world.clientWidth, h = world.clientHeight;
  const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(2600000 / (w * h)));
  width = Math.floor(w * ratio);
  height = Math.floor(h * ratio);
  clipLeft = Math.max(0, Math.floor((-world.offsetLeft - 2) * ratio));
  invalidate();
}

function setReady(value: boolean) {
  ready = value;
  busy = false;
  invalidate();
}

function presented(points?: number[][]) {
  busy = false;
  if (points) positions = points;
  if (!ready || motion.matches || document.hidden || scrollY >= end) return;
  if (canvas.hidden) canvas.hidden = false;
  if (points) placeMarkers(clamp(scrollY / distance / .91), positions);
  if (!frame) frame = requestAnimationFrame(draw);
}

async function startLocal() {
  const { createAtlas } = await import("./render");
  const drawFrame = await createAtlas(canvas, day, night, locations);
  if (!drawFrame) return;
  canvas.addEventListener("webglcontextlost", () => setReady(false));
  canvas.addEventListener("webglcontextrestored", () => setReady(true));
  render = state => presented(drawFrame(state));
  setReady(true);
}

async function start() {
  if (started || document.hidden || !visible) return;
  const painted = await paintingReady;
  if (!visible || started) return;
  if (!night.src) night.src = night.dataset.src!;
  if (motion.matches || !painted) return;
  started = true;
  await Promise.all([
    night.decode(),
    new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  ]);
  if (!visible || motion.matches || document.hidden) {
    started = false;
    return;
  }
  if (!canvas.transferControlToOffscreen || !window.createImageBitmap) return startLocal();
  const bitmaps = await Promise.all([day, night].map(image =>
    createImageBitmap(image, { imageOrientation: "flipY" })
  )).catch(() => undefined);
  if (!bitmaps) return startLocal();
  const worker = new Worker(new URL("./atlas.worker.ts", import.meta.url), { type: "module" });
  const offscreen = canvas.transferControlToOffscreen();
  const scene: Scene = { canvas: offscreen, day: bitmaps[0], night: bitmaps[1], locations };
  function retryLocal() {
    worker.terminate();
    setReady(false);
    const replacement = canvas.cloneNode() as HTMLCanvasElement;
    canvas.replaceWith(replacement);
    canvas = replacement;
    void startLocal().catch(fallback);
  }
  worker.onmessage = ({ data }: MessageEvent<"unsupported" | "ready" | "lost" | number[][] | undefined>) => {
    if (data === "unsupported") return retryLocal();
    if (data === "ready" || data === "lost") {
      setReady(data === "ready");
    } else {
      presented(data);
    }
  };
  worker.onerror = retryLocal;
  render = state => {
    busy = true;
    worker.postMessage(state);
  };
  worker.postMessage(scene, [offscreen, ...bitmaps]);
}

function fallback(error: unknown) {
  setReady(false);
  console.warn("The atlas will use still images.", error);
}

function refresh() {
  invalidate();
  void start().catch(fallback);
}

function observePainting() {
  document.documentElement.classList.add("navigation-ready");
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(painting);
}
if (location.hash && document.readyState !== "complete")
  window.addEventListener("load", () => requestAnimationFrame(observePainting), { once: true });
else observePainting();
document.addEventListener("visibilitychange", refresh);
window.addEventListener("resize", resize);
window.addEventListener("scroll", invalidate, { passive: true });
window.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || !ready || motion.matches || !scrollY || scrollY >= end) return;
  if (e.target instanceof Element && e.target.closest(".pin")) return;
  targetX = (e.clientX / innerWidth) * 2 - 1;
  targetY = (e.clientY / innerHeight) * 2 - 1;
  invalidate();
});
motion.addEventListener("change", () => {
  resize();
  refresh();
});
resize();
