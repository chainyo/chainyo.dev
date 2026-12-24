import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { posts } from "../blog/posts";

export const GET: APIRoute = async ({ site }) => rss({
  title: "Thomas Chaigneau",
  description: "Essays on software, machine learning and infrastructure.",
  site: site!,
  trailingSlash: false,
  items: (await posts()).map(({ id, data }) => ({
    title: data.title,
    pubDate: data.date,
    description: data.summary,
    link: "/blog/" + id,
  })),
});
