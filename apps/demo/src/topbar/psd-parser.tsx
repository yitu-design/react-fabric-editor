import { Button } from '@ydesign/react-editor/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@ydesign/react-editor/components/ui/dialog';
import { Spinner } from '@ydesign/react-editor/components/ui/spinner';
import { toast } from '@ydesign/react-editor/components/ui/sonner';
import { Inbox } from 'lucide-react';
import { useRef, useState } from 'react';
import { psdToJson } from '@ydesign/psd-import';

import { useProject } from '../project';

interface PSDParserProps {
  visible: boolean;
  onClose: () => void;
  /** 解析并导入成功后回调（用于关闭上层「创建设计」弹窗） */
  onSuccess?: () => void;
}

export const PSDParser = ({ visible, onClose, onSuccess }: PSDParserProps) => {
  const [uploading, setUploading] = useState(false);
  const [popupHelpOpen, setPopupHelpOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const project = useProject();

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.psd')) {
      toast.error('仅支持 .psd 格式文件');
      return;
    }

    setUploading(true);
    const loadingToast = toast.loading('PSD 文件解析中，请稍候...');
    try {
      const pageName = file.name.replace(/\.psd$/i, '') || 'PSD';
      const document = await psdToJson({ psd: await file.arrayBuffer(), pageName });
      toast.success(`${file.name} 解析成功`);
      const url = await project.importPsd(document, file.name);
      if (!url) {
        onClose();
        onSuccess?.();
        return;
      }
      const newWindow = window.open(url, '_blank');
      if (!newWindow || newWindow.closed) setPopupHelpOpen(true);
      else {
        onClose();
        onSuccess?.();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '解析失败，请重试';
      toast.error(message);
      console.error(error);
    } finally {
      toast.dismiss(loadingToast);
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const requestClose = () => {
    if (uploading) {
      toast.warning('文件正在解析中，请稍候...');
      return;
    }
    onClose();
  };

  return (
    <>
      <Dialog
        open={visible}
        onOpenChange={open => {
          if (!open) requestClose();
        }}
      >
        <DialogContent className="max-w-[750px]">
          <DialogHeader>
            <DialogTitle>上传 PSD 文件</DialogTitle>
          </DialogHeader>
          <input
            ref={inputRef}
            type="file"
            accept=".psd"
            className="hidden"
            disabled={uploading}
            onChange={event => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
          <button
            type="button"
            disabled={uploading}
            className="flex min-h-72 w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-8 text-center transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => inputRef.current?.click()}
            onDragOver={event => event.preventDefault()}
            onDrop={event => {
              event.preventDefault();
              const file = event.dataTransfer.files?.[0];
              if (file && !uploading) void handleFile(file);
            }}
          >
            {uploading ? <Spinner className="size-12" /> : <Inbox size={60} />}
            <span>{uploading ? '解析中...' : '拖拽文件到此处上传或点击上传'}</span>
            <a
              href="https://www.yuque.com/meitumcp/vvtts5/gfv8e5"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline"
              onClick={event => event.stopPropagation()}
            >
              PSD文件导入规范
            </a>
          </button>
        </DialogContent>
      </Dialog>
      <Dialog open={popupHelpOpen} onOpenChange={setPopupHelpOpen}>
        <DialogContent className="max-w-[480px]">
          <DialogHeader>
            <DialogTitle>允许显示弹出窗口</DialogTitle>
            <DialogDescription>你需要授权本站在浏览器打开多个窗口。</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <p><b>第1步</b>：点击浏览器右侧顶部弹出的阻止程序图标。</p>
            <p><b>第2步</b>：点击始终允许显示弹出式窗口和进行重定向。</p>
            <p><b>第3步</b>：点击完成按钮，即可正常使用功能。</p>
          </div>
          <DialogFooter>
            <Button onClick={() => setPopupHelpOpen(false)}>我知道啦</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
