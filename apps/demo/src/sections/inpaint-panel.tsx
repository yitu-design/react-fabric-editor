/**
 * 消除笔交互 Panel（v2 命令版）
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { reaction } from 'mobx';
import { Button } from '@ydesign/react-editor/components/ui/button';
import { Slider } from '@ydesign/react-editor/components/ui/slider';
import { Spinner } from '@ydesign/react-editor/components/ui/spinner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@ydesign/react-editor/components/ui/tooltip';
import { toast } from '@ydesign/react-editor/components/ui/sonner';
import { Plus, Minus, Trash2, Pointer, SquareDashed, CircleDashed, Eraser, Undo2, Redo2 } from 'lucide-react';
import type { InpaintMode } from '@ydesign/core';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { inpaint } from '../utils/api';
import axios from '../utils/use-axios';
import { useProject } from '../project';

async function dataUrlToFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || 'image/png' });
}

function findTargetImageId(store: StoreType): string | undefined {
  const selected = store.selectedElements.find(el => el.type === 'image');
  if (selected) return selected.id;
  return store.activePage?.children.find(el => el.type === 'image')?.id;
}

export const InpaintPanel: React.FC<{ store: StoreType }> = observer(({ store }) => {
  const MODES: { key: InpaintMode; label: string; icon: React.ReactNode }[] = [
    { key: 'brush', label: translate('sidePanel.inpaintModeBrush'), icon: <Pointer size={20} /> },
    { key: 'rect', label: translate('sidePanel.inpaintModeRect'), icon: <SquareDashed size={20} /> },
    { key: 'lasso', label: translate('sidePanel.inpaintModeLasso'), icon: <CircleDashed size={20} /> },
    { key: 'eraser', label: translate('sidePanel.inpaintModeEraser'), icon: <Eraser size={20} /> },
  ];

  const project = useProject();
  const [mode, setMode] = useState<InpaintMode>('brush');
  const [brushSize, setBrushSize] = useState(20);
  const brushRange = { min: 1, max: 200, step: 1 };
  const [loading, setLoading] = useState(false);
  const [isActivated, setIsActivated] = useState(false);
  const targetIdRef = useRef<string | undefined>(undefined);

  const commands = store.editor.commands;
  // 只在启动时读取当前设置。若作为依赖，调整笔刷会重启消除笔并清空已画的笔迹。
  const settingsRef = useRef({ mode, brushSize });
  settingsRef.current = { mode, brushSize };

  const activateInpaint = useCallback(() => {
    const targetId = findTargetImageId(store);
    if (!targetId) return false;
    const ok = Boolean(commands.startInpaint?.(targetId));
    if (ok) {
      targetIdRef.current = targetId;
      commands.setInpaintMode?.(settingsRef.current.mode);
      commands.setInpaintBrush?.(settingsRef.current.brushSize);
    }
    setIsActivated(ok);
    return ok;
  }, [store, commands]);

  useEffect(() => {
    const prev = project.skipSaving;
    project.skipSaving = true;

    let disposeReaction: (() => void) | null = null;
    if (project.status !== 'loading') {
      activateInpaint();
    } else {
      disposeReaction = reaction(
        () => project.status,
        status => {
          if (status !== 'loading') {
            activateInpaint();
            disposeReaction?.();
            disposeReaction = null;
          }
        }
      );
    }

    return () => {
      disposeReaction?.();
      commands.stopInpaint?.();
      targetIdRef.current = undefined;
      project.skipSaving = prev;
    };
  }, [commands, project, activateInpaint]);

  const handleModeChange = useCallback(
    (newMode: InpaintMode) => {
      setMode(newMode);
      commands.setInpaintMode?.(newMode);
    },
    [commands]
  );

  const handleBrushSizeChange = useCallback(
    (value: number) => {
      setBrushSize(value);
      commands.setInpaintBrush?.(value);
    },
    [commands]
  );

  const handleUndo = useCallback(() => commands.undoInpaint?.(), [commands]);
  const handleRedo = useCallback(() => commands.redoInpaint?.(), [commands]);

  const handleClearAll = useCallback(() => {
    const id = targetIdRef.current ?? findTargetImageId(store);
    commands.stopInpaint?.();
    if (id) {
      const ok = Boolean(commands.startInpaint?.(id));
      if (ok) {
        commands.setInpaintMode?.(mode);
        commands.setInpaintBrush?.(brushSize);
      }
      setIsActivated(ok);
    }
  }, [commands, store, mode, brushSize]);

  const handleExport = useCallback(async () => {
    setLoading(true);
    try {
      const exported = (await commands.exportInpaint?.()) as { mask: string; image: string } | null;
      if (!exported) {
        toast.error(translate('sidePanel.inpaintExportFailed'));
        return;
      }

      const [imageFile, maskFile] = await Promise.all([
        dataUrlToFile(exported.image, 'image.png'),
        dataUrlToFile(exported.mask, 'mask.png'),
      ]);

      const { method, url, data } = inpaint({ imageFile, maskFile, sync: true });
      const response: any = await axios({ method: method || 'POST', url, data });

      const STATE_ERROR_MAP: Record<number, string> = {
        [-1]: '修复失败',
        [-2]: '修复完成，上传 OSS 失败',
        [-3]: '服务器下载图片文件失败',
        [-5]: '图片超出大小限制（30MB）',
        [-7]: '无效图片文件（图片损坏或格式不对）',
        [-8]: '处理超时（超过 180 秒）',
        [-9]: '处理失败，内部程序循环处理失败',
        [-10]: '处理失败，内部检测非法',
      };

      const result = response?.result || response?.data || {};
      const state: number | undefined = typeof result.state === 'number' ? result.state : undefined;
      const errMessage: string = result.err_message || result.errMessage || '';
      const resultImage: string = result.image || result.url || '';

      if (typeof state === 'number' && state < 0) {
        const mapped = STATE_ERROR_MAP[state] || `处理失败（state=${state}）`;
        toast.error(errMessage ? `${mapped}：${errMessage}` : mapped);
        handleClearAll();
        return;
      }

      if (!resultImage) {
        toast.warning(state !== undefined && state >= 0 && state !== 1 ? '处理中，请稍后重试' : '处理完成，但未返回结果图片');
        return;
      }

      const applied = commands.applyInpaintResult?.(resultImage);
      if (applied) {
        toast.success(translate('sidePanel.inpaintSuccess'));
        activateInpaint();
      } else {
        toast.error('结果图应用失败');
        handleClearAll();
      }
    } catch (err: any) {
      toast.error(err?.message || '请求失败');
      handleClearAll();
    } finally {
      setLoading(false);
    }
  }, [commands, handleClearAll, activateInpaint]);

  if (!isActivated) {
    return (
      <div style={{ padding: '12px 8px', textAlign: 'center' }}>
        <Spinner className="mx-auto" />
        <span style={{ display: 'block', marginTop: 8, color: 'var(--muted-foreground)' }}>{translate('sidePanel.inpaintInitializing')}</span>
      </div>
    );
  }

  const showBrushSize = mode === 'brush' || mode === 'eraser';

  return (
    <div style={{ padding: '12px 8px' }}>
      <h5 style={{ marginTop: 0, marginBottom: 4, fontSize: 16, fontWeight: 600 }}>{translate('sidePanel.inpaintTitle')}</h5>
      <span style={{ fontSize: 12, display: 'block', marginBottom: 16, color: 'var(--muted-foreground)' }}>{translate('sidePanel.inpaintDesc')}</span>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
        {MODES.map(m => (
          <Button
            key={m.key}
            variant={mode === m.key ? 'default' : 'outline'}
            disabled={loading}
            onClick={() => handleModeChange(m.key)}
            style={{
              height: 64,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0,
            }}
          >
            {m.icon}
            <span style={{ fontSize: 12 }}>{m.label}</span>
          </Button>
        ))}
      </div>

      {showBrushSize && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Button size="icon-sm" disabled={loading} onClick={() => handleBrushSizeChange(Math.max(brushRange.min, brushSize - brushRange.step))}>
              <Minus size={14} />
            </Button>
            <div style={{ flex: 1, margin: '0 4px' }}>
              <Slider
                min={brushRange.min}
                max={brushRange.max}
                step={brushRange.step}
                value={brushSize}
                disabled={loading}
                onValueChange={value => handleBrushSizeChange(Array.isArray(value) ? value[0] : value)}
              />
            </div>
            <Button size="icon-sm" disabled={loading} onClick={() => handleBrushSizeChange(Math.min(brushRange.max, brushSize + brushRange.step))}>
              <Plus size={14} />
            </Button>
            <span style={{ fontSize: 12, minWidth: 42, textAlign: 'right' }}>{brushSize}px</span>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Tooltip>
          <TooltipTrigger render={<Button disabled={loading} onClick={handleUndo} style={{ flex: 1 }} />}>
            <Undo2 size={14} />
            {translate('sidePanel.inpaintUndo')}
          </TooltipTrigger>
          <TooltipContent>撤销</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger render={<Button disabled={loading} onClick={handleRedo} style={{ flex: 1 }} />}>
            <Redo2 size={14} />
            {translate('sidePanel.inpaintRedo')}
          </TooltipTrigger>
          <TooltipContent>重做</TooltipContent>
        </Tooltip>
        <Button variant="destructive" disabled={loading} onClick={handleClearAll} style={{ flex: 1 }}>
          <Trash2 size={14} />
          {translate('sidePanel.inpaintClear')}
        </Button>
      </div>

      <Button className="w-full" disabled={loading} onClick={handleExport}>
        {loading && <Spinner />}
        {loading ? translate('sidePanel.inpaintProcessing') : translate('sidePanel.inpaintConfirm')}
      </Button>
    </div>
  );
});
