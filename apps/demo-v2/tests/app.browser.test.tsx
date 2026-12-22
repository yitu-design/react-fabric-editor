/** 挂载真实 Demo，用真实指针点击 UI，从界面可见结果断言 */
import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { App } from '../src/App';

let root: Root;
let host: HTMLElement;

beforeEach(async () => {
  host = document.createElement('div');
  document.body.style.margin = '0';
  document.body.appendChild(host);
  root = createRoot(host);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
  await expect.element(button('全选 (⌘A)')).toBeVisible();
});

afterEach(() => {
  root.unmount();
  host.remove();
});

const button = (name: string) => page.getByRole('button', { name, exact: true });
const layers = () =>
  [...host.querySelectorAll('aside div')]
    .filter(n => n.children.length === 0 && /^(rect|image|group) · /.test(n.textContent ?? ''))
    .map(n => n.textContent!.trim());
const zoomText = () => {
  const select = host.querySelector<HTMLSelectElement>('select[aria-label="缩放比例"]')!;
  return select.selectedOptions[0].textContent;
};

it('未选中时编辑按钮禁用；少于 3 个元素时分布禁用', async () => {
  await expect.element(button('位置')).toBeDisabled();
  await expect.element(button('透明度')).toBeDisabled();
  await expect.element(button('复制 (⌘D)')).toBeDisabled();
  await button('全选 (⌘A)').click();
  await button('位置').click();
  await expect.element(button('向上对齐')).toBeEnabled();
  await expect.element(button('垂直分布')).toBeDisabled();
});

it('复制、图层、分布、删除与撤销', async () => {
  await button('全选 (⌘A)').click();
  await button('复制 (⌘D)').click();
  await expect.poll(() => layers().length).toBe(4);

  await page.getByText('rect · rect-1').click();
  await button('位置').click();
  await button('置顶').click();
  await expect.poll(() => layers().at(-1)).toBe('rect · rect-1');
  await button('置底').click();
  await expect.poll(() => layers()[0]).toBe('rect · rect-1');
  await userEvent.keyboard('{Escape}');
  await expect.element(button('置顶')).not.toBeInTheDocument();

  await button('全选 (⌘A)').click();
  await button('位置').click();
  for (const name of ['垂直分布', '水平分布', '向上对齐', '垂直居中', '向下对齐', '向左对齐', '水平居中', '向右对齐']) {
    const revision = () => Number(/Revision: (\d+)/.exec(host.textContent ?? '')![1]);
    const before = revision();
    await button(name).click();
    await expect.poll(revision, { message: name }).toBeGreaterThan(before);
  }

  await button('删除 (⌫)').click();
  await expect.poll(() => layers().length).toBe(0);
  await button('撤销 (⌘Z)').click();
  await expect.poll(() => layers().length).toBe(4);
});

it('透明度滑杆修改选中元素，可撤销', async () => {
  await page.getByText('rect · rect-1').click();
  await button('透明度').click();
  const slider = page.getByRole('slider', { name: '透明度数值' });
  await slider.fill('40');
  await expect.element(page.getByText('40%', { exact: true })).toBeVisible();
  await button('撤销 (⌘Z)').click();
  await button('透明度').click();
  await expect.element(slider).toHaveValue('100');
});

it('底部缩放条', async () => {
  await button('实际尺寸').click();
  await expect.poll(zoomText).toBe('100%');
  await button('放大').click();
  await expect.poll(zoomText).toBe('120%');
  await button('缩小').click();
  await expect.poll(zoomText).toBe('100%');
  await page.getByRole('combobox', { name: '缩放比例' }).selectOptions('50%');
  await expect.poll(zoomText).toBe('50%');
  await button('适合屏幕').click();
  await expect.poll(zoomText).not.toBe('50%');
});
