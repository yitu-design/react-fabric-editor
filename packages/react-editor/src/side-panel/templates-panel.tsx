import type { StoreType } from '../model/store';

import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { ImagesGrid } from './images-grid';
import { translate } from '@/utils/l10n';

interface TemplateItem {
  thumb: string;
  content?: any;
}

export const TemplatesPanel = observer(({ store }: { store: StoreType }) => {
  console.log('store ---> TemplatesPanel ', store);
  return (
    <div className="flex h-full flex-col">
      <div className="relative mx-1 mb-2.5">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          className="pl-8"
          placeholder={translate('sidePanel.searchPlaceholder')}
          aria-label={translate('sidePanel.searchPlaceholder')}
        />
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
