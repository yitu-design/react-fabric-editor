import { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import type { FabricImage } from '@ydesign/core/legacy';
import { Button } from '@ydesign/react-editor/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@ydesign/react-editor/components/ui/dialog';
import { translate } from '@ydesign/react-editor/utils/l10n';

type Props = {
  element: FabricImage;
};

const RemoveBackgroundDialog = observer(
  ({ isOpen, onClose, element }: { isOpen: boolean; onClose: () => void; element: FabricImage }) => {
    const [src, setSrc] = useState(element.getSrc());
    useEffect(() => {
      setSrc(element.getSrc());
    }, [element.id]);
    return (
      <Dialog
        open={isOpen}
        onOpenChange={open => {
          if (!open) onClose();
        }}
      >
        <DialogContent className="w-[90vw] sm:max-w-2xl lg:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{translate('toolbar.removeBackgroundTitle')}</DialogTitle>
          </DialogHeader>
          <div className="flex min-h-40 items-center justify-center py-6">
            <img
              src={src}
              alt={translate('toolbar.removeBackgroundTitle')}
              className="max-h-[400px] w-full object-contain"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              {translate('toolbar.cancelRemoveBackground')}
            </Button>
            <Button onClick={onClose}>{translate('toolbar.confirmRemoveBackground')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
);

/** 业务层：图片移除背景（Demo 占位，生产环境接入真实抠图 API） */
export const ImageRemoveBackground = observer(({ element }: Props) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button variant="ghost" onClick={() => setIsModalOpen(true)}>
        {translate('toolbar.removeBackground')}
      </Button>
      <RemoveBackgroundDialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} element={element} />
    </>
  );
});
