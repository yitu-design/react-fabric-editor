import { useState } from 'react';
import type { TextElement } from '@ydesign/core';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { Button } from '@ydesign/react-editor/components/ui/button';
import { Input } from '@ydesign/react-editor/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@ydesign/react-editor/components/ui/popover';
import { toast } from '@ydesign/react-editor/components/ui/sonner';
import { Pencil } from 'lucide-react';
import { useSelection } from '@ydesign/react-editor/hooks';
import { translate } from '@ydesign/react-editor/utils/l10n';

type TextAiWriteProps = {
  store: StoreType;
  element: TextElement;
  elements: TextElement[];
};

/** 业务层：文字 AI 写作工具（Demo 用本地 mock，生产环境替换为真实 API） */
export function TextAiWrite({ store, element }: TextAiWriteProps) {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const { selectionIds } = useSelection(store);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.warning('请输入写作提示');
      return;
    }

    setLoading(true);
    try {
      // Demo：模拟 AI 返回。业务方在此调用自己的写作 API。
      await new Promise(resolve => setTimeout(resolve, 600));
      const generated = `【AI】${prompt.trim()}`;

      store.editor.commands.updateElement(element.id, { text: generated });
      toast.success('已生成文案');
      setOpen(false);
      setPrompt('');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '生成失败');
    } finally {
      setLoading(false);
    }
  };

  // updateElement 只能修改页面顶层元素，组内文字不提供 AI 写作
  if (!selectionIds.includes(element.id)) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="ghost" />}>
        <Pencil size={16} />
        {translate('toolbar.aiText.aiWrite')}
      </PopoverTrigger>
      <PopoverContent align="start" side="bottom" className="w-[280px]">
        <div className="flex flex-col gap-3">
          <div style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>描述你想要的文案，AI 将替换当前文字内容</div>
          <Input
            value={prompt}
            placeholder="例如：写一句夏日促销标语"
            onChange={e => setPrompt(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleGenerate();
              }
            }}
          />
          <Button className="w-full" disabled={loading} onClick={handleGenerate}>
            {loading ? '生成中...' : '生成'}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
