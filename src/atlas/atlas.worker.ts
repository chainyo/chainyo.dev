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
  let pending: ReturnType<typeof setTimeout>;
  canvas.addEventListener("webglcontextlost", () => {
    clearTimeout(pending);
    self.postMessage("lost");
  });
  canvas.addEventListener("webglcontextrestored", () => self.postMessage("ready"));
  const gl = canvas.getContext("webgl2")!;
  self.onmessage = ({ data }: MessageEvent<Frame>) => {
    const points = draw(data);
    // Keep the frame in flight until the GPU has finished the draw commands.
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) return self.postMessage(points);
    gl.flush();
    const check = () => {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
        pending = setTimeout(check, 4);
        return;
      }
      gl.deleteSync(fence);
      self.postMessage(points);
    };
    pending = setTimeout(check, 0);
  };
  self.postMessage("ready");
};
