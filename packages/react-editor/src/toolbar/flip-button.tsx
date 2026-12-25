import type { DesignElement } from '@ydesign/core/headless';
import type { StoreType } from '../model/store';
import { buttonVariants } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Rotate3d, FlipHorizontal, FlipVertical } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { translate } from '@/utils/l10n';
import { useSelection } from '../hooks';

type Props = { elements?: DesignElement[]; element?: DesignElement; store: StoreType };

export const FlipButton = observer(({ element, elements, store }: Props) => {
  const selection = useSelection(store);
  const target = element ?? elements?.[0] ?? selection.elements[0];
  const { commands } = store.editor;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={buttonVariants({ variant: 'ghost', className: 'gap-1.5' })} aria-label={translate('toolbar.flip')}>
        <Rotate3d size={16} />
        {translate('toolbar.flip')}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-fit">
        <DropdownMenuCheckboxItem checked={!!target?.flipX} onCheckedChange={() => commands.flipSelection('horizontal')}>
          <FlipHorizontal size={16} />
          {translate('toolbar.flipHorizontally')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem checked={!!target?.flipY} onCheckedChange={() => commands.flipSelection('vertical')}>
          <FlipVertical size={16} />
          {translate('toolbar.flipVertically')}
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
});
