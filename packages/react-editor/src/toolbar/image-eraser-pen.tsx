// 消除笔
import { Modal } from 'antd';
import { Button } from '@ydesign/ui-react';
import { Eraser } from 'lucide-react';
import { useState, useEffect } from 'react';
import { FabricImage } from '@ydesign/core';
import { observer } from 'mobx-react-lite';

import { translate } from '@/utils/l10n';

const EraserPenDialog = observer(
  ({ isOpen, onClose, element }: { isOpen: boolean; onClose: () => void; element: FabricImage }) => {
    const [src, setSrc] = useState(element.getSrc());
    useEffect(() => {
      setSrc(element.getSrc());
    }, [element.id]);
    return (
      <Modal
        title={translate('toolbar.eraserPenTitle')}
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
        okText={translate('toolbar.confirmEraserPen')}
        cancelText={translate('toolbar.cancelEraserPen')}
      >
        <img src={src} style={{ width: '100%', maxHeight: '400px', objectFit: 'contain' }} />
      </Modal>
    );
  }
);

export const ImageEraserPen = observer(({ element }: { element: FabricImage }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        tone="neutral"
        size="md"
        iconLeft={<Eraser size={16} />}
        onClick={() => setIsModalOpen(true)}
      >
        {translate('toolbar.eraserPen')}
      </Button>
      <EraserPenDialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} element={element} />
    </>
  );
});
