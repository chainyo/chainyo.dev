import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({ base: "./src/content/blog", pattern: "*.md" }),
  schema: ({ image }) => z.object({
    title: z.string().min(1),
    date: z.coerce.date(),
    summary: z.string().min(1),
    cover: image().optional(),
  }),
});

export const collections = { blog };
