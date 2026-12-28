import type { CommandHandler, EditorPlugin, PluginContext } from './types';

interface InstalledPlugin {
  plugin: EditorPlugin;
  cleanups: Array<() => void>;
}

/**
 * 插件管理器：
 * - 校验重复名称、缺失依赖、循环依赖、Renderer 名称不匹配、命令冲突
 * - 按拓扑顺序安装，安装失败时回滚已注册资源
 * - 卸载时按安装逆序清理
 */
export class PluginManager {
  private installed: InstalledPlugin[] = [];
  private commands = new Map<string, CommandHandler>();

  public installAll(
    plugins: readonly EditorPlugin[],
    createContext: (registerCommand: (name: string, handler: CommandHandler) => () => void, trackCleanup: (fn: () => void) => void) => PluginContext,
    rendererName: string | null
  ): void {
    const sorted = this.resolveOrder(plugins, rendererName);

    for (const plugin of sorted) {
      const cleanups: Array<() => void> = [];
      const trackCleanup = (fn: () => void) => {
        cleanups.push(fn);
      };

      const registerCommand = (name: string, handler: CommandHandler) => {
        if (this.commands.has(name)) {
          throw new Error(`Duplicate command "${name}" registered by plugin "${plugin.name}"`);
        }
        this.commands.set(name, handler);
        const unregister = () => {
          if (this.commands.get(name) === handler) {
            this.commands.delete(name);
          }
        };
        cleanups.push(unregister);
        return unregister;
      };

      try {
        const ctx = createContext(registerCommand, trackCleanup);
        const teardown = plugin.setup(ctx);
        if (typeof teardown === 'function') {
          cleanups.push(teardown);
        }
        this.installed.push({ plugin, cleanups });
      } catch (err) {
        // 当前插件失败：先清理它自己已注册的资源，再逆序回滚此前已安装的插件
        for (let i = cleanups.length - 1; i >= 0; i -= 1) {
          cleanups[i]();
        }
        this.destroy();
        throw err;
      }
    }
  }

  public getCommand(name: string): CommandHandler | undefined {
    return this.commands.get(name);
  }

  public getCommandsProxy(): Record<string, CommandHandler> {
    const commands = this.commands;
    return new Proxy(
      {},
      {
        get(_target, prop: string) {
          const fn = commands.get(prop);
          if (!fn) {
            throw new Error(`Command "${prop}" is not registered`);
          }
          return fn;
        },
        has(_target, prop: string) {
          return commands.has(prop);
        },
        ownKeys() {
          return Array.from(commands.keys());
        },
        getOwnPropertyDescriptor(_target, prop: string) {
          if (!commands.has(prop)) return undefined;
          return { enumerable: true, configurable: true, value: commands.get(prop) };
        },
      }
    );
  }

  public getInstalledNames(): string[] {
    return this.installed.map(item => item.plugin.name);
  }

  public destroy(): void {
    for (let i = this.installed.length - 1; i >= 0; i -= 1) {
      const { cleanups } = this.installed[i];
      for (let j = cleanups.length - 1; j >= 0; j -= 1) {
        cleanups[j]();
      }
    }
    this.installed = [];
    this.commands.clear();
  }

  private resolveOrder(plugins: readonly EditorPlugin[], rendererName: string | null): EditorPlugin[] {
    const byName = new Map<string, EditorPlugin>();
    for (const plugin of plugins) {
      if (byName.has(plugin.name)) {
        throw new Error(`Duplicate plugin name "${plugin.name}"`);
      }
      if (plugin.renderer && plugin.renderer !== rendererName) {
        throw new Error(
          `Plugin "${plugin.name}" requires renderer "${plugin.renderer}", but current renderer is "${rendererName ?? 'none'}"`
        );
      }
      byName.set(plugin.name, plugin);
    }

    const visiting = new Set<string>();
    const visited = new Set<string>();
    const result: EditorPlugin[] = [];

    const visit = (plugin: EditorPlugin) => {
      if (visited.has(plugin.name)) return;
      if (visiting.has(plugin.name)) {
        throw new Error(`Circular plugin dependency detected at "${plugin.name}"`);
      }
      visiting.add(plugin.name);
      for (const depName of plugin.dependencies ?? []) {
        const dep = byName.get(depName);
        if (!dep) {
          throw new Error(`Plugin "${plugin.name}" depends on missing plugin "${depName}"`);
        }
        visit(dep);
      }
      visiting.delete(plugin.name);
      visited.add(plugin.name);
      result.push(plugin);
    };

    for (const plugin of plugins) {
      visit(plugin);
    }
    return result;
  }
}
