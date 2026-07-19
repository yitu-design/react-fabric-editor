import type { StoreType } from '@ydesign/react-editor/model/store';
import type { ProjectType } from '../project';
import { Button } from '@ydesign/react-editor/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@ydesign/react-editor/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@ydesign/react-editor/components/ui/dropdown-menu';
import { Menu, Plus, Languages, Check } from 'lucide-react';
import { useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { translate } from '@ydesign/react-editor/utils/l10n';

import { CreateDesign } from './create-design';

export const FileMenu = observer(({ store, project }: { store: StoreType; project: ProjectType }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const pendingSizeRef = useRef<unknown>(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={translate('topbar.fileMenu')} />}>
          <Menu size={16} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuItem onClick={() => setIsModalOpen(true)}>
            <Plus size={16} />
            {translate('topbar.newDesign')}
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Languages size={16} />
              {translate('topbar.language')}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onClick={() => project.setLanguage('en')}>
                English
                {project.language === 'en' && <Check className="ml-auto" size={16} />}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => project.setLanguage('zh')}>
                中文
                {project.language === 'zh' && <Check className="ml-auto" size={16} />}
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>
      <CreateDesign
        visible={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={size => {
          pendingSizeRef.current = size;
          setConfirmOpen(true);
        }}
        store={store}
        project={project}
      />
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认创建设计</DialogTitle>
            <DialogDescription>创建设计后，将新建画布，当前海报内容可在作图记录中查看。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              取消
            </Button>
            <Button
              onClick={() => {
                console.log(pendingSizeRef.current);
                setConfirmOpen(false);
              }}
            >
              确定
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
});
