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
const imageFromApp = () => {
  const seen = new Set<unknown>();
  const walk = (fiber: any): any => {
    if (!fiber || seen.has(fiber)) return undefined;
    seen.add(fiber);
    for (let hook = fiber.memoizedState; hook; hook = hook.next) {
      const value = hook.memoizedState;
      if (value?.getState && value?.commands) {
        return value.getState().document.pages[0].children.find((el: any) => el.type === 'image');
      }
    }
    return walk(fiber.child) ?? walk(fiber.sibling);
  };
  const key = Object.keys(host).find(name => name.startsWith('__reactFiber') || name.startsWith('__reactContainer'));
  return walk(key ? (host as any)[key] : undefined);
};
const layers = () =>
  [...host.querySelectorAll('aside div')]
    .filter(n => n.children.length === 0 && /^(rect|shape|line|image|group|text) · /.test(n.textContent ?? ''))
    .map(n => n.textContent!.trim());
const zoomText = () => {
  const select = host.querySelector<HTMLSelectElement>('select[aria-label="缩放比例"]')!;
  return select.selectedOptions[0].textContent;
};

it('未选中时编辑按钮禁用；少于 3 个元素时分布禁用', async () => {
  await expect.element(button('位置')).toBeDisabled();
  await expect.element(button('透明度')).toBeDisabled();
  await expect.element(button('复制 (⌘D)')).toBeDisabled();
  await page.getByText('text · text-1').click();
  await button('删除 (⌫)').click();
  await button('全选 (⌘A)').click();
  await button('位置').click();
  await expect.element(button('向上对齐')).toBeEnabled();
  await expect.element(button('垂直分布')).toBeDisabled();
});

it('复制、图层、分布、删除与撤销', async () => {
  await button('全选 (⌘A)').click();
  await button('复制 (⌘D)').click();
  await expect.poll(() => layers().length).toBe(6);

  await page.getByText('rect · rect-1').click();
  await button('位置').click();
  // 列表最上层在前；到顶/到底后对应按钮禁用
  await expect.element(button('置底')).toBeDisabled();
  await button('置顶').click();
  await expect.poll(() => layers()[0]).toBe('rect · rect-1');
  await expect.element(button('置顶')).toBeDisabled();
  await expect.element(button('上移一层')).toBeDisabled();
  await button('下移一层').click();
  await expect.poll(() => layers()[1]).toBe('rect · rect-1');
  await button('上移一层').click();
  await expect.poll(() => layers()[0]).toBe('rect · rect-1');
  await button('置底').click();
  await expect.poll(() => layers().at(-1)).toBe('rect · rect-1');
  await expect.element(button('下移一层')).toBeDisabled();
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
  await expect.poll(() => layers().length).toBe(6);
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

it('背景：透明度与渐变', async () => {
  const alpha = page.getByRole('slider', { name: '背景透明度' });
  await expect.element(alpha).toBeVisible();
  await alpha.fill('60');
  await expect.element(page.getByText('60%', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: '透明背景', exact: true }).click();
  await expect.element(alpha).toHaveValue('0');

  await button('渐变').click();
  await expect.element(page.getByRole('slider', { name: '渐变角度' })).toBeVisible();
  await page.getByRole('slider', { name: '渐变角度' }).fill('90');
  await expect.element(page.getByRole('spinbutton', { name: '渐变角度数值' })).toHaveValue(90);

  await page.getByRole('slider', { name: '渐变起点透明度' }).fill('40');
  await expect.element(page.getByText('画板将显示棋盘格底纹')).toBeVisible();
  await page.getByRole('combobox', { name: '渐变类型' }).selectOptions('radial');
  await expect.element(page.getByRole('slider', { name: '渐变角度' })).not.toBeInTheDocument();

  await button('纯色').click();
  await expect.element(page.getByRole('slider', { name: '背景透明度' })).toBeVisible();
  await button('撤销 (⌘Z)').click();
  // 撤销「切回纯色」后回到径向渐变，起点透明度仍为刚才设置的 40%
  await expect.element(page.getByRole('slider', { name: '渐变起点透明度' })).toHaveValue('40');
});

it('翻转、投影与图形样式', async () => {
  await expect.element(button('翻转')).toBeDisabled();
  await page.getByText('image · img-1').click();
  await button('翻转').click();
  await button('水平翻转').click();
  await expect.element(button('撤销 (⌘Z)')).toBeEnabled();
  await expect.element(button('填充')).not.toBeInTheDocument();
  await expect.element(button('圆角')).not.toBeInTheDocument();
  await expect.element(button('描边')).toBeInTheDocument();

  await page.getByText('rect · rect-1').click();
  await button('填充').click();
  await page.getByRole('slider', { name: '填充透明度' }).fill('50');
  await expect.element(page.getByRole('slider', { name: '填充透明度' })).toHaveValue('50');
  await button('描边').click();
  await button('虚线').click();
  await expect.element(page.getByRole('slider', { name: '描边宽度' })).toHaveValue('10');
  await expect.element(button('虚线')).toHaveAttribute('aria-pressed', 'true');
  await button('圆角').click();
  await page.getByRole('slider', { name: '圆角大小' }).fill('12');
  await button('投影').click();
  await page.getByRole('checkbox', { name: '启用投影' }).click();
  await page.getByRole('slider', { name: '水平偏移' }).fill('40');
  await expect.element(page.getByRole('slider', { name: '水平偏移' })).toHaveValue('40');
});

it('添加形状与替换形状', async () => {
  await button('+ 添加形状').click();
  await button('五角星').click();
  await expect.poll(() => layers()[0]).toMatch(/^shape · /);
  await button('替换形状').click();
  await button('对话气泡').click();
  await expect.element(button('撤销 (⌘Z)')).toBeEnabled();
});

it('导出 / 下载面板切换格式与导出', async () => {
  await button('导出 / 下载').click();
  await expect.element(button('下载 JSON')).toBeVisible();
  await button('下载 JSON').click();
  await expect.element(page.getByRole('status')).toHaveTextContent('已下载 design.json');

  await page.getByRole('combobox', { name: '导出格式' }).selectOptions('png');
  await expect.element(button('下载 PNG')).toBeVisible();
  await page.getByRole('combobox', { name: '导出倍率' }).selectOptions('2');
  await expect.element(page.getByText('尺寸：1440 × 960 px')).toBeVisible();
  await button('下载 PNG').click();
  await expect.element(page.getByRole('status')).toHaveTextContent('已下载 design.png');

  await page.getByRole('combobox', { name: '导出格式' }).selectOptions('svg');
  await button('下载 SVG').click();
  await expect.element(page.getByRole('status')).toHaveTextContent('已下载 design.svg');
});

it('绘制菜单：选箭头后在画布拖出直线，并可调整端点样式', async () => {
  await button('绘制').click();
  await button('箭头').click();
  await expect.element(button('取消绘制 (Esc)')).toBeVisible();
  const canvas = host.querySelector<HTMLCanvasElement>('canvas.upper-canvas')!;
  const box = canvas.getBoundingClientRect();
  const at = (x: number, y: number, buttons: number) => ({ bubbles: true, cancelable: true, button: 0, buttons, clientX: box.left + x, clientY: box.top + y });
  const cx = box.width / 2;
  const cy = box.height / 2;
  canvas.dispatchEvent(new MouseEvent('mousedown', at(cx - 60, cy, 1)));
  document.dispatchEvent(new MouseEvent('mousemove', at(cx + 60, cy + 40, 1)));
  document.dispatchEvent(new MouseEvent('mouseup', at(cx + 60, cy + 40, 0)));

  await expect.poll(() => layers()[0]).toMatch(/^line · /);
  await expect.element(button('绘制')).toBeVisible();
  await button('端点').click();
  await expect.element(page.getByLabelText('终点')).toHaveValue('triangle');
  await button('交换两端').click();
  await expect.element(page.getByLabelText('起点')).toHaveValue('triangle');
  await expect.element(page.getByLabelText('终点')).toHaveValue('none');
});

it('文字：回车进入编辑、键盘选中部分文字后单独设置样式，再接着输入', async () => {
  await page.getByText('text · text-1').click();
  await button('删除 (⌫)').click();
  await button('+ 添加文字').click();
  const canvas = host.querySelector<HTMLElement>('canvas.upper-canvas')!;
  // 新建文字的位置随机，用回车进入编辑（自动全选）；先让焦点离开“添加文字”按钮
  await page.getByText(/^text · /).click();
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => document.activeElement?.tagName).toBe('TEXTAREA');
  await userEvent.keyboard('Hello World');
  await userEvent.keyboard('{Home}{Shift>}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{/Shift}');
  await expect.element(page.getByText('作用于选中的文字')).toBeVisible();

  await button('删除线').click();
  await expect.element(button('删除线')).toHaveAttribute('aria-pressed', 'true');
  // 点击按钮不抢焦点，快捷键与方向键仍作用于文字
  expect(document.activeElement?.tagName).toBe('TEXTAREA');
  await userEvent.keyboard('{Meta>}b{/Meta}');
  await expect.element(button('粗体')).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabelText('字号', { exact: true }).fill('60');

  await userEvent.click(canvas, { position: { x: 5, y: 5 } });
  await expect.poll(() => host.querySelector('textarea')).toBeNull();
  await page.getByText(/^text · /).click();
  // 部分文字不同：字号显示混合，按钮不显示为开启
  await expect.element(page.getByLabelText('字号', { exact: true })).toHaveAttribute('placeholder', '混合');
  await expect.element(button('删除线')).toHaveAttribute('aria-pressed', 'false');
  await button('删除线').click();
  await expect.element(button('删除线')).toHaveAttribute('aria-pressed', 'true');

  await button('间距').click();
  await page.getByLabelText('行高', { exact: true }).fill('180');
  await page.getByLabelText('字间距', { exact: true }).fill('12');
  await expect.element(page.getByLabelText('行高滑杆')).toHaveValue('180');
  await expect.element(page.getByLabelText('字间距滑杆')).toHaveValue('12');
  await userEvent.keyboard('{Escape}');
  await button('自动换行').click();
  await expect.element(button('自动换行')).toHaveAttribute('aria-pressed', 'false');
});

it('文字：从字体列表选择字体，列表以各自字体显示', async () => {
  await button('+ 添加文字').click();
  await button('字体').click();
  const option = page.getByRole('option', { name: 'Pacifico' });
  await expect.element(option).toBeVisible();
  await expect.poll(() => [...document.fonts].find(f => f.family.includes('Pacifico'))?.status).toBe('loaded');
  await option.click();
  await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
  await button('字体').click();
  await expect.element(option).toHaveAttribute('aria-selected', 'true');
});

it('文字：描边开关与粗细', async () => {
  await button('+ 添加文字').click();
  await button('描边').click();
  const toggle = page.getByLabelText('启用描边');
  await expect.element(toggle).not.toBeChecked();
  await toggle.click();
  await expect.element(page.getByLabelText('描边粗细', { exact: true })).toBeVisible();
  await page.getByLabelText('描边粗细', { exact: true }).fill('6');
  await userEvent.keyboard('{Escape}');
  await button('描边').click();
  await expect.element(page.getByLabelText('启用描边')).toBeChecked();
  await expect.poll(() => (document.querySelector('input[aria-label="描边粗细"]') as HTMLInputElement | null)?.value).toBe('6');
});

it('大尺寸 PNG 自动分条导出，可以取消', async () => {
  await button('导出 / 下载').click();
  await page.getByLabelText('导出格式').selectOptions('png');
  await page.getByLabelText('导出倍率').selectOptions('20');
  await expect.element(page.getByText(/14400 × 9600 px.*分条导出/)).toBeVisible();
  await page.getByRole('button', { name: /^下载 PNG/ }).click();
  await button('取消').click();
  await expect.element(page.getByRole('status')).toHaveTextContent('已取消导出');
  await page.getByLabelText('导出格式').selectOptions('jpeg');
  await expect.element(page.getByText(/建议改用 PNG/)).toBeVisible();
});

it('图片：蒙版选择与清除', async () => {
  await page.getByText(/^image · /).click();
  await button('蒙版').click();
  await expect.element(button('无蒙版')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '圆形' }).click();
  const image = imageFromApp();
  expect(image.width).toBe(image.height);
  expect(image.mask).toEqual({ kind: 'ellipse' });
  await button('蒙版').click();
  await expect.element(button('无蒙版')).toHaveAttribute('aria-pressed', 'false');
  await button('无蒙版').click();
  await button('蒙版').click();
  await expect.element(button('无蒙版')).toHaveAttribute('aria-pressed', 'true');
});
