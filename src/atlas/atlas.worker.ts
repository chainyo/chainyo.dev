import { createAtlas, type Frame } from "./render";

export interface Scene {
  canvas: OffscreenCanvas;
  day: ImageBitmap;
  night: ImageBitmap;
  locations: number[][];
}

self.onmessage = async ({ data }: MessageEvent<Scene>) => {
  const { canvas, day, night, locations } = data;
  const draw = await createAtlas(canvas, day, night, locations).catch(() => undefined);
  if (!draw) {
    self.postMessage("unsupported");
    return;
  }
  canvas.addEventListener("webglcontextlost", () => self.postMessage("lost"));
  canvas.addEventListener("webglcontextrestored", () => self.postMessage("ready"));
  self.onmessage = ({ data }: MessageEvent<Frame>) => self.postMessage(draw(data));
  self.postMessage("ready");
};
