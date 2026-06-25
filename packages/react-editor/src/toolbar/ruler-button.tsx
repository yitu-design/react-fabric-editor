/**
 * 标尺与参考线控制按钮（位于画布右下角）
 *
 * - 点按钮 → 弹出菜单：
 *   1) 显示标尺和参考线 —— 开关状态存 localStorage，刷新后保持
 *   2) 清除参考线     —— 仅当画布上已存在参考线时可点击
 */
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import styled from 'styled-components';
import { Button, Dropdown, Tooltip, type DropdownMenuItem } from '@ydesign/ui-react';
import { Ruler, Check } from 'lucide-react';
import type { StoreType } from '../model/store';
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
  const [enabled, setEnabled] = useState<boolean>(false);
  const [hasGuides, setHasGuides] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handler = store.editor?.rulerHandler;

  // 初始化：读 localStorage 恢复开关状态
  useEffect(() => {
    if (!handler) return;
    let initial = true;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'disabled') initial = false;
    } catch {
      /* localStorage 不可用（如隐私模式） */
    }
    if (initial) handler.enable();
    setEnabled(handler.isEnabled);
  }, [handler]);

  // 订阅画布变化，决定"清除参考线"是否可用
  useEffect(() => {
    if (!handler || !store.editor) return;
    const refresh = () => setHasGuides(handler.hasGuidelines());
    refresh();
    // 最稳妥的做法：挂 fabric canvas 的 object:added / object:removed 事件
    const canvas = (store.editor as any).customCanvas?.canvas;
    if (!canvas) return;
    canvas.on('object:added', refresh);
    canvas.on('object:removed', refresh);
    return () => {
      canvas.off('object:added', refresh);
      canvas.off('object:removed', refresh);
    };
  }, [handler, store.editor]);

  if (!handler) return null;

  const toggleEnabled = () => {
    handler.toggle();
    const next = handler.isEnabled;
    setEnabled(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? 'enabled' : 'disabled');
    } catch {
      /* ignore */
    }
  };

  const clearGuides = () => {
    handler.clearGuidelines();
    setHasGuides(false);
  };

  const items: DropdownMenuItem[] = [
    {
      key: 'toggle',
      label: (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minWidth: 180 }}>
          <span>{translate('toolbar.rulerShow')}</span>
          {enabled && <Check size={16} color="var(--ydl-color-primary)" />}
        </div>
      ),
      onClick: toggleEnabled,
    },
    {
      key: 'clear',
      disabled: !hasGuides,
      label: translate('toolbar.rulerClear'),
      onClick: clearGuides,
    },
  ];

  return (
    <Container>
      <ContainerInner>
        <Dropdown placement="top-end" menu={{ items }} onOpenChange={setMenuOpen}>
          <span style={{ display: 'inline-flex' }}>
            <Tooltip title={translate('toolbar.ruler')} placement="top" disabled={menuOpen}>
              <Button variant="outline" tone="neutral" size="md" iconLeft={<Ruler size={16} />}>
                {translate('toolbar.ruler')}
              </Button>
            </Tooltip>
          </span>
        </Dropdown>
      </ContainerInner>
    </Container>
  );
});

export default RulerButton;
