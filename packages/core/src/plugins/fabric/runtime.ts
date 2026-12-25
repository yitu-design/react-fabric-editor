import type { Canvas } from 'fabric';
import EventManager from '../../event-manager';
import type { FabricHandlers, HandlerHost } from '../../handlers/Base';
import type { FabricRenderer } from '../../renderer/fabric/fabric-renderer';

export interface FabricHandlerRuntime {
  readonly canvas: Canvas;
  readonly events: EventManager;
  readonly handlers: FabricHandlers;
  readonly host: HandlerHost;
}

const runtimeMap = new WeakMap<FabricRenderer, FabricHandlerRuntime>();

/** 同一画布上的 Fabric 插件共用一份上下文，Handler 之间通过 `this.editor.xxxHandler` 协作 */
export function getFabricHandlerRuntime(renderer: FabricRenderer, canvas: Canvas): FabricHandlerRuntime {
  const existing = runtimeMap.get(renderer);
  if (existing?.canvas === canvas) return existing;

  const canvasContainer = renderer.getContainer();
  if (!canvasContainer) throw new Error('Fabric handlers require a mounted renderer.');
  const events = new EventManager();
  const handlers: FabricHandlers = {};
  const host: HandlerHost = {
    canvasContainer,
    on: events.on.bind(events),
    off: events.off.bind(events),
    emit: events.emit.bind(events),
    // 插件可单独装卸，每次访问都取当前实例
    get workareaHandler() {
      return handlers.workareaHandler;
    },
  };
  const runtime = { canvas, events, handlers, host };
  runtimeMap.set(renderer, runtime);
  return runtime;
}
