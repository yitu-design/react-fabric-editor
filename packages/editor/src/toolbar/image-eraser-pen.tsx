// 消除笔
import { Button, Modal } from 'antd';
import { Eraser } from 'lucide-react';
import { useState, useEffect } from 'react';
import { FabricImage } from '@ydesign/core';
import { observer } from 'mobx-react-lite';

const EraserPenDialog = observer(
  ({ isOpen, onClose, element }: { isOpen: boolean; onClose: () => void; element: FabricImage }) => {
    const [src, setSrc] = useState(element.getSrc());
    useEffect(() => {
      setSrc(element.getSrc());
    }, [element.id]);
    return (
      <Modal
        title="Eraser pen"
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

export const ImageEraserPen = ({ element }: { element: FabricImage }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button
        type="text"
        icon={<Eraser size={16} style={{ display: 'flex' }} />}
        styles={{
          root: {
            padding: '0 7px',
          },
        }}
        onClick={() => setIsModalOpen(true)}
      >
        Eraser pen
      </Button>
      <EraserPenDialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} element={element} />
    </>
  );
};
