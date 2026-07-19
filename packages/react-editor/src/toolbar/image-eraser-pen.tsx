// 消除笔
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
      <Dialog
        open={isOpen}
        onOpenChange={open => {
          if (!open) onClose();
        }}
      >
        <DialogContent className="w-[90vw] sm:max-w-2xl lg:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{translate('toolbar.eraserPenTitle')}</DialogTitle>
          </DialogHeader>
          <div className="flex min-h-40 items-center justify-center py-6">
            <img
              src={src}
              alt={translate('toolbar.eraserPenTitle')}
              className="max-h-[400px] w-full object-contain"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              {translate('toolbar.cancelEraserPen')}
            </Button>
            <Button onClick={onClose}>{translate('toolbar.confirmEraserPen')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
);

export const ImageEraserPen = observer(({ element }: { element: FabricImage }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        onClick={() => setIsModalOpen(true)}
      >
        <Eraser size={16} />
        {translate('toolbar.eraserPen')}
      </Button>
      <EraserPenDialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} element={element} />
    </>
  );
});
