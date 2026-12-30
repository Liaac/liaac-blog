import { unified } from '@astrojs/markdown-remark';
import { visit } from 'unist-util-visit';

export const articleMarkdown = unified({
  rehypePlugins: [() => (tree) => {
    visit(tree, 'element', ({ tagName, properties }) => {
      if (tagName === 'pre') properties.dataPagefindWeight = '0.5';
    });
  }],
});
