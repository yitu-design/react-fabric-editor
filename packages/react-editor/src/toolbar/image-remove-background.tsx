// 抠图
import { Button, Modal } from 'antd';
import { useState, useEffect } from 'react';
import { FabricImage } from '@ydesign/core';
import { observer } from 'mobx-react-lite';

import { translate } from '@/utils/l10n';

const RemoveBackgroundDialog = observer(
  ({ isOpen, onClose, element }: { isOpen: boolean; onClose: () => void; element: FabricImage }) => {
    const [src, setSrc] = useState(element.getSrc());
    useEffect(() => {
      setSrc(element.getSrc());
    }, [element.id]);
    return (
      <Modal
        title={translate('toolbar.removeBackgroundTitle')}
        open={isOpen}
        onOk={onClose}
        onCancel={onClose}
        width={{
          xs: '90%',
          sm: '80%',
          md: '70%',
          lg: '60%',
          xl: '50%',
          xxl: '40%',
        }}
        styles={{
          body: {
            padding: '35px 0',
          },
        }}
        okText={translate('toolbar.confirmRemoveBackground')}
        cancelText={translate('toolbar.cancelRemoveBackground')}
      >
        <img src={src} style={{ width: '100%', maxHeight: '400px', objectFit: 'contain' }} />
      </Modal>
    );
  }
);

export const ImageRemoveBackground = observer(({ element }: { element: FabricImage }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button
        type="text"
        styles={{
          root: {
            padding: '0 7px',
          },
        }}
        onClick={() => setIsModalOpen(true)}
      >
        {translate('toolbar.removeBackground')}
      </Button>
      <RemoveBackgroundDialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} element={element} />
    </>
  );
});
