// 公共的创建设计组件
import type { StoreType } from '@/model/store';

import { Modal } from 'antd';
import { Grid2X2, Star, ShoppingBag, FileText, Presentation, Share2, Printer } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

const categories = [
  { key: 'all', label: '全部', icon: Grid2X2 },
  { key: 'common', label: '常用尺寸', icon: Star },
  { key: 'ecommerce', label: '电商物料', icon: ShoppingBag },
  { key: 'office', label: '行政办公', icon: FileText },
  { key: 'presentation', label: '演示文稿', icon: Presentation },
  { key: 'social', label: '社交媒体', icon: Share2 },
  { key: 'print', label: '印刷物料', icon: Printer },
];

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
              <div data-category-id="all">123</div>
              <div className="openBtns"></div>
              <div className="Widget categorySection" data-category-id="2"></div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
