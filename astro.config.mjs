import { defineConfig, sharpImageService } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://chainyo.dev",
  trailingSlash: "never",
  build: { format: "file", inlineStylesheets: "always" },
  image: { service: sharpImageService({ avif: { effort: 6 } }) },
  integrations: [sitemap()],
  markdown: {
    shikiConfig: {
      theme: "github-dark-dimmed",
      transformers: [{
        name: "expandable-code",
        root(root) {
          const meta = this.options.meta?.__raw ?? "";
          const title = meta.match(/title="([^"]+)"/)?.[1] ?? this.options.lang;
          const preview = this.source.split("\n").find(line => line.trim() && line !== "---");
          root.children = [{
            type: "element", tagName: "details",
            properties: { className: ["snippet"], open: meta.includes("collapsible=false") },
            children: [
              {
                type: "element", tagName: "summary", properties: {},
                children: [
                  { type: "text", value: title },
                  { type: "element", tagName: "small", properties: {},
                    children: [{ type: "text", value: preview ?? "" }] },
                ],
              },
              ...root.children,
            ],
          }];
        },
      }],
    },
  },
});
