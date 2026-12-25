import { useLayoutEffect, useRef } from 'react';
import type { EditorProps } from './hooks';

export function Workspace({ store }: EditorProps) {
  const container = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = container.current!;
    const unmount = store.editor.mount(node);
    const fit = () => store.editor.commands.zoomToFit();
    const resize = new ResizeObserver(fit);
    resize.observe(node);
    fit();
    return () => {
      resize.disconnect();
      unmount();
    };
  }, [store]);
  return <div className="ydl-workspace" ref={container} />;
}
