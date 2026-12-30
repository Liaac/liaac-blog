import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync, mkdtempSync, readFileSync, rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkSearch } from './search.mjs';

test('验证演示文章的 Pagefind 索引和检索结果', async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'liaac-test-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const out = join(temp, 'dist');
  const read = (file) => readFileSync(join(out, file), 'utf8');
  const exists = (file) => existsSync(join(out, file));

  const result = spawnSync(process.execPath, [
    'node_modules/astro/bin/astro.mjs', 'build', '--outDir', out,
  ], {
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  const log = result.stdout + result.stderr;
  assert.equal(result.status, 0, log);

  assert.ok(exists('posts/hello/index.html'));
  assert.match(read('index.html'), /示例站/);
  assert.doesNotMatch(read('search/index.html'), /插座上测到|curl --max-time|## 先看本机/);
  await checkSearch(out, ['choice', 'electricity', 'hello', 'librechat', 'markdown', 'tunnel'], [
    ['家庭服务器', ['electricity']], ['电费', ['electricity']], ['插座 功耗', ['electricity']],
    ['FRP', ['tunnel']], ['frp 端口', ['tunnel']], ['反向代理', ['tunnel']], ['curl', ['tunnel']],
    ['请求', ['librechat', 'tunnel']], ['域名', ['choice', 'tunnel']],
    ['域名', ['choice'], '随笔'], ['域名', [], '技术'], ['FRP', ['tunnel'], '项目'],
    ['FRP 功耗', []], ['FRP xyzunknown', []], ['下一篇', []], ['不存在的关键词', []],
  ]);
});
