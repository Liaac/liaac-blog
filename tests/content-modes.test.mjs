import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { site } from '../src/site.ts';
import { checkSearch } from './search.mjs';

test('演示、个人和空仓库连续构建时隔离文章、草稿、附件和索引', async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'liaac-test-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const root = join(temp, 'content');
  const out = join(temp, 'dist');
  const read = (file) => readFileSync(join(out, file), 'utf8');
  const exists = (file) => existsSync(join(out, file));

  function build(dir, expectedError) {
    const result = spawnSync(process.execPath, [
      'node_modules/astro/bin/astro.mjs', 'build', '--outDir', out,
    ], {
      encoding: 'utf8',
      env: { ...process.env, LIAAC_CONTENT_DIR: dir, LIAAC_PREVIEW_DRAFTS: 'true' },
    });
    if (result.error) throw result.error;
    const log = result.stdout + result.stderr;
    if (expectedError) {
      assert.notEqual(result.status, 0);
      assert.match(log, expectedError);
    } else {
      assert.equal(result.status, 0, log);
    }
  }

  for (const path of ['posts', 'drafts', 'assets/sample', 'assets/hidden']) {
    mkdirSync(join(root, path), { recursive: true });
  }
  const article = '---\ntitle: 模式验证\ndate: 2026-01-01\ntag: 项目\nsummary: 图文 & 测试数据\n---\n';
  writeFileSync(join(root, 'posts/sample.md'), article +
    '定稿标记\n\n![配图](../assets/sample/photo.svg)\n\n[附件](/assets/sample/file.txt)\n\n' +
    '`![示例](/assets/sample/unused.svg)`');
  writeFileSync(join(root, 'drafts/hidden.md'), article + '草稿标记\n\n![草稿](/assets/hidden/draft.svg)');
  writeFileSync(join(root, 'assets/sample/photo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  writeFileSync(join(root, 'assets/sample/file.txt'), '文章附件');
  writeFileSync(join(root, 'assets/sample/unused.svg'), '未引用');
  writeFileSync(join(root, 'assets/hidden/draft.svg'), '草稿图片');

  build(root);
  assert.deepEqual(readdirSync(join(out, 'posts')), ['sample']);
  assert.match(read('posts/sample/index.html'), /src="\/assets\/sample\/photo.svg"/);
  assert.equal(read('assets/sample/file.txt'), '文章附件');
  assert.ok(exists('assets/sample/photo.svg'));
  assert.ok(!exists('assets/sample/unused.svg') && !exists('assets/hidden'));
  const detail = read('posts/sample/index.html');
  const url = new URL('/posts/sample/', site.url).href;
  assert.ok(detail.includes(`rel="canonical" href="${url}"`));
  assert.ok(detail.includes(`property="og:url" content="${url}"`));
  assert.match(detail, /property="og:type" content="article"/);
  assert.match(detail, /property="article:published_time" content="2026-01-01T/);
  assert.ok(read('rss.xml').includes(`<link>${url}</link>`));
  assert.match(read('rss.xml'), /图文 &amp; 测试数据/);
  assert.doesNotMatch(read('rss.xml'), /演示|定稿标记|草稿标记|\/posts\/(hidden|hello)\//);
  assert.ok(read('robots.txt').includes(new URL('/sitemap-index.xml', site.url).href));
  for (const file of ['404.html', 'search/index.html']) {
    assert.match(read(file), /name="robots" content="noindex"/);
    assert.doesNotMatch(read(file), /rel="canonical"/);
  }
  for (const page of ['index', 'archives/index', 'projects/index', 'search/index']) {
    const html = read(page + '.html');
    assert.match(html, /模式验证/);
    assert.doesNotMatch(html, /草稿标记|示例站|\/posts\/(hidden|hello)\//);
  }
  assert.doesNotMatch(read('search/index.html'), /定稿标记|unused\.svg/);
  await checkSearch(out, ['sample'], [
    ['定稿标记', ['sample']], ['草稿标记', []], ['电费', []],
  ]);

  renameSync(join(root, 'posts/sample.md'), join(root, 'drafts/sample.md'));
  build(root);
  assert.ok(!exists('posts/sample/index.html') && !exists('assets/sample'));
  assert.ok(!exists('pagefind'));
  assert.doesNotMatch(read('rss.xml'), /<item>|模式验证/);
  assert.doesNotMatch(read('sitemap-0.xml'), /\/posts\//);
  assert.doesNotMatch(read('search/index.html'), /定稿标记|草稿标记|模式验证/);

  build('');
  assert.ok(exists('posts/hello/index.html'));
  assert.match(read('index.html'), /示例站/);
  assert.match(read('rss.xml'), /（演示）/);
  assert.equal(read('rss.xml').match(/<item>/g)?.length, 6);
  assert.doesNotMatch(read('search/index.html'), /定稿标记|草稿标记|插座上测到|curl --max-time|## 先看本机/);
  await checkSearch(out, ['choice', 'electricity', 'hello', 'librechat', 'markdown', 'tunnel'], [
    ['家庭服务器', ['electricity']], ['电费', ['electricity']], ['插座 功耗', ['electricity']],
    ['FRP', ['tunnel']], ['frp 端口', ['tunnel']], ['反向代理', ['tunnel']], ['curl', ['tunnel']],
    ['请求', ['librechat', 'tunnel']], ['域名', ['choice', 'tunnel']],
    ['域名', ['choice'], '随笔'], ['域名', [], '技术'], ['FRP', ['tunnel'], '项目'],
    ['FRP 功耗', []], ['FRP xyzunknown', []], ['下一篇', []], ['不存在的关键词', []],
  ]);

  build(join(temp, 'missing'), /LIAAC_CONTENT_DIR/);
  renameSync(join(root, 'drafts/sample.md'), join(root, 'posts/sample.md'));
  renameSync(join(root, 'assets/sample/photo.svg'), join(root, 'assets/sample/other.svg'));
  build(root, /photo\.svg/);

  writeFileSync(join(root, 'posts/sample.md'), article + '![误用草稿配图](../assets/hidden/draft.svg)');
  build(root, /hidden\/draft\.svg/);

  writeFileSync(join(root, 'posts/sample.md'), article + '[失效链接](/posts/missing/)');
  build(root, /站内链接或资源不存在/);
  writeFileSync(join(root, 'posts/sample.md'), article + '[缺少小节](#不存在的标题)');
  build(root, /锚点不存在/);
});
