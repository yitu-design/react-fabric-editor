import { useState } from 'react';
import type { ImageElement } from '@ydesign/core';
import { Button } from '@ydesign/react-editor/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@ydesign/react-editor/components/ui/dialog';
import { Eraser } from 'lucide-react';
import { translate } from '@ydesign/react-editor/utils/l10n';

type Props = {
  element: ImageElement;
};

function EraserPenDialog({ isOpen, onClose, element }: { isOpen: boolean; onClose: () => void; element: ImageElement }) {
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
            src={element.src}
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

/** 业务层：图片消除笔（Demo 占位，生产环境接入真实消除 API） */
export function ImageEraserPen({ element }: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button variant="ghost" onClick={() => setIsModalOpen(true)}>
        <Eraser size={16} />
        {translate('toolbar.eraserPen')}
      </Button>
      <EraserPenDialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} element={element} />
    </>
  );
}
