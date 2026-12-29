/**
 * 标尺与参考线控制按钮（位于画布右下角）
 *
 * - 点按钮 → 弹出菜单：
 *   1) 显示标尺和参考线 —— 开关状态存 localStorage，刷新后保持
 *   2) 清除参考线     —— 仅当画布上已存在参考线时可点击
 */
import { useEffect } from 'react';
import styled from 'styled-components';
import { observer } from 'mobx-react-lite';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Ruler } from 'lucide-react';
import type { StoreType } from '../model/store';
import { useOverlay } from '../hooks';
import { cn } from '@/lib/utils';
import { mobileStyle } from '@/utils/screen';
import { translate } from '@/utils/l10n';

const STORAGE_KEY = 'ydesign:ruler-enabled';

const Container = styled.div`
  position: relative;
  height: 0px;
  pointer-events: none;
`;

const ContainerInner = styled.div`
  position: absolute;
  bottom: 20px;
  right: 20px;
  z-index: 10;
  pointer-events: auto;
  ${mobileStyle('display: none;')}
`;

export const RulerButton = observer(({ store }: { store: StoreType }) => {
  const overlay = useOverlay(store);
  const enabled = overlay?.showRuler ?? false;
  const guides = overlay?.guides ?? [];

  // 恢复上次标尺开关状态到 core 的 session.overlay
  useEffect(() => {
    let initial = true;
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === 'disabled') initial = false;
    } catch {
      /* localStorage 不可用（如隐私模式） */
    }
    store.editor.commands.setRulerVisible(initial);
  }, [store]);

  const setEnabled = (next: boolean) => {
    store.editor.commands.setRulerVisible(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? 'enabled' : 'disabled');
    } catch {
      /* ignore */
    }
  };

  const clearGuides = () => {
    for (const guide of guides) store.editor.commands.removeGuide(guide.id);
  };

  return (
    <Container>
      <ContainerInner>
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              buttonVariants({
                variant: 'outline',
                className: 'gap-1.5',
              })
            )}
            aria-label={translate('toolbar.ruler')}
          >
            <Ruler size={16} />
            {translate('toolbar.ruler')}
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" className="w-56">
            <DropdownMenuCheckboxItem
              checked={enabled}
              onCheckedChange={checked => {
                if (checked !== enabled) setEnabled(checked);
              }}
            >
              {translate('toolbar.rulerShow')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={guides.length === 0} onClick={clearGuides}>
              {translate('toolbar.rulerClear')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ContainerInner>
    </Container>
  );
});

export default RulerButton;
