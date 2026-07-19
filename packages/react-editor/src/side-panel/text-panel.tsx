import type { StoreType } from '../model/store';
import type { FONT } from '@/utils/fonts';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import styled from 'styled-components';
import { ImagesGrid } from './images-grid';
import { Upload, Trash } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { translate } from '@/utils/l10n';

// import { isMobile } from '@/utils/screen';

interface TextTemplateItem {
  url: string;
  [key: string]: any;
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

const toBase64 = (data: any): Promise<string | ArrayBuffer | null> =>
  new Promise((resolve, reject) => {
    const a = new FileReader();
    a.readAsDataURL(data);
    a.onload = () => {
      resolve(a.result);
    };

    a.onerror = e => {
      reject(e);
    };
  });

const FontItem = observer(({ font, onSelect, onRemove }: { font: FONT; onRemove: () => void; onSelect: () => void }) => {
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

const TextButton = (props: any) => {
  const { onSelect, children, ...rest } = props;
  return (
    <Button
      variant="ghost"
      className="polotno-close-panel w-full"
      onClick={() => {
        if (onSelect) {
          onSelect();
        }
      }}
      {...rest}
    >
      {children}
    </Button>
  );
};

export const TextPanel = observer(({ store }: { store: StoreType }) => {
  const [mode, setMode] = useState('text');

  useEffect(() => {
    store.loadFont('Roboto');
  }, []);
  useEffect(() => {
    store.fonts.forEach(t => store.loadFont(t.fontFamily));
  }, [store.fonts]);

  const onChange = (key: string) => {
    setMode(key);
  };

  const addText = (options: { text: string; fontSize: number; fontFamily: string; width?: number; left?: number; top?: number }) => {
    const size = (store.width + store.height) / 2160;
    // 缩放后的字号不能超过画布短边的 1/3，确保小画布时文字合理
    const minSide = Math.min(store.width, store.height);
    const scaledFontSize = Math.min(options.fontSize * size, minSide / 3);
    const textWidth = options.width || store.width / 2;
    const x = options.left ?? store.width / 2 - textWidth / 2;
    const y = options.top ?? store.height / 2 - scaledFontSize / 2;

    store.addElement(
      Object.assign(Object.assign({ type: 'textbox', fontFamily: 'Roboto' }, options), {
        left: x,
        top: y,
        width: textWidth,
        fontSize: scaledFontSize,
        splitByGrapheme: true,
      })
    );
  };

  const items = [
    {
      key: 'text',
      label: translate('sidePanel.text'),
      children: (
        <TextContainer>
          <TextButton
            style={{ marginBottom: '5px', width: '100%', fontSize: '25px', fontFamily: 'Roboto', padding: '20px 0' }}
            onSelect={(e: any) => {
              console.log('e ---> Header', e);
              addText({ text: translate('sidePanel.headerText'), fontSize: 76, fontFamily: 'Roboto' });
            }}
          >
            {translate('sidePanel.createHeader')}
          </TextButton>
          <TextButton
            style={{ marginBottom: '5px', width: '100%', fontSize: '18px', fontFamily: 'Roboto', padding: '20px 0' }}
            onSelect={(e: any) => {
              console.log('e ---> Sub Header', e);
              addText({ text: translate('sidePanel.subHeaderText'), fontSize: 44, fontFamily: 'Roboto' });
            }}
          >
            {translate('sidePanel.createSubHeader')}
          </TextButton>
          <TextButton
            style={{ marginBottom: '5px', width: '100%', fontSize: '14px', fontFamily: 'Roboto', padding: '20px 0' }}
            onSelect={(e: any) => {
              console.log('e ---> Body Text', e);
              addText({ text: translate('sidePanel.bodyText'), fontSize: 30, fontFamily: 'Roboto' });
            }}
          >
            {translate('sidePanel.createBody')}
          </TextButton>
          <ImagesGrid<TextTemplateItem>
            shadowEnabled={false}
            images={[]}
            getPreview={e => {
              return e.url;
            }}
            isLoading={false}
            error={false}
            onSelect={(...args) => {
              console.log('args ---> ', args);
            }}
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
          <label htmlFor="polotno-font-upload">
            <Button
              className="w-full"
              onClick={() => {
                const uploadFontInput = document.querySelector('#polotno-font-upload') as HTMLInputElement;
                if (uploadFontInput) {
                  uploadFontInput.click();
                }
              }}
            >
              <Upload size={16} />
              {translate('sidePanel.uploadFont')}
            </Button>
            <input
              type="file"
              accept=".ttf, .otf, .woff, .woff2, .eot"
              id="polotno-font-upload"
              style={{ display: 'none' }}
              onChange={async e => {
                const { target } = e;
                const file = target.files?.[0];
                if (file) {
                  const toastId = toast.loading('Uploading font...');
                  try {
                    const base64 = await toBase64(file);
                    const fontName = file.name.split('.')[0];
                    store.addFont({ fontFamily: fontName, name: fontName, url: base64 as string });
                    toast.success('Font uploaded successfully!', { id: toastId });
                  } catch {
                    toast.error('Font upload failed.', { id: toastId });
                  } finally {
                    target.value = '';
                  }
                }
              }}
            />
          </label>
          <div style={{ paddingTop: '20px', overflow: 'auto', height: '100%' }}>
            {store.fonts.map((font, index) => (
              <FontItem
                key={index}
                font={font}
                onSelect={() => {
                  addText({ fontSize: 80, text: 'Cool text', fontFamily: font.fontFamily });
                }}
                onRemove={() => {
                  store.find(e => {
                    if ('textbox' === e.type && e.fontFamily === font.fontFamily) {
                      store.set({ fontFamily: 'Roboto' }, e);
                    }
                    return false;
                  });
                  store.removeFont(font.fontFamily);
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
      <Tabs value={mode} onValueChange={onChange} className="min-h-0 flex-1">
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
