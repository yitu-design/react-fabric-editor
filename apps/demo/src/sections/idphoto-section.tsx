import { observer } from 'mobx-react-lite';
import { Contact } from 'lucide-react';
import { SectionTab, type Section } from '@ydesign/react-editor/side-panel';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { IdphotoPanel } from './idphoto-panel';

export const IdphotoSection: Section = {
  name: 'idphoto',
  visibleInList: false,
  nonClosable: true,
  Tab: observer(props => (
    <SectionTab name={translate('sidePanel.idphoto')} {...props}>
      <Contact style={{ display: 'inline-block' }} size={20} />
    </SectionTab>
  )),
  Panel: ({ store }: { store: StoreType }) => <IdphotoPanel store={store} />,
};
