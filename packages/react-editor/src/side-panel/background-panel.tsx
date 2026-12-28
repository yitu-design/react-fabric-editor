import type { Paint } from '@ydesign/core';
import type { StoreType } from '../model/store';
import { useState } from 'react';
import { observable } from 'mobx';
import { observer } from 'mobx-react-lite';
import styled from 'styled-components';
import { BackgroundPicker } from '@/toolbar/default-toolbar';
import { ImagesGrid } from './images-grid';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

import { translate } from '@/utils/l10n';
import { useActivePageValue } from '../hooks';

const colors = observable([
  'white',
  'rgb(82, 113, 255)',
  'rgb(255, 145, 77)',
  'rgb(126, 217, 87)',
  'rgb(255, 222, 89)',
  'rgb(203, 108, 230)',
  'rgba(255, 255, 255, 0)',
]);

const ColoredContainer = styled.button`
  display: inline-block;
  width: 30px;
  height: 30px;
  border-radius: 3px;
  cursor: pointer;
  box-shadow: 0 0 2px rgba(16, 22, 26, 0.3);
  overflow: hidden;
  background: repeating-conic-gradient(#bbb 0 25%, #fff 0 50%) 0 / 15px 15px;
  &[aria-pressed='true'] {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }
`;

export const setBackgroundColorsPreset = (newColors: string[]) => {
  colors.replace(newColors);
};

export interface BackgroundItem {
  name: string;
  preview: string;
  background: Paint;
}

export const BackgroundPanel = observer(({ store, backgrounds = [] }: { store: StoreType; backgrounds?: BackgroundItem[] }) => {
  const background = useActivePageValue(page => page.background, store);
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  return (
    <div className="flex h-full flex-col">
      <div style={{ display: 'flex', justifyContent: 'space-around', paddingBottom: 10, alignItems: 'center' }}>
        <BackgroundPicker store={store} />
        {colors.map(color => (
          <ColoredContainer
            key={color}
            type="button"
            aria-label={color}
            aria-pressed={background === color}
            onClick={() => store.setBackgroundColor(color)}
          >
            <span className="block h-full w-full" style={{ background: color }} />
          </ColoredContainer>
        ))}
      </div>
      <div className="relative mx-1 mb-2.5">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          className="pl-8"
          value={query}
          onChange={e => setQuery(e.currentTarget.value)}
          placeholder={translate('sidePanel.searchPlaceholder')}
          aria-label={translate('sidePanel.searchPlaceholder')}
        />
      </div>
      <ImagesGrid
        images={backgrounds.filter(item => item.name.toLowerCase().includes(search))}
        isLoading={false}
        getPreview={item => item.preview}
        onSelect={item => store.editor.commands.updatePage({ background: item.background })}
      />
    </div>
  );
});
