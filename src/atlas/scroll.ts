const painting = document.querySelector<HTMLElement>("#painting")!;
const stage = document.querySelector<HTMLElement>(".stage")!;
const canvas = document.querySelector("canvas")!;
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

let atlas: Awaited<ReturnType<typeof import("./render").createAtlas>> | undefined;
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
  const active = atlas?.available && !motion.matches;
  if (active) frame = requestAnimationFrame(draw);
  if (!dirty && now - lastDraw < 1000 / 30 - 1) return;
  lastDraw = now;
  if (!dirty && active && atlas) {
    atlas.animate(now / 1000);
    return;
  }
  dirty = false;
  painting.style.setProperty("--progress", String(p));
  painting.style.setProperty("--lift", String(smooth(0.18, 0.84, p)));
  canvas.hidden = !active;
  let positions = locations;
  if (active && atlas) {
    x += (targetX - x) * 0.105;
    y += (targetY - y) * 0.105;
    positions = atlas.draw(p, x, y, now / 1000);
    if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.001) invalidate();
  }
  placeMarkers(p, positions);
}

function resize() {
  end = painting.offsetHeight;
  distance = Math.max(1, end - stage.offsetHeight);
  atlas?.resize();
  invalidate();
}

async function start() {
  if (!(await paintingReady) || motion.matches || atlas) return;
  const context = canvas.getContext("webgl2", { alpha: false, antialias: true });
  if (!context) return;
  const [module] = await Promise.all([import("./render"), night.decode()]);
  atlas = await module.createAtlas(canvas, context, day, night, locations);
  resize();
}

function load() {
  resize();
  start().catch((error) => console.warn("The atlas will use still images.", error));
}

canvas.addEventListener("webglcontextlost", invalidate);
canvas.addEventListener("webglcontextrestored", resize);
document.addEventListener("visibilitychange", invalidate);
window.addEventListener("resize", resize);
window.addEventListener("scroll", invalidate, { passive: true });
window.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || !atlas || motion.matches || !scrollY || scrollY >= end) return;
  if (e.target instanceof Element && e.target.closest(".pin")) return;
  targetX = (e.clientX / innerWidth) * 2 - 1;
  targetY = (e.clientY / innerHeight) * 2 - 1;
  invalidate();
});
motion.addEventListener("change", load);
load();
