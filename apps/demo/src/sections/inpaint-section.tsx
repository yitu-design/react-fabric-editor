import { observer } from 'mobx-react-lite';
import { Eraser } from 'lucide-react';
import { SectionTab, type Section } from '@ydesign/react-editor/side-panel';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { InpaintPanel } from './inpaint-panel';

export const InpaintSection: Section = {
  name: 'inpaint',
  visibleInList: false,
  nonClosable: true,
  Tab: observer(props => (
    <SectionTab name={translate('sidePanel.inpaint')} {...props}>
      <Eraser style={{ display: 'inline-block' }} size={20} />
    </SectionTab>
  )),
  Panel: ({ store }: { store: StoreType }) => <InpaintPanel store={store} />,
};
