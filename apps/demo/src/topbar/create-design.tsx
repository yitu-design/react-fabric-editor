// 业务层：创建设计弹窗
import type { StoreType } from '@ydesign/react-editor/model/store';
import type { ProjectType } from '../project';
import type { ApiResponse } from '../utils/use-axios';
import { Button } from '@ydesign/react-editor/components/ui/button';
import { ColorPicker, type Color } from '@ydesign/react-editor/components/ui/color-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@ydesign/react-editor/components/ui/dialog';
import { Input } from '@ydesign/react-editor/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ydesign/react-editor/components/ui/select';
import { toast } from '@ydesign/react-editor/components/ui/sonner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@ydesign/react-editor/components/ui/tooltip';
import {
  Grid2X2,
  Star,
  ShoppingBag,
  FileText,
  Presentation,
  Share2,
  Printer,
  ImagePlus,
  FolderPlus,
  LockKeyholeOpen,
  LockKeyhole,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useRef, useState, useMemo, useCallback } from 'react';
import styled from 'styled-components';
import { unitToPx, pxToUnitRounded } from '@ydesign/react-editor/utils/unit';

import axios from '../utils/use-axios';
import { uploadImage } from '../utils/api';
import { PSDParser } from './psd-parser';

const categories = [
  { key: 'all', label: '全部', icon: Grid2X2 },
  { key: 'common', label: '常用尺寸', icon: Star },
  { key: 'ecommerce', label: '电商物料', icon: ShoppingBag },
  { key: 'office', label: '行政办公', icon: FileText },
  { key: 'presentation', label: '演示文稿', icon: Presentation },
  { key: 'social', label: '社交媒体', icon: Share2 },
  { key: 'print', label: '印刷物料', icon: Printer },
];

const presetSizes = [
  {
    key: 'common',
    label: '常用尺寸',
    sizes: [
      {
        icon: <FolderPlus size={24} />,
        name: '电商主图（1:1）',
        desc: '1440x1440px',
        width: 1440,
        height: 1440,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '电商主图（1:1）',
        desc: '800x800px',
        width: 800,
        height: 800,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '手机海报',
        desc: '1242x2208px',
        width: 1242,
        height: 2208,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '小红书封面',
        desc: '1242x1656px',
        width: 1242,
        height: 1656,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '竖版视频封面',
        desc: '1080x1920px',
        width: 1080,
        height: 1920,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: 'PPT（16:9）',
        desc: '1920x1080px',
        width: 1920,
        height: 1080,
        unit: 'px',
      },
    ],
  },
  {
    key: 'ecommerce',
    label: '电商物料',
    sizes: [
      {
        icon: <FolderPlus size={24} />,
        name: '电商主图（1:1）',
        desc: '1440x1440px',
        width: 1440,
        height: 1440,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '电商主图（1:1）',
        desc: '800x800px',
        width: 800,
        height: 800,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '电商主图（3:4）',
        desc: '1440x1920px',
        width: 1440,
        height: 1920,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '电商主图（3:4）',
        desc: '750x1000px',
        width: 750,
        height: 1000,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '直播间背景',
        desc: '1242x2690px',
        width: 1242,
        height: 2690,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '电商详情页',
        desc: '750x1000px',
        width: 750,
        height: 1000,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '电商竖版海报',
        desc: '1200x1920px',
        width: 1200,
        height: 1920,
        unit: 'px',
      },
    ],
  },
  {
    key: 'office',
    label: '行政办公',
    sizes: [
      {
        icon: <FolderPlus size={24} />,
        name: '简历',
        desc: '2480x3507px',
        width: 2480,
        height: 3507,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '工牌工作证',
        desc: '709x1087px',
        width: 709,
        height: 1087,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '奖状证书',
        desc: '3437x2550px',
        width: 3437,
        height: 2550,
        unit: 'px',
      },
    ],
  },
  {
    key: 'presentation',
    label: '演示文稿',
    sizes: [
      {
        icon: <FolderPlus size={24} />,
        name: 'PPT（16:9）',
        desc: '1920x1080px',
        width: 1920,
        height: 1080,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: 'PPT（4:3）',
        desc: '1024x768px',
        width: 1024,
        height: 768,
        unit: 'px',
      },
    ],
  },
  {
    key: 'social',
    label: '社交媒体',
    sizes: [
      {
        icon: <FolderPlus size={24} />,
        name: '手机海报',
        desc: '1242x2208px',
        width: 1242,
        height: 2208,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '手机全屏海报',
        desc: '1242x2688px',
        width: 1242,
        height: 2688,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '竖版视频封面',
        desc: '1080x1920px',
        width: 1080,
        height: 1920,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '横版视频封面',
        desc: '1920x1080px',
        width: 1920,
        height: 1080,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '小红书封面',
        desc: '1242x1656px',
        width: 1242,
        height: 1656,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '抖音图文带货',
        desc: '1242x1656px',
        width: 1242,
        height: 1656,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '公众号首图',
        desc: '900x383px',
        width: 900,
        height: 383,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '公众号次图',
        desc: '900x800px',
        width: 900,
        height: 800,
        unit: 'px',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '长图海报',
        desc: '800x2000px',
        width: 800,
        height: 2000,
        unit: 'px',
      },
    ],
  },
  {
    key: 'print',
    label: '印刷物料',
    sizes: [
      {
        icon: <FolderPlus size={24} />,
        name: '一寸证件照',
        desc: '23x35mm',
        width: 25,
        height: 35,
        unit: 'mm',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '二寸证件照',
        desc: '35x53mm',
        width: 35,
        height: 53,
        unit: 'mm',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '1.8米展架',
        desc: '80x180cm',
        width: 80,
        height: 180,
        unit: 'cm',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '2m易拉宝',
        desc: '80x200cm',
        width: 80,
        height: 200,
        unit: 'cm',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '名片',
        desc: '96x60mm',
        width: 96,
        height: 60,
        unit: 'mm',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '优惠券',
        desc: '186x66mm',
        width: 186,
        height: 66,
        unit: 'mm',
      },
      {
        icon: <FolderPlus size={24} />,
        name: '传单',
        desc: '216x291cm',
        width: 216,
        height: 291,
        unit: 'cm',
      },
    ],
  },
];

const OpenBtn = styled.div`
  padding: 16px 24px;
  height: 60px;
  flex: 1;
  display: flex;
  cursor: pointer;
  align-items: center;
  border-radius: 8px;
  border: 1px dashed #d0d2d6;
  &:hover {
    background-color: rgba(0, 31, 92, 0.06);
  }
  span {
    margin-left: 8px;
  }
`;

const CreaterContent = styled.div`
  flex: 1;
  margin-left: 14px;
  height: 100%;

  .createrContentInner {
    margin-bottom: 16px;
  }

  .scrollbars div:first-child {
    scroll-behavior: smooth;
  }

  .Widget.categorySection[data-is-folded='false'] .categoryFoldBtn,
  .Widget.categorySection[data-is-multi-row='false'] .categoryFoldBtn {
    display: none;
  }

  .Widget.categorySection[data-is-folded='true'] ul {
    height: 97px;
    overflow: hidden;
  }
`;

const CanvasSize = styled.div`
  width: 100%;
  height: 100%;
  position: relative;
  padding-top: 16px;
  overflow: hidden;

  display: flex;
  flex-direction: column;
  align-items: center;

  border-radius: 8px;
  background-color: rgba(0, 0, 0, 0.05);

  .canvasSizeName {
    color: #616366;
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
    margin-top: 8px;
  }

  .canvasSizeSize {
    height: 14px;
    overflow: hidden;
    width: 100%;
    margin-top: 4px;

    span {
      color: #abadb2;
      display: block;
      font-size: 20px;
      font-weight: 400;
      height: 200%;
      line-height: 26px;
      text-align: center;
      -webkit-transform: scale(0.5);
      transform: scale(0.5);
      -webkit-transform-origin: top left;
      transform-origin: top left;
      width: 200%;
    }
  }

  .canvasSizeMask {
    background: rgba(0, 0, 0, 0.25);
    display: none;
    height: 100%;
    left: 0;
    position: absolute;
    top: 0;
    width: 100%;
  }
  .canvasSizeMask,
  .canvasSizeMask button {
    justify-content: center;
    align-items: center;
  }

  .canvasSizeMask button {
    background-color: #fff;
    width: 66px;
    height: 26px;
    display: flex;
    padding: 0 8px;
    outline: none;
    line-height: 16px;
    font-size: 12px;
    cursor: pointer;
    color: #1c1d1f;
    border-radius: 6px;
  }
  .canvasSizeMask button:active {
    background-color: #f2f2f2;
  }

  &:hover .canvasSizeMask {
    display: flex;
  }
`;

const CustomCreateBox = styled.div`
  display: flex;
  margin-top: 20px;
  flex-direction: column;
  gap: 8px;
  position: relative;

  .sizeWarning {
    width: 100%;
    padding: 4px 8px;
    font-size: 12px;
    color: #ff4d4f;
    background-color: #fff2f0;
    border: 1px solid #ffccc7;
    border-radius: 4px;
  }

  .customCreateRow {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    width: 100%;
    min-width: 0;
  }

  .Widget.sizeInpueBox {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;
  }

  .Widget.sizeInpueBox .sizeInput {
    flex: 1;
    min-width: 0;
  }

  .Widget.sizeInpueBox .linkIcon {
    padding: 8px;
    background-color: #001f5c0f;
    border-radius: 8px;
    margin: 0 4px;
    flex-shrink: 0;
  }

  .widgets-color-picker {
    flex-shrink: 0;
  }
`;

type Size = { name: string; desc: string; width: number; height: number; unit: string; bgColor?: string };

interface CreateDesignProps {
  store: StoreType;
  project: ProjectType;
  visible: boolean;
  onClose: () => void;
  onConfirm: (size: Size) => void;
  mode?: 'create' | 'open'; // 如果是create就设置本地画布尺寸即可，如果是open就需要新建一个url跳转
}
// 默认 DPI（fabric 底层统一 72）
const DEFAULT_DPI = 72;
// 尺寸限制（px）
const MIN_SIZE_PX = 130;
const MAX_SIZE_PX = 8000;

export const CreateDesign = ({ project, visible, onClose, onConfirm }: CreateDesignProps) => {
  const [activeCategory, setActiveCategory] = useState('all');
  const scrollRef = useRef<HTMLDivElement>(null);

  // 自定义创建区域状态
  const [customWidth, setCustomWidth] = useState<number | null>(null);
  const [customHeight, setCustomHeight] = useState<number | null>(null);
  const [customUnit, setCustomUnit] = useState<string>('px');
  const [isLocked, setIsLocked] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number>(1);
  const [bgColor, setBgColor] = useState<string>('#ffffff');

  const [psdVisible, setPsdVisible] = useState(false);
  const [popupHelpOpen, setPopupHelpOpen] = useState(false);

  // 将当前输入值转换为 px
  const widthInPx = useMemo(
    () => (customWidth ? unitToPx({ unitVal: customWidth, dpi: DEFAULT_DPI, unit: customUnit }) : 0),
    [customWidth, customUnit]
  );
  const heightInPx = useMemo(
    () => (customHeight ? unitToPx({ unitVal: customHeight, dpi: DEFAULT_DPI, unit: customUnit }) : 0),
    [customHeight, customUnit]
  );

  // 校验尺寸是否在范围内
  const hasValue = customWidth != null && customHeight != null && customWidth > 0 && customHeight > 0;
  const isTooLarge = hasValue && (widthInPx > MAX_SIZE_PX || heightInPx > MAX_SIZE_PX);
  const isTooSmall = hasValue && (widthInPx < MIN_SIZE_PX || heightInPx < MIN_SIZE_PX);
  const isInvalid = !hasValue || isTooLarge || isTooSmall;

  const sizeWarning = isTooLarge
    ? `超出画布尺寸限制：${MAX_SIZE_PX} * ${MAX_SIZE_PX} px`
    : isTooSmall
      ? `低于画布尺寸限制：${MIN_SIZE_PX} * ${MIN_SIZE_PX} px`
      : '';

  // 宽度变化（锁定比例时联动高度）
  const handleWidthChange = useCallback(
    (val: number | null) => {
      setCustomWidth(val);
      if (isLocked && val && val > 0) {
        setCustomHeight(Math.round(val / aspectRatio));
      }
    },
    [isLocked, aspectRatio]
  );

  // 高度变化（锁定比例时联动宽度）
  const handleHeightChange = useCallback(
    (val: number | null) => {
      setCustomHeight(val);
      if (isLocked && val && val > 0) {
        setCustomWidth(Math.round(val * aspectRatio));
      }
    },
    [isLocked, aspectRatio]
  );

  // 切换锁定比例
  const toggleLock = useCallback(() => {
    if (!isLocked && customWidth && customHeight && customWidth > 0 && customHeight > 0) {
      setAspectRatio(customWidth / customHeight);
    }
    setIsLocked(prev => !prev);
  }, [isLocked, customWidth, customHeight]);

  // 单位切换
  const handleUnitChange = useCallback(
    (newUnit: string) => {
      // 先把当前值转回 px，再转成新单位
      if (customWidth) {
        const wPx = unitToPx({ unitVal: customWidth, dpi: DEFAULT_DPI, unit: customUnit });
        setCustomWidth(Math.round(pxToUnitRounded({ px: wPx, dpi: DEFAULT_DPI, unit: newUnit as any, precious: 0 })));
      }
      if (customHeight) {
        const hPx = unitToPx({ unitVal: customHeight, dpi: DEFAULT_DPI, unit: customUnit });
        setCustomHeight(Math.round(pxToUnitRounded({ px: hPx, dpi: DEFAULT_DPI, unit: newUnit as any, precious: 0 })));
      }
      setCustomUnit(newUnit);
    },
    [customWidth, customHeight, customUnit]
  );

  // 创建跳转
  const handleCreate = useCallback(() => {
    if (isInvalid) return;
    const createInfo = JSON.stringify({ bg: { backgroundColor: bgColor } });
    const params = new URLSearchParams({
      create: '',
      createEmptyPoster: 'true',
      createInfo,
      height: String(customHeight),
      unit: customUnit,
      width: String(customWidth),
    });
    console.log('params 的参数 ---> ', params.toString());
    console.log('project ', project.urls.editorUrl);
    window.open(`${project.urls.editorUrl}?${params.toString()}`, '_blank');
  }, [isInvalid, bgColor, heightInPx, widthInPx, customUnit]);

  const handleCategoryClick = (key: string) => {
    setActiveCategory(key);
    const container = scrollRef.current;
    if (!container) return;
    const target = container.querySelector(`[data-category-id="${key}"]`) as HTMLElement;
    if (target) {
      container.scrollTo({ top: target.offsetTop, behavior: 'smooth' });
    }
  };

  const [foldedMap, setFoldedMap] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    presetSizes.forEach(item => {
      map[item.key] = item.sizes.length > 6;
    });
    return map;
  });

  return (
    <>
      <Dialog
        open={visible}
        onOpenChange={open => {
          if (!open) onClose();
        }}
      >
        <DialogContent className="flex h-[550px] max-w-[880px] flex-col overflow-hidden p-0">
          <DialogHeader className="px-5 pt-5">
            <DialogTitle>创建设计</DialogTitle>
          </DialogHeader>
          <div className="flex min-h-0 flex-1 overflow-hidden p-5">
        <div
          className="createrSideBar"
          style={{ width: 140 }}
        >
          {categories.map(item => (
            <div
              key={item.key}
              data-active={item.key === activeCategory}
              className={cn(
                'createrSideBarItem',
                'flex h-[40px] px-2 mb-2 cursor-pointer rounded-md items-center hover:bg-accent',
                {
                  'bg-primary/10 text-primary hover:bg-primary/15': item.key === activeCategory,
                }
              )}
              onClick={() => handleCategoryClick(item.key)}
            >
              <item.icon size={16} className="ml-2" />
              <span className="ml-2">{item.label}</span>
            </div>
          ))}
        </div>
        <CreaterContent>
          <div className="scrollbars" style={{ position: 'relative', overflow: 'hidden', width: '100%', height: '100%' }}>
            <div ref={scrollRef} style={{ position: 'absolute', inset: 0, overflow: 'scroll' }}>
              <div className="createrContentInner">
                <div data-category-id="all"></div>
                <div className="openBtns flex">
                  <OpenBtn
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*';
                      input.onchange = async () => {
                        const file = input.files?.[0];
                        if (!file) return;
                        try {
                          toast.loading('正在上传...');
                          const post = uploadImage();
                          const formData = new FormData();
                          formData.append('file', file);
                          formData.append('isTemporary', 'true');
                          const res = (await axios.post(post.url, formData, {
                            headers: { 'Content-Type': 'multipart/form-data' },
                          })) as ApiResponse<{ url: string; width: number; height: number }>;

                          const { url, width, height } = res.result;
                          const encodedUrl = encodeURIComponent(encodeURIComponent(url));
                          const params = new URLSearchParams({
                            createEmptyPoster: 'true',
                            width: String(width),
                            height: String(height),
                            unit: 'px',
                          });
                          toast.dismiss();
                          const targetUrl = `${project.urls.editorUrl}/?${params.toString()}&open=${encodedUrl}`;
                          const newWindow = window.open(targetUrl, '_blank');
                          if (!newWindow || newWindow.closed) {
                            setPopupHelpOpen(true);
                          }
                        } catch (err: any) {
                          toast.dismiss();
                          const errMsg = err?.message || '上传失败，请重试';
                          toast.error(errMsg);
                          console.error('上传失败:', errMsg, err);
                        }
                      };
                      input.click();
                    }}
                  >
                    <ImagePlus className="text-primary" />
                    <span>打开图片</span>
                  </OpenBtn>
                  <Tooltip>
                    <TooltipTrigger render={<span style={{ marginLeft: 12, flex: 1, display: 'flex' }} />}>
                      <OpenBtn style={{ flex: 1, width: '100%' }} onClick={() => setPsdVisible(true)}>
                        <FolderPlus className="text-primary" />
                        <span>打开PSD</span>
                      </OpenBtn>
                    </TooltipTrigger>
                    <TooltipContent>仅支持psd格式文件</TooltipContent>
                  </Tooltip>
                </div>
                {presetSizes.map(item => (
                  <div
                    key={item.key}
                    className={cn('Widget categorySection', 'mt-6')}
                    data-category-id={item.key}
                    data-is-folded={foldedMap[item.key] ?? false}
                    data-is-multi-row={item.sizes.length > 6 ? true : false} // 是否有更多尺寸
                  >
                    <div className={cn('categoryHeader', 'flex items-center justify-between')}>
                      <div className="categoryTitle text-sm font-semibold">{item.label}</div>
                      <div
                        className="categoryFoldBtn flex items-center cursor-pointer"
                        onClick={() => setFoldedMap(prev => ({ ...prev, [item.key]: false }))}
                      >
                        <span className="text-[#616366]">查看更多</span>
                      </div>
                    </div>
                    {item.key === 'common' && (
                      <CustomCreateBox>
                        {sizeWarning && <div className="sizeWarning">{sizeWarning}</div>}
                        <div className="customCreateRow">
                          <div className="Widget sizeInpueBox">
                            <div className="sizeInput">
                              <div className="relative">
                              <span className="pointer-events-none absolute left-2.5 top-1/2 z-10 -translate-y-1/2 text-xs text-muted-foreground">宽</span>
                              <Input
                                type="number"
                                value={customWidth ?? ''}
                                min={0}
                                step={1}
                                aria-invalid={isTooLarge || isTooSmall}
                                onChange={event => handleWidthChange(event.target.value === '' ? null : event.target.valueAsNumber)}
                                className="pl-8"
                                style={{ width: '100%' }}
                              />
                              </div>
                            </div>
                            <Tooltip>
                              <TooltipTrigger render={<div className="linkIcon" style={{ cursor: 'pointer' }} onClick={toggleLock} />}>
                                {isLocked ? <LockKeyhole size={16} /> : <LockKeyholeOpen size={16} />}
                              </TooltipTrigger>
                              <TooltipContent>{isLocked ? '解锁比例' : '锁定比例'}</TooltipContent>
                            </Tooltip>
                            <div className="sizeInput">
                              <div className="relative">
                              <span className="pointer-events-none absolute left-2.5 top-1/2 z-10 -translate-y-1/2 text-xs text-muted-foreground">高</span>
                              <Input
                                type="number"
                                value={customHeight ?? ''}
                                min={0}
                                step={1}
                                aria-invalid={isTooLarge || isTooSmall}
                                onChange={event => handleHeightChange(event.target.value === '' ? null : event.target.valueAsNumber)}
                                className="pl-8"
                                style={{ width: '100%' }}
                              />
                              </div>
                            </div>
                            <div className="sizeUnitSelect" style={{ width: 98, marginLeft: 12, flexShrink: 0 }}>
                              <Select value={customUnit} onValueChange={value => handleUnitChange(value as string)}>
                                <SelectTrigger className="w-[98px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="px">px 像素</SelectItem>
                                  <SelectItem value="cm">cm 厘米</SelectItem>
                                  <SelectItem value="mm">mm 毫米</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <div className="widgets-color-picker" style={{ width: 98, marginLeft: 12 }}>
                            <ColorPicker
                              mode="single"
                              format="hex"
                              // showText
                              value={bgColor}
                              onChange={(color: Color) => setBgColor(color.toHexString())}
                              styles={{
                                root: {
                                  width: 98,
                                },
                                body: {
                                  width: 92,
                                },
                              }}
                            />
                          </div>
                          <Button
                            disabled={isInvalid}
                            style={{ width: 98, marginLeft: 12, flexShrink: 0 }}
                            onClick={handleCreate}
                          >
                            创建
                          </Button>
                        </div>
                      </CustomCreateBox>
                    )}
                    <ul className="flex mt-4 flex-wrap gap-3">
                      {item.sizes.map((size, index) => (
                        <li key={index} style={{ width: 'calc((100% - 60px) / 6)', height: 97 }}>
                          <CanvasSize>
                            {size.icon}
                            <div className="canvasSizeName">{size.name}</div>
                            <div className="canvasSizeSize">
                              <span>{size.desc}</span>
                            </div>
                            <div
                              className="canvasSizeMask"
                              onClick={() => {
                                onConfirm({ ...size, bgColor });
                              }}
                            >
                              <button type="button">创建</button>
                            </div>
                          </CanvasSize>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CreaterContent>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={popupHelpOpen} onOpenChange={setPopupHelpOpen}>
        <DialogContent className="max-w-[480px]">
          <DialogHeader>
            <DialogTitle>允许显示弹出窗口</DialogTitle>
            <DialogDescription>你需要授权本站在浏览器打开多个窗口。</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <p><b>第1步</b>：点击浏览器右侧顶部弹出的阻止程序图标。</p>
            <p><b>第2步</b>：点击始终允许显示弹出式窗口和进行重定向。</p>
            <p><b>第3步</b>：点击完成按钮，即可正常使用功能。</p>
          </div>
          <DialogFooter>
            <Button onClick={() => setPopupHelpOpen(false)}>我知道啦</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <PSDParser
        visible={psdVisible && visible}
        onClose={() => setPsdVisible(false)}
        onSuccess={onClose}
      />
    </>
  );
};
