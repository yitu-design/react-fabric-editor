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
import { useState } from 'react';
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
      },
      {
        icon: <FolderPlus size={24} />,
        name: '电商主图（1:1）',
        desc: '800x800px',
        width: 800,
        height: 800,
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

interface CreateDesignProps {
  store: StoreType;
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}
export const CreateDesign = ({ visible, onClose, onConfirm }: CreateDesignProps) => {
  const [activeCategory, setActiveCategory] = useState('all');
  return (
    <Modal
      title="创建设计"
      open={visible}
      onCancel={onClose}
      onOk={onConfirm}
      footer={null}
      width={'70%'}
      maskClosable={false}
      styles={{
        body: {
          display: 'flex',
          flex: 1,
          padding: '20px 0',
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
            onClick={() => setActiveCategory(item.key)}
          >
            <item.icon size={16} className="ml-2" />
            <span className="ml-2">{item.label}</span>
          </div>
        ))}
      </div>
      <div className={cn('createrContent', 'flex-1 ml-4')}>
        <div className="scrollbars" style={{ position: 'relative', overflow: 'hidden', width: '100%', height: '100%' }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'scroll' }}>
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
                <div className={cn('Widget categorySection', 'mt-4')} data-category-id={item.key} key={item.key}>
                  <div className={cn('categoryHeader', 'flex items-center justify-between')}>
                    <div className="categoryTitle">{item.label}</div>
                    <div className="categoryFoldBtn">
                      <span>查看更多</span>
                    </div>
                  </div>
                  <ul></ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
