import { writePsd } from 'ag-psd';

// Node 转换测试和浏览器往返测试共用同一份文字层，不提交二进制样例。
export function buildMinimalPsd(): ArrayBuffer {
  return writePsd({
    width: 200,
    height: 100,
    children: [
      {
        name: 'Title',
        left: 10,
        top: 20,
        right: 160,
        bottom: 60,
        text: {
          text: 'Hello Ydesign',
          style: {
            font: { name: 'ArialMT' },
            fontSize: 24,
            fillColor: { r: 0, g: 0, b: 0 },
          },
        },
      },
    ],
  });
}
