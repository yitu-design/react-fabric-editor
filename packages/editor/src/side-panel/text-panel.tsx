import type { StoreType } from '../model/store';
import type { TabsProps } from 'antd';

import { useEffect, useState } from 'react';
import { Tabs, Button } from 'antd';
import styled from 'styled-components';

const TextContainer = styled.div`
  height: calc(100% - 40px);
  display: flex;
  flex-direction: column;

  .bp5-dark & .polotno-text-preview-plain {
    filter: invert(1);
  }
`;

const TextButton = (props: any) => {
  const { onSelect, children, ...rest } = props;
  return (
    <Button
      type="text"
      block
      className="polotno-close-panel"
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

export const TextPanel = ({ store }: { store: StoreType }) => {
  console.log('TextPanel', store);
  const [mode, setMode] = useState('text');
  console.log(mode);

  useEffect(() => {
    store.loadFont('Roboto');
  }, []);

  const onChange = (key: string) => {
    setMode(key);
  };

  const addText = (options: {
    text: string;
    fontSize: number;
    fontFamily: string;
    width?: number;
    left?: number;
    top?: number;
  }) => {
    const textWidth = options.width || store.width / 2;
    const x = options.left || store.width / 2 - textWidth / 2;
    const y = options.top || store.height / 2 - options.fontSize / 2;
    const size = (store.width + store.height) / 2160;
    store.addElement(
      Object.assign(Object.assign({ type: 'textbox', fontFamily: 'Roboto' }, options), {
        left: x,
        top: y,
        width: textWidth,
        fontSize: options.fontSize * size,
      })
    );
  };

  const items: TabsProps['items'] = [
    {
      key: 'text',
      label: 'Text',
      children: (
        <TextContainer>
          <TextButton
            style={{ marginBottom: '5px', width: '100%', fontSize: '25px', fontFamily: 'Roboto', padding: '20px 0' }}
            onSelect={(e: any) => {
              console.log('e ---> Header', e);
              addText({ text: 'Header', fontSize: 76, fontFamily: 'Roboto' });
            }}
          >
            Create header
          </TextButton>
          <TextButton
            style={{ marginBottom: '5px', width: '100%', fontSize: '18px', fontFamily: 'Roboto', padding: '20px 0' }}
            onSelect={(e: any) => {
              console.log('e ---> Sub Header', e);
              addText({ text: 'Sub Header', fontSize: 44, fontFamily: 'Roboto' });
            }}
          >
            Create sub header
          </TextButton>
          <TextButton
            style={{ marginBottom: '5px', width: '100%', fontSize: '14px', fontFamily: 'Roboto', padding: '20px 0' }}
            onSelect={(e: any) => {
              console.log('e ---> Body Text', e);
              addText({ text: 'Body Text', fontSize: 30, fontFamily: 'Roboto' });
            }}
          >
            Create body text
          </TextButton>
        </TextContainer>
      ),
    },
    {
      key: 'myFonts',
      label: 'My fonts',
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100% - 50px)' }}>
          <div style={{ paddingTop: '20px', overflow: 'auto', height: '100%' }}>12331</div>
        </div>
      ),
    },
  ];

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Tabs defaultActiveKey="text" items={items} onChange={onChange} styles={{ content: { height: '100%' } }} />
    </div>
  );
};
