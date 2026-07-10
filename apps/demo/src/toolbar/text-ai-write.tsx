import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import type { Textbox } from '@ydesign/core';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { Popover, Button, Input, message } from '@ydesign/ui-react';
import { Pencil } from 'lucide-react';
import { translate } from '@ydesign/react-editor/utils/l10n';

type TextAiWriteProps = {
  store: StoreType;
  element: Textbox;
  elements: Textbox[];
};

/** 业务层：文字 AI 写作工具（Demo 用本地 mock，生产环境替换为真实 API） */
export const TextAiWrite = observer(({ store, element }: TextAiWriteProps) => {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      message.warning('请输入写作提示');
      return;
    }

    setLoading(true);
    try {
      // Demo：模拟 AI 返回。业务方在此调用自己的写作 API。
      await new Promise(resolve => setTimeout(resolve, 600));
      const generated = `【AI】${prompt.trim()}`;

      store.set({ text: generated }, element);
      message.success('已生成文案');
      setOpen(false);
      setPrompt('');
    } catch (e) {
      message.error(e instanceof Error ? e.message : '生成失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      placement="bottom-start"
      content={
        <div style={{ width: 280, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 13, color: 'var(--ydl-color-text-secondary)' }}>描述你想要的文案，AI 将替换当前文字内容</div>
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
          <Button variant="solid" tone="primary" block loading={loading} onClick={handleGenerate}>
            生成
          </Button>
        </div>
      }
    >
      <Button variant="ghost" tone="neutral" size="md" iconLeft={<Pencil size={16} />}>
        {translate('toolbar.aiText.aiWrite')}
      </Button>
    </Popover>
  );
});

/** 传给 <Toolbar components={...} /> 的业务工具栏扩展 */
export const toolbarComponents = {
  TextAiWrite,
};
