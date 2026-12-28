import { github, linkedin, x } from "./atlas/profiles";

export const name = "Thomas Chaigneau";
export const job = "Founding Engineer";
export const company = "Material Difference";
export const writing = "Writing & talks";
export const handle = "@" + new URL(x.href).pathname.slice(1);

export function structuredData(url: URL, title: string, description: string, image: URL, date?: Date) {
  const author = {
    "@type": "Person",
    "@id": new URL("/#person", url),
    name,
    alternateName: "chainyo",
    url: url.origin + "/",
    sameAs: [github.href, linkedin.href, x.href],
  };
  const page = {
    "@context": "https://schema.org",
    url,
    name: title,
    description,
    inLanguage: "en",
    image,
  };
  if (url.pathname === "/") {
    return {
      ...page,
      "@type": "ProfilePage",
      mainEntity: {
        ...author,
        jobTitle: job,
        worksFor: { "@type": "Organization", name: company },
      },
    };
  }
  const blog = { "@type": "Blog", "@id": new URL("/blog#blog", url) };
  if (!date) return { ...page, ...blog, author };
  return {
    ...page,
    "@type": "BlogPosting",
    headline: title,
    datePublished: date.toISOString(),
    author,
    mainEntityOfPage: url,
    isPartOf: blog,
  };
}
