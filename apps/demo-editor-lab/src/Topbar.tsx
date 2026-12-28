import { useRef, useState } from 'react';
import { Braces, Download, X } from 'lucide-react';
import type { EditorProps } from '@ydesign/react-editor-lab';

export function Topbar({ store }: EditorProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const json = useRef<HTMLTextAreaElement>(null);
  const [exporting, setExporting] = useState(false);

  async function download() {
    setExporting(true);
    try {
      const blob = await store.editor.commands.exportImage({ format: 'png' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'poster.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (error) {
      window.alert(`导出失败：${error}`);
    } finally {
      setExporting(false);
    }
  }

  function showDocument() {
    json.current!.value = JSON.stringify(store.toJSON(), null, 2);
    dialog.current!.showModal();
    json.current!.focus();
  }

  return (
    <header>
      <strong>YDesign</strong>
      <span>编辑器实验室</span>
      <button onClick={showDocument}>
        <Braces />
        文档 JSON
      </button>
      <button className="primary" disabled={exporting} onClick={download}>
        <Download />
        {exporting ? '导出中…' : '导出 PNG'}
      </button>
      <dialog ref={dialog} aria-label="文档 JSON" onKeyDown={e => e.stopPropagation()}>
        <h2>
          store.toJSON()
          <button aria-label="关闭" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </h2>
        <textarea ref={json} aria-label="设计稿内容" readOnly />
      </dialog>
    </header>
  );
}
