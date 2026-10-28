import { useState } from 'react';
import { ReactFabric, ReactFabricProvider, Rect, Text, useReactFabric } from '@cs-open/react-fabric';

type Point = {
  left: number;
  top: number;
};

/**
 * Fabric 6 对象事件名是 mousedown，画布事件名才是 mouse:down。
 * 这个库把 onMouseDown 转成 mouse:down，把 onMousedown 转成 mousedown。
 * 绑在矩形上要用 onMousedown，绑在 ReactFabric 上才用 onMouseDown。
 */
export default function App() {
  return (
    <ReactFabricProvider>
      <Demo />
    </ReactFabricProvider>
  );
}

function Demo() {
  const [count, setCount] = useState(0);
  const [readAtClick, setReadAtClick] = useState<number | null>(null);
  const [box, setBox] = useState<Point>({ left: 72, top: 88 });

  return (
    <div className="page">
      <p className="kicker">apps/demo-react-fabric</p>
      <h1>声明式组件把 Fabric 事件接回 React</h1>
      <p className="lead">
        先把计数加几下，再点蓝色矩形。按下时读到的数应该就是当前计数。拖完蓝色矩形松手，右边的位置会写成松手后的坐标。绿色矩形用 defaultLeft，位置留在 Fabric 里，React 不跟踪。
      </p>
      <div className="layout">
        <div className="stage">
          <ReactFabric backgroundColor="#ffffff" selection zoomable panAble minManualZoom={0.4} maxManualZoom={3}>
            <Rect
              left={box.left}
              top={box.top}
              width={180}
              height={110}
              rx={14}
              ry={14}
              fill="#2563eb"
              onMousedown={() => {
                setReadAtClick(count);
              }}
              onModified={(event) => {
                const target = event.target;
                if (!target) return;
                setBox({
                  left: Math.round(target.left ?? box.left),
                  top: Math.round(target.top ?? box.top),
                });
              }}
            />
            <Rect defaultLeft={360} defaultTop={250} defaultWidth={140} defaultHeight={140} rx={14} ry={14} fill="#059669" />
            <Text left={300} top={78} text="点蓝色矩形" fontSize={32} fill="#111827" fontFamily="system-ui, sans-serif" selectable={false} evented={false} />
          </ReactFabric>
        </div>
        <aside className="panel">
          <section className="card">
            <h2>闭包里的最新值</h2>
            <p>蓝色矩形的 onMousedown 直接读组件里的 count。父组件每次渲染都会把新函数交回去，库会卸掉旧监听再绑上这份函数。</p>
            <div className="row">
              <span>当前 count</span>
              <strong data-testid="count">{count}</strong>
            </div>
            <div className="row">
              <span>按下时读到</span>
              <strong className="value" data-testid="read-at-click">
                {readAtClick === null ? '还没点' : readAtClick}
              </strong>
            </div>
            <div className="actions">
              <button type="button" onClick={() => setCount((value) => value + 1)}>
                count + 1
              </button>
            </div>
          </section>
          <section className="card">
            <h2>受控几何</h2>
            <p>left / top 来自 React state。拖拽过程中不回写，松手的 modified 才提交，避免每一帧都 setState 把 Fabric 的拖拽打断。</p>
            <div className="row">
              <span>蓝色矩形</span>
              <strong data-testid="box">
                {box.left}, {box.top}
              </strong>
            </div>
          </section>
          <ZoomCard />
        </aside>
      </div>
    </div>
  );
}

function ZoomCard() {
  const { zoom, zoomIn, zoomOut, resetViewport, getCanvas } = useReactFabric();

  // 库自带的 zoomIn 只在有 backgroundImage 时才改画布变换。
  // 这里按同样的步进自己 zoomToPoint，数字仍走它的 zustand。
  const bump = (delta: number) => {
    const canvas = getCanvas();
    if (!canvas) return;
    const next = Math.min(3, Math.max(0.4, canvas.getZoom() + delta));
    canvas.zoomToPoint(canvas.getCenterPoint(), next);
    canvas.requestRenderAll();
    if (delta > 0) zoomIn();
    else zoomOut();
  };

  return (
    <section className="card">
      <h2>视口存在库自己的 zustand</h2>
      <p className="hint">滚轮缩放时，处理函数里用 store.getState() 读 zoomable、panAble，不依赖渲染当时闭包里的那份值。</p>
      <div className="row">
        <span>zoom</span>
        <strong data-testid="zoom">{Math.round(zoom * 100)}%</strong>
      </div>
      <div className="actions">
        <button type="button" onClick={() => bump(0.2)}>
          放大
        </button>
        <button type="button" onClick={() => bump(-0.2)}>
          缩小
        </button>
        <button type="button" onClick={() => resetViewport()}>
          重置
        </button>
      </div>
    </section>
  );
}
