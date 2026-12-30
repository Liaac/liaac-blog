import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;
export const personalMode = Boolean(import.meta.env.LIAAC_CONTENT_DIR?.trim());
export const isDraft = (post: Post) => post.filePath?.split('/').at(-2) === 'drafts';
export const dateText = (p: Post) => p.data.date.toISOString().slice(0, 10);
export function readingTime(p: Post) {
  const count = p.body?.match(/[\u3400-\u9fff]|[a-zA-Z0-9]+/g)?.length ?? 0;
  return Math.max(1, Math.ceil(count / 350));
}
export async function getPosts() {
  const all = await getCollection('posts');
  return all.sort((a,b) => b.data.date.valueOf() - a.data.date.valueOf());
}
export function toItem(post: Post) {
  return { url:'/posts/'+post.id+'/', title:post.data.title, summary:post.data.summary,
    date:dateText(post), tag:post.data.tag };
}
export type Item = ReturnType<typeof toItem>;
