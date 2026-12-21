import type { Canvas } from 'fabric';
import { defaultEditorConfig } from '../../common/constants';
import type { EditorConfig } from '../../common/interfaces';
import EventManager from '../../event-manager';
import { State } from '../../state';
import type { FabricRenderer } from '../../renderer/fabric/fabric-renderer';

export interface FabricHandlerRuntime {
  readonly canvas: Canvas;
  readonly config: EditorConfig;
  readonly state: State;
  readonly events: EventManager;
  readonly handlers: Record<string, any>;
  readonly editorProxy: Record<string, any>;
}

const runtimeMap = new WeakMap<FabricRenderer, FabricHandlerRuntime>();

/**
 * 为同一个 FabricRenderer 实例按需创建并共享一份 Handler 运行时上下文，
 * 使已封装的 Fabric Handler 插件之间可以像在旧 Editor 上一样通过 `this.editor.xxxHandler` 协作，
 * 同时支持按需注册与卸载单个 Handler 插件。
 */
export function getOrCreateFabricHandlerRuntime(
  renderer: FabricRenderer,
  canvas: Canvas,
  configOverrides?: Partial<EditorConfig>
): FabricHandlerRuntime {
  const existing = runtimeMap.get(renderer);
  if (existing && existing.canvas === canvas) {
    return existing;
  }

  const events = new EventManager();
  const state = new State();
  const config: EditorConfig = {
    ...defaultEditorConfig,
    ...configOverrides,
    size: {
      width: canvas.getWidth(),
      height: canvas.getHeight(),
      ...configOverrides?.size,
    },
    workareaConfig: {
      ...defaultEditorConfig.workareaConfig,
      ...configOverrides?.workareaConfig,
    },
  };

  const handlers: Record<string, any> = {};
  const editorProxy: Record<string, any> = new Proxy(
    {
      canvas,
      canvasContainer: renderer.getContainer(),
      config,
      state,
      on: events.on.bind(events),
      off: events.off.bind(events),
      emit: events.emit.bind(events),
      destroy: () => renderer.destroy(),
    },
    {
      get(target, prop: string) {
        if (prop in handlers) return handlers[prop];
        return (target as any)[prop];
      },
      set(target, prop: string, value: any) {
        handlers[prop] = value;
        (target as any)[prop] = value;
        return true;
      },
    }
  );

  const runtime: FabricHandlerRuntime = {
    canvas,
    config,
    state,
    events,
    handlers,
    editorProxy,
  };
  runtimeMap.set(renderer, runtime);
  return runtime;
}
