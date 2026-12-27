import { createAtlas, type Frame } from "./render";

export interface Scene {
  canvas: OffscreenCanvas;
  day: ImageBitmap;
  locations: number[][];
}

self.onmessage = async ({ data }: MessageEvent<Scene>) => {
  const { canvas: display, day, locations } = data;
  const output = display.getContext("bitmaprenderer");
  if (!output) return self.postMessage("unsupported");
  // Keep the compositor from waiting for unfinished WebGL commands.
  const canvas = new OffscreenCanvas(display.width, display.height);
  const draw = await createAtlas(canvas, day, locations).catch(() => undefined);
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
  const present = (points?: number[][]) => {
    if (display.width !== canvas.width) display.width = canvas.width;
    if (display.height !== canvas.height) display.height = canvas.height;
    output.transferFromImageBitmap(canvas.transferToImageBitmap());
    self.postMessage(points);
  };
  self.onmessage = ({ data }: MessageEvent<Frame>) => {
    const points = draw(data);
    // Keep the frame in flight until the GPU has finished the draw commands.
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) return present(points);
    gl.flush();
    const check = () => {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
        pending = setTimeout(check, 4);
        return;
      }
      gl.deleteSync(fence);
      present(points);
    };
    pending = setTimeout(check, 0);
  };
  self.postMessage("ready");
};
