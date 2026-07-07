import type { StoreType } from '../model/store';

import { Input } from '@ydesign/ui-react';
import { observer } from 'mobx-react-lite';
import { ImagesGrid } from './images-grid';
import { translate } from '@/utils/l10n';

const { Search } = Input;

interface TemplateItem {
  thumb: string;
  content?: any;
}

export const TemplatesPanel = observer(({ store }: { store: StoreType }) => {
  console.log('store ---> TemplatesPanel ', store);
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '0 4px', marginBottom: 10 }}>
        <Search placeholder={translate('sidePanel.searchPlaceholder')} allowClear></Search>
      </div>
      <ImagesGrid<TemplateItem>
        shadowEnabled={false}
        images={[]}
        getPreview={e => e?.thumb}
        isLoading={false}
        error={false}
        onSelect={template => {
          console.log('args ---> ', template);
          // store.loadJSON(template.content);
        }}
      />
    </div>
  );
});
