import { getCollection, type CollectionEntry } from "astro:content";

export async function posts() {
  const entries = await getCollection("blog");
  return entries.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function readingTime(post: CollectionEntry<"blog">) {
  return Math.max(1, Math.ceil((post.body ?? "").trim().split(/\s+/).length / 220));
}

export const publicationDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "UTC",
});
