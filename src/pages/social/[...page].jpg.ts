import { createRequire } from "node:module";
import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import type { APIRoute } from "astro";
import { posts, publicationDate } from "../../blog/posts";
import { company, job, name, writing } from "../../seo";

interface Card {
  art: string;
  title: string;
  caption: string;
}

export async function getStaticPaths() {
  return [
    { params: { page: "home" }, props: { art: "valley", title: name, caption: `${job} at ${company}` } },
    { params: { page: "blog" }, props: { art: "atlas", title: writing, caption: name } },
    ...(await posts()).map(({ id, data }) => ({
      params: { page: "blog/" + id },
      props: { art: "printing-house", title: data.title, caption: `${name}   ·   ${publicationDate.format(data.date)}` },
    })),
  ];
}

const font = createRequire(import.meta.url).resolve("@fontsource-variable/eb-garamond/files/eb-garamond-latin-wght-normal.woff2");
if (!GlobalFonts.registerFromPath(font, "Garamond")) throw new Error("Cannot load EB Garamond");

export const GET: APIRoute<Card> = async ({ props: { art, title, caption }, site }) => {
  const canvas = createCanvas(1200, 630);
  const ctx = canvas.getContext("2d");
  const background = await loadImage(`src/assets/${art}.png`);
  const scale = Math.max(canvas.width / background.width, canvas.height / background.height);
  const width = background.width * scale;
  const height = background.height * scale;
  ctx.drawImage(background, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  const shade = ctx.createLinearGradient(0, 0, 1000, 0);
  shade.addColorStop(0, "#090604f5");
  shade.addColorStop(0.45, "#090604bb");
  shade.addColorStop(1, "#09060400");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1200, 630);

  const compass = await loadImage("src/assets/favicon.svg");
  ctx.drawImage(compass, 58, 50, 58, 58);
  ctx.font = "600 34px Garamond";
  ctx.fillStyle = "#fcf7ed";
  ctx.fillText(site!.hostname, 130, 89);

  let size = art === "printing-house" ? 88 : 116;
  let lines: string[];
  while (true) {
    ctx.font = `600 ${size}px Garamond`;
    lines = [""];
    for (const word of title.replace("& ", "&\u00a0").split(" ")) {
      const last = lines.length - 1;
      const line = lines[last] ? lines[last] + " " + word : word;
      if (lines[last] && ctx.measureText(line).width > 650) lines.push(word);
      else lines[last] = line;
    }
    if (lines.length * size <= 290 && lines.every(line => ctx.measureText(line).width <= 650)) break;
    if (size <= 36) throw new Error(`The social preview title is too long: ${title}`);
    size -= 2;
  }

  const bottom = 464;
  const leading = lines.length > 2 ? size * 1.08 : size;
  lines.forEach((line, i) => ctx.fillText(line, 64, bottom - (lines.length - 1 - i) * leading));
  ctx.fillStyle = "#ff721a";
  ctx.beginPath();
  ctx.arc(76 + ctx.measureText(lines.at(-1)!).width, bottom - size * 0.055, size * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "500 35px Garamond";
  ctx.fillStyle = "#f4d2ae";
  ctx.fillText(caption, 68, 552);
  const jpeg = await canvas.encode("jpeg", 90);
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg" } });
};
