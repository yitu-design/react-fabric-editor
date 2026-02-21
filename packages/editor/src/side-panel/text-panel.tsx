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

  const items: TabsProps['items'] = [
    {
      key: 'text',
      label: 'Text',
      children: (
        <TextContainer>
          <Button
            type="text"
            block
            style={{ marginBottom: '5px', width: '100%', fontSize: '25px', fontFamily: 'Roboto', padding: '20px 0' }}
          >
            Create header
          </Button>
          <Button
            type="text"
            block
            style={{ marginBottom: '5px', width: '100%', fontSize: '18px', fontFamily: 'Roboto', padding: '20px 0' }}
          >
            Create sub header
          </Button>
          <Button
            type="text"
            block
            style={{ marginBottom: '5px', width: '100%', fontSize: '14px', fontFamily: 'Roboto', padding: '20px 0' }}
          >
            Create body text
          </Button>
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
