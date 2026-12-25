import type { StoreType } from '../model/store';
import type { FontResource, TextElement } from '@ydesign/core';
import { v4 as uuid } from 'uuid';
import { useActivePage, useEditorState } from '../hooks';
import { localFileToURL } from '@/utils/file';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import styled from 'styled-components';
import { ImagesGrid } from './images-grid';
import { Upload, Trash } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { translate } from '@/utils/l10n';

interface TextTemplateItem {
  url: string;
  text: string;
  fontFamily: string;
  fontSize: number;
}

const TextContainer = styled.div`
  height: calc(100vh - 125px);
  display: flex;
  flex-direction: column;

  .dark & .polotno-text-preview-plain {
    filter: invert(1);
  }
`;

const FontContainer = styled.div`
  height: 100px;
  cursor: pointer;
  box-shadow: 0 0 5px rgba(16, 22, 26, 0.3);
  border-radius: 6px;
  background-color: rgba(0, 0, 0, 0.4);
  position: relative;
  font-size: 25px;
  display: flex;
  justify-content: center;
  align-content: center;
  flex-direction: column;
  text-align: center;
  color: white;
  margin-bottom: 10px;
  user-select: none;
`;

const FontItem = observer(({ font, onSelect, onRemove }: { font: FontResource; onRemove: () => void; onSelect: () => void }) => {
  return (
    <FontContainer style={{ fontFamily: font.fontFamily }} className="polotno-font-item" onClick={onSelect}>
      {font.fontFamily + ' text'}
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-0 bottom-0 text-white hover:bg-white/10 hover:text-white"
        aria-label="删除字体"
        onClick={e => {
          e.stopPropagation();
          onRemove();
        }}
      >
        <Trash size={16} />
      </Button>
    </FontContainer>
  );
});

const TextButton = (props: Omit<ComponentProps<typeof Button>, 'onSelect'> & { onSelect: () => void }) => {
  const { onSelect, children, ...rest } = props;
  return (
    <Button
      variant="ghost"
      className="polotno-close-panel w-full"
      onClick={onSelect}
      {...rest}
    >
      {children}
    </Button>
  );
};

export const TextPanel = observer(({ store, templates = [] }: { store: StoreType; templates?: TextTemplateItem[] }) => {
  const [mode, setMode] = useState('text');
  const fileRef = useRef<HTMLInputElement>(null);
  const page = useActivePage(store);
  const fonts = useEditorState(state => state.document.fonts, store);
  const { commands } = store.editor;

  useEffect(() => {
    const families = mode === 'text' ? ['Roboto'] : fonts.map(font => font.fontFamily);
    void Promise.allSettled(families.map(family => commands.loadFont(family)));
  }, [commands, fonts, mode]);

  const addText = ({ text, fontSize, fontFamily }: Pick<TextElement, 'text' | 'fontSize' | 'fontFamily'>) => {
    const size = (page.width + page.height) / 2160;
    const scaledFontSize = Math.min(fontSize * size, Math.min(page.width, page.height) / 3);
    const id = uuid();
    commands.addText({
      id, text, fontFamily,
      x: page.width / 4,
      y: (page.height - scaledFontSize) / 2,
      width: page.width / 2,
      height: scaledFontSize,
      fontSize: scaledFontSize,
      splitByGrapheme: true,
    });
    commands.select([id]);
  };

  const items = [
    {
      key: 'text',
      label: translate('sidePanel.text'),
      children: (
        <TextContainer>
          <TextButton
            style={{ marginBottom: '5px', width: '100%', fontSize: '25px', fontFamily: 'Roboto', padding: '20px 0' }}
            onSelect={() => {
              addText({ text: translate('sidePanel.headerText'), fontSize: 76, fontFamily: 'Roboto' });
            }}
          >
            {translate('sidePanel.createHeader')}
          </TextButton>
          <TextButton
            style={{ marginBottom: '5px', width: '100%', fontSize: '18px', fontFamily: 'Roboto', padding: '20px 0' }}
            onSelect={() => {
              addText({ text: translate('sidePanel.subHeaderText'), fontSize: 44, fontFamily: 'Roboto' });
            }}
          >
            {translate('sidePanel.createSubHeader')}
          </TextButton>
          <TextButton
            style={{ marginBottom: '5px', width: '100%', fontSize: '14px', fontFamily: 'Roboto', padding: '20px 0' }}
            onSelect={() => {
              addText({ text: translate('sidePanel.bodyText'), fontSize: 30, fontFamily: 'Roboto' });
            }}
          >
            {translate('sidePanel.createBody')}
          </TextButton>
          <ImagesGrid<TextTemplateItem>
            shadowEnabled={false}
            images={templates}
            getPreview={e => {
              return e.url;
            }}
            isLoading={false}
            error={false}
            onSelect={addText}
            itemHeight={150}
            spacing={10}
          />
        </TextContainer>
      ),
    },
    {
      key: 'myFonts',
      label: translate('sidePanel.myFonts'),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100% - 50px)' }}>
          <div>
            <Button
              className="w-full"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={16} />
              {translate('sidePanel.uploadFont')}
            </Button>
            <input
              type="file"
              accept=".ttf, .otf, .woff, .woff2, .eot"
              ref={fileRef}
              style={{ display: 'none' }}
              onChange={async e => {
                const { target } = e;
                const file = target.files?.[0];
                if (file) {
                  const toastId = toast.loading('正在加载字体…');
                  try {
                    const url = await localFileToURL(file);
                    if (typeof url !== 'string') throw new Error('Invalid font data');
                    const fontFamily = file.name.replace(/\.[^.]+$/, '');
                    commands.addFont({ fontFamily, name: fontFamily, url });
                    await commands.loadFont(fontFamily);
                    toast.success('字体已添加', { id: toastId });
                  } catch {
                    toast.error('字体加载失败', { id: toastId });
                  } finally {
                    target.value = '';
                  }
                }
              }}
            />
          </div>
          <div style={{ paddingTop: '20px', overflow: 'auto', height: '100%' }}>
            {fonts.map(font => (
              <FontItem
                key={font.fontFamily}
                font={font}
                onSelect={() => {
                  addText({ fontSize: 80, text: 'Cool text', fontFamily: font.fontFamily });
                }}
                onRemove={() => {
                  if (!commands.removeFont(font.fontFamily)) toast.error('文档中仍在使用此字体，请先替换。');
                }}
              />
            ))}
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="flex h-full flex-col">
      <Tabs value={mode} onValueChange={setMode} className="min-h-0 flex-1">
        <TabsList className="grid w-full grid-cols-2">
          {items.map(item => (
            <TabsTrigger key={item.key} value={item.key}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {items.map(item => (
          <TabsContent key={item.key} value={item.key} className="min-h-0 overflow-hidden">
            {item.children}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
});
