// Blog collection access by language. English posts come from `blog`, Spanish from `blogEs` (linked to the English post by
// `translationOf`). Every returned item has a language-independent `key` (the English slug) and its own `href`.
import { getCollection } from 'astro:content';

export async function getPosts(locale) {
  if (locale === 'es') {
    const posts = await getCollection('blogEs', ({ data }) => !data.draft);
    return posts.map((p) => ({ key: p.data.translationOf, slug: p.id, href: `/es/blog/${p.id}/`, data: p.data, entry: p }));
  }
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.map((p) => ({ key: p.id, slug: p.id, href: `/blog/${p.id}/`, data: p.data, entry: p }));
}
