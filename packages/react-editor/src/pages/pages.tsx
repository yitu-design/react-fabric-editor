import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import styled from 'styled-components';
import { Plus, Copy, Trash2 } from 'lucide-react';
import { Button, Tooltip } from '@ydesign/ui-react';
import { mobileStyle } from '@/utils/screen';
import { translate } from '@/utils/l10n';
import type { StoreType } from '../model/store';

const Container = styled.div`
  position: relative;
  height: 0;
  pointer-events: none;
`;

const Bar = styled.div`
  position: absolute;
  bottom: 20px;
  left: 20px;
  z-index: 10;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: min(520px, calc(100vw - 280px));
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--ydl-color-border);
  background: var(--ydl-color-bg-elevated);
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.08);
  ${mobileStyle('display: none;')}
`;

const Title = styled.div`
  font-size: 12px;
  font-weight: 600;
  color: var(--ydl-color-text-secondary);
  white-space: nowrap;
  padding-right: 4px;
`;

const SceneList = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  max-width: 360px;
  padding-bottom: 2px;
`;

const SceneButton = styled.button<{ $active?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 72px;
  padding: 4px;
  border-radius: 6px;
  border: 2px solid ${props => (props.$active ? 'var(--ydl-color-primary)' : 'transparent')};
  background: transparent;
  cursor: pointer;
  color: inherit;

  &:hover {
    background: var(--ydl-color-fill-secondary);
  }
`;

const Thumbnail = styled.div`
  width: 56px;
  height: 56px;
  border-radius: 4px;
  border: 1px solid var(--ydl-color-border);
  background: var(--ydl-color-bg-layout);
  background-size: cover;
  background-position: center;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: var(--ydl-color-text-tertiary);
`;

const SceneName = styled.span`
  font-size: 11px;
  max-width: 68px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Actions = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: 4px;
`;

export const Pages = observer(({ store }: { store: StoreType }) => {
  useEffect(() => {
    if (!store.editor) return;
    store.ensureScenesInitialized();
  }, [store, store.editor, store.scenes.length]);

  const scenes = store.scenes;
  const activeSceneId = store.activeSceneId;

  if (!store.editor) {
    return null;
  }

  return (
    <Container>
      <Bar>
        <Title>{translate('workspace.pages') || 'Pages'}</Title>
        <SceneList>
          {scenes.length === 0 ? (
            <span style={{ fontSize: 12, color: 'var(--ydl-color-text-tertiary)' }}>{translate('workspace.noPages')}</span>
          ) : (
            scenes.map(scene => (
              <SceneButton
                key={scene.id}
                type="button"
                $active={scene.id === activeSceneId}
                onClick={() => {
                  void store.setActiveScene(scene.id);
                }}
                title={scene.name}
              >
                <Thumbnail
                  style={
                    scene.thumbnail
                      ? {
                          backgroundImage: `url(${scene.thumbnail})`,
                        }
                      : undefined
                  }
                >
                  {!scene.thumbnail ? scene.name.slice(0, 1) : null}
                </Thumbnail>
                <SceneName>{scene.name}</SceneName>
              </SceneButton>
            ))
          )}
        </SceneList>
        <Actions>
          <Tooltip title={translate('workspace.addPage')} placement="top">
            <Button
              variant="outline"
              tone="neutral"
              iconOnly
              onClick={() => {
                void store.addScene();
              }}
            >
              <Plus size={16} />
            </Button>
          </Tooltip>
          {activeSceneId && (
            <>
              <Tooltip title={translate('workspace.duplicatePage')} placement="top">
                <Button
                  variant="outline"
                  tone="neutral"
                  iconOnly
                  onClick={() => {
                    void store.cloneScene(activeSceneId);
                  }}
                >
                  <Copy size={16} />
                </Button>
              </Tooltip>
              {scenes.length > 1 && (
                <Tooltip title={translate('workspace.removePage')} placement="top">
                  <Button
                    variant="outline"
                    tone="neutral"
                    iconOnly
                    onClick={() => {
                      void store.deleteScene(activeSceneId);
                    }}
                  >
                    <Trash2 size={16} />
                  </Button>
                </Tooltip>
              )}
            </>
          )}
        </Actions>
      </Bar>
    </Container>
  );
});

export default Pages;
