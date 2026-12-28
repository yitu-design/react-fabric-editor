import type { StoreType } from '../model/store';
import { useState } from 'react';
import { translate } from '@/utils/l10n';
import { ImagesGrid } from './images-grid';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { toast } from 'sonner';

export interface PhotoItem {
  url: string;
  preview?: string;
  name?: string;
}

export const PhotosPanel = observer(({ store, photos = [] }: { store: StoreType; photos?: PhotoItem[] }) => {
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  return (
    <div className="flex h-full flex-col">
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
        images={photos.filter(photo => (photo.name || photo.url).toLowerCase().includes(search))}
        getPreview={photo => photo.preview || photo.url}
        isLoading={false}
        onSelect={async photo => {
          try {
            await store.addImage({ src: photo.url });
          } catch {
            toast.error(translate('sidePanel.error'));
          }
        }}
      />
    </div>
  );
});
