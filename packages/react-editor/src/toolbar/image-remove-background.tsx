import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
            <Button onClick={onClose}>
              {translate('toolbar.confirmRemoveBackground')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
);

export const ImageRemoveBackground = observer(({ element }: { element: FabricImage }) => {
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
