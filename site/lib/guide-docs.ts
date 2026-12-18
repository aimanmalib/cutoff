import guideDocs from "@/data/guide-docs.json";

// Repository documents the judges' guide links to (data/guide-docs.json): file name in docs/ → slug under /judges.
export const docs = guideDocs.docs as Record<string, string>;
export const slugs = Object.values(docs);

/** Where a link of the guide goes on the site: a listed repository document opens its /judges page; anything else is unchanged. */
export const siteHref = (href: string) => (docs[href] ? `/judges/${docs[href]}` : href);
