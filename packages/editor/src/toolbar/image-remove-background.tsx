// 抠图
import { Button, Modal } from 'antd';
import { useState, useEffect } from 'react';
import { FabricImage } from '@ydesign/core';
import { observer } from 'mobx-react-lite';

const RemoveBackgroundDialog = observer(
  ({ isOpen, onClose, element }: { isOpen: boolean; onClose: () => void; element: FabricImage }) => {
    const [src, setSrc] = useState(element.getSrc());
    useEffect(() => {
      setSrc(element.getSrc());
    }, [element.id]);
    return (
      <Modal
        title="Remove background from image"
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
      >
        <img src={src} style={{ width: '100%', maxHeight: '400px', objectFit: 'contain' }} />
      </Modal>
    );
  }
);

export const ImageRemoveBackground = ({ element }: { element: FabricImage }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button
        type="text"
        styles={{
          root: {
            padding: '0 6px',
          },
        }}
        onClick={() => setIsModalOpen(true)}
      >
        Remove background
      </Button>
      <RemoveBackgroundDialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} element={element} />
    </>
  );
};
