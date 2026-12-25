import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

// 测试构建产物，避免复用或刷新开发者正在操作的页面。
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1320, height: 820 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(5000);
  await page.goto(server.resolvedUrls.local[0]);
  const click = name => page.getByRole('button', { name, exact: true }).click();
  const count = async n => assert.equal(await page.locator('[aria-live]').innerText(), `${n} 次`);
  async function documentJSON() {
    await click('文档 JSON');
    const json = JSON.parse(await page.getByLabel('设计稿内容').inputValue());
    await click('关闭');
    return json;
  }

  await page.locator('canvas.upper-canvas').waitFor();
  const original = await documentJSON();
  assert.equal(original.pages.length, 1);
  await click('图层');
  await click('落日');
  await click('放大');
  await click('适合窗口');
  await count(0);
  assert.deepEqual(await documentJSON(), original);

  // 拖动海报上的太阳，按下时只更新预览，松手才产生一次外部通知。
  const bounds = await page.locator('canvas.upper-canvas').boundingBox();
  const scale = 0.88 * Math.min(bounds.width / 800, bounds.height / 640);
  const x = bounds.x + bounds.width / 2 + 225 * scale;
  const y = bounds.y + bounds.height / 2 - 90 * scale;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 50, y + 10, { steps: 8 });
  await page.getByText('进行中', { exact: true }).waitFor();
  await count(0);
  await page.mouse.up();
  await page.getByText('1 次', { exact: true }).waitFor();
  assert.notEqual((await documentJSON()).pages[0].children.find(el => el.id === 'sun').x, 486);
  await click('撤销');
  await count(2);
  assert.deepEqual(await documentJSON(), original);
  await click('重做');
  await count(3);

  await click('新增页面');
  await count(4);
  await click('素材');
  await click('矩形');
  await click('复制');
  await click('删除');
  await count(7);
  const saved = await documentJSON();
  assert.equal(saved.pages[1].children.length, 1);
  assert.equal(saved.pages[1].children[0].type, 'rect');
  await page.getByLabel('当前页').selectOption({ index: 0 });
  await count(7);
  assert.deepEqual(await documentJSON(), saved);
  const download = page.waitForEvent('download');
  await click('导出 PNG');
  assert.equal((await download).suggestedFilename(), 'poster.png');
  await count(7);

  await page.setViewportSize({ width: 390, height: 800 });
  await click('文字');
  await count(8);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log('通过：UI 与会话隔离、拖拽预览、单次提交、历史、多页、JSON、PNG、窄屏。');
} finally {
  await browser?.close();
  await server.close();
}
