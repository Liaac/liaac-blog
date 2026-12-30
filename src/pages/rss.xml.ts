import rss from '@astrojs/rss';
import { getPosts, isDraft, personalMode, postUrl } from '../posts';
import { site } from '../site';

export async function GET() {
  // 本机开启草稿预览时，订阅源依然只包含定稿。
  const posts = (await getPosts()).filter(post => !isDraft(post));
  return rss({
    site: site.url,
    title: personalMode ? site.title : site.title + '（演示）',
    description: site.description,
    customData: '<language>zh-CN</language>',
    items: posts.map(post => ({
      title: post.data.title,
      link: postUrl(post),
      pubDate: post.data.date,
      description: post.data.summary,
      categories: [post.data.tag],
    })),
  });
}
