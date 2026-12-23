import type { FabricObject } from '@ydesign/core/legacy';
import type { StoreType } from '@/model/store';
import { buttonVariants } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Rotate3d, FlipHorizontal, FlipVertical } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';

import { observer } from 'mobx-react-lite';
import { cn } from '@/lib/utils';
import { translate } from '@/utils/l10n';

export const FlipButton = observer(({ element, store }: { elements?: Array<FabricObject>; element?: FabricObject; store: StoreType }) => {
  const [state, setState] = useState({ flipX: false, flipY: false });

  const flipHorizontally = useCallback(() => {
    store.editor?.objectsHandler.update({ flipX: !state.flipX });
    setState({ ...state, flipX: !state.flipX });
  }, [store.editor, state]);

  const flipVertically = useCallback(() => {
    store.editor?.objectsHandler.update({ flipY: !state.flipY });
    setState({ ...state, flipY: !state.flipY });
  }, [store.editor, state]);

  useEffect(() => {
    if (element) {
      setState({
        flipX: element.flipX,
        flipY: element.flipY,
      });
    }
  }, [element]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          buttonVariants({
            variant: 'ghost',
            className: 'gap-1.5',
          })
        )}
        aria-label={translate('toolbar.flip')}
      >
        <Rotate3d size={16} />
        {translate('toolbar.flip')}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-fit">
        <DropdownMenuCheckboxItem checked={state.flipX} onCheckedChange={flipHorizontally}>
          <FlipHorizontal size={16} />
          {translate('toolbar.flipHorizontally')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem checked={state.flipY} onCheckedChange={flipVertically}>
          <FlipVertical size={16} />
          {translate('toolbar.flipVertically')}
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
});
