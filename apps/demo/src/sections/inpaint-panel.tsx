/**
 * 消除笔交互 Panel
 *
 * 功能：
 * 1. 四种涂抹模式：涂抹(brush)、框选(rect)、圈选(lasso)、橡皮擦(eraser)
 * 2. 画笔大小调节（brush / eraser 模式可用）
 * 3. 撤销、重做、清空按钮
 * 4. 进入/退出模式时自动激活/停用 InpaintHandler
 * 5. 导出 mask + 底图，调用后台 API 处理
 */
import React, { useState, useEffect, useCallback } from 'react';
import { observer } from 'mobx-react-lite';
import { reaction } from 'mobx';
import { Button } from '@ydesign/react-editor/components/ui/button';
import { Slider } from '@ydesign/react-editor/components/ui/slider';
import { Spinner } from '@ydesign/react-editor/components/ui/spinner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@ydesign/react-editor/components/ui/tooltip';
import { toast } from '@ydesign/react-editor/components/ui/sonner';
import { Plus, Minus, Trash2, Pointer, SquareDashed, CircleDashed, Eraser, Undo2, Redo2 } from 'lucide-react';
import type { StoreType } from '@ydesign/react-editor/model/store';
import type { InpaintMode } from '@ydesign/core/legacy';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { inpaint } from '../utils/api';
import axios from '../utils/use-axios';
import { useProject } from '../project';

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
  const [brushRange, setBrushRange] = useState<{ min: number; max: number; step: number }>({ min: 1, max: 200, step: 1 });
  const [loading, setLoading] = useState(false);
  const [isActivated, setIsActivated] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const handler = store.editor?.inpaintHandler;

  // 激活消除笔模式：等待画布中有图片后再激活
  useEffect(() => {
    if (!handler || !store.editor) return;

    // 暂停自动保存
    const prev = project.skipSaving;
    project.skipSaving = true;

    // 订阅 handler 的状态变化（用于驱动 undo/redo 按钮可用态）
    const onStatus = (payload: { canUndo: boolean; canRedo: boolean; active: boolean }) => {
      setCanUndo(payload.canUndo);
      setCanRedo(payload.canRedo);
    };
    store.editor.on?.('inpaint:status', onStatus);

    // 激活逻辑：project 加载完成后激活
    const doActivate = () => {
      if (handler.active) return;
      handler.activate();
      setIsActivated(handler.active);
      // 计算动态范围
      const range = handler.computeBrushSizeRange();
      setBrushRange(range);
      // 计算默认画笔大小（夹在范围内）
      const defaultSize = Math.min(range.max, Math.max(range.min, handler.computeDefaultBrushSize()));
      setBrushSize(defaultSize);
      handler.setBrushSize(defaultSize);
    };

    let disposeReaction: (() => void) | null = null;
    if (project.status !== 'loading') {
      doActivate();
    } else {
      disposeReaction = reaction(
        () => project.status,
        status => {
          if (status !== 'loading') {
            doActivate();
            disposeReaction?.();
            disposeReaction = null;
          }
        }
      );
    }

    return () => {
      disposeReaction?.();
      store.editor?.off?.('inpaint:status', onStatus);
      handler.deactivate();
      project.skipSaving = prev;
    };
  }, [handler, store.editor, project]);

  // 模式切换
  const handleModeChange = useCallback(
    (newMode: InpaintMode) => {
      setMode(newMode);
      handler?.setMode(newMode);
    },
    [handler]
  );

  // 画笔大小
  const handleBrushSizeChange = useCallback(
    (value: number) => {
      setBrushSize(value);
      handler?.setBrushSize(value);
    },
    [handler]
  );

  const handleUndo = useCallback(() => handler?.undo(), [handler]);
  const handleRedo = useCallback(() => handler?.redo(), [handler]);

  // 清空
  const handleClearAll = useCallback(() => {
    handler?.clearAllMasks();
  }, [handler]);

  // 导出并调用 API
  const handleExport = useCallback(async () => {
    if (!handler) return;
    setLoading(true);
    handler.setBusy(true, translate('sidePanel.inpaintProcessing'));
    try {
      // 导出 File 版本（原图 + mask）
      const files = await handler.exportMaskAndImageAsFile({
        imageName: 'image.png',
        maskName: 'mask.png',
      });
      if (!files) {
        toast.error(translate('sidePanel.inpaintExportFailed'));
        return;
      }

      // // ===== 调试：查看导出的 image / mask =====
      // // createObjectURL 会生成 blob:http://... 的临时内存地址
      // // 直接复制到浏览器地址栏就能看图；也可以 open 到新标签页
      // const imageUrl = URL.createObjectURL(files.imageFile);
      // const maskUrl = URL.createObjectURL(files.maskFile);
      // console.log('[inpaint] imageFile:', files.imageFile, '\nimage blob url ->', imageUrl);
      // console.log('[inpaint] maskFile :', files.maskFile, '\nmask  blob url ->', maskUrl);
      // // 想直接打开看效果，取消下面两行注释：
      // // window.open(imageUrl, '_blank');
      // // window.open(maskUrl, '_blank');
      // // 用完记得释放内存（这里 60s 后释放，方便你复制链接到地址栏查看）
      // setTimeout(() => {
      //   URL.revokeObjectURL(imageUrl);
      //   URL.revokeObjectURL(maskUrl);
      // }, 60 * 1000);
      // ========================================

      const { method, url, data } = inpaint({
        imageFile: files.imageFile,
        maskFile: files.maskFile,
        sync: true,
      });

      const response: any = await axios({
        method: method || 'POST',
        url,
        data,
      });

      console.log('消除结果：', response);

      // 后端 state 状态码（参考接口文档）
      //  >= 1  ：成功（1=完成）
      //  0/2~6 ：中间态（排队/准备/等待/处理中 等）
      //  < 0   ：失败，每个码有不同含义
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

      // 显式失败：state 为负
      if (typeof state === 'number' && state < 0) {
        const mapped = STATE_ERROR_MAP[state] || `处理失败（state=${state}）`;
        toast.error(errMessage ? `${mapped}：${errMessage}` : mapped);
        // 失败后重置画布的画笔涂抹，方便用户重新涂抹
        handler.clearAllMasks();
        return;
      }

      // 成功但没拿到图片链接（理论上不会发生，防御一下）
      if (!resultImage) {
        toast.warning(state !== undefined && state >= 0 && state !== 1 ? '处理中，请稍后重试' : '处理完成，但未返回结果图片');
        return;
      }

      // 正常成功：替换画布原图（内部会同时清空 mask 并重置 undo/redo 栈）
      try {
        await handler.replaceTargetImageSrc(resultImage);
        toast.success(translate('sidePanel.inpaintSuccess'));
      } catch (e: any) {
        console.error('[inpaint] 替换图片失败', e);
        toast.error(e?.message || '结果图加载失败');
        // 替换失败也重置画笔
        handler.clearAllMasks();
      }
    } catch (err: any) {
      toast.error(err?.message || '请求失败');
      // 网络异常/请求失败也重置画笔
      handler?.clearAllMasks();
    } finally {
      handler.setBusy(false);
      setLoading(false);
    }
  }, [handler]);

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

      {/* 四种模式切换 */}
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

      {/* 画笔大小调节（brush / eraser 模式） */}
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

      {/* 撤销 / 重做 / 清空 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Tooltip>
          <TooltipTrigger render={<Button disabled={!canUndo || loading} onClick={handleUndo} style={{ flex: 1 }} />}>
            <Undo2 size={14} />
            {translate('sidePanel.inpaintUndo')}
          </TooltipTrigger>
          <TooltipContent>撤销</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger render={<Button disabled={!canRedo || loading} onClick={handleRedo} style={{ flex: 1 }} />}>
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

      {/* 导出按钮 */}
      <Button className="w-full" disabled={loading} onClick={handleExport}>
        {loading && <Spinner />}
        {loading ? translate('sidePanel.inpaintProcessing') : translate('sidePanel.inpaintConfirm')}
      </Button>
    </div>
  );
});
