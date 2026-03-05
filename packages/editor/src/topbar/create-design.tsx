// 公共的创建设计组件
import type { StoreType } from '@/model/store';

import { Modal } from 'antd';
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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRef, useState } from 'react';
import styled from 'styled-components';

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
  background-color: #f6f7fa;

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

type Size = { name: string; desc: string; width: number; height: number; unit: string };

interface CreateDesignProps {
  store: StoreType;
  visible: boolean;
  onClose: () => void;
  onConfirm: (size: Size) => void;
  mode?: 'create' | 'open'; // 如果是create就设置本地画布尺寸即可，如果是open就需要新建一个url跳转
}
export const CreateDesign = ({ visible, onClose, onConfirm }: CreateDesignProps) => {
  const [activeCategory, setActiveCategory] = useState('all');
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleCategoryClick = (key: string) => {
    setActiveCategory(key);
    const container = scrollRef.current;
    if (!container) return;
    const target = container.querySelector(`[data-category-id="${key}"]`) as HTMLElement;
    if (target) {
      container.scrollTo({ top: target.offsetTop, behavior: 'smooth' });
    }
  };
  // const [sizeList, setSizeList] = useState(presetSizes);
  const [foldedMap, setFoldedMap] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    presetSizes.forEach(item => {
      map[item.key] = item.sizes.length > 6;
    });
    return map;
  });

  return (
    <Modal
      title="创建设计"
      open={visible}
      onCancel={onClose}
      // onOk={onConfirm}
      footer={null}
      width={'70%'}
      maskClosable={false}
      styles={{
        body: {
          display: 'flex',
          flex: 1,
          padding: '20px 0',
          height: '100%',
        },
        container: {
          height: 550,
        },
      }}
    >
      <div className="createrSideBar" style={{ width: 140 }}>
        {categories.map(item => (
          <div
            key={item.key}
            data-active={item.key === activeCategory}
            className={cn(
              'createrSideBarItem',
              'flex h-[40px] px-2 mb-2 cursor-pointer rounded-md items-center hover:bg-[#f2f2f2] text-[#333]',
              { 'bg-[#1677ff4d] hover:bg-[#1677ff4d]': item.key === activeCategory }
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
                <OpenBtn>
                  <ImagePlus style={{ color: '#1677ff' }} />
                  <span>打开图片</span>
                </OpenBtn>
                <OpenBtn style={{ marginLeft: 12 }}>
                  <FolderPlus style={{ color: '#1677ff' }} />
                  <span>打开PSD</span>
                </OpenBtn>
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
                              onConfirm(size);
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
    </Modal>
  );
};
