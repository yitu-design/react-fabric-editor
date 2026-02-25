import { Dropdown, Button, Modal, Input, Select } from 'antd';
import type { MenuProps } from 'antd';
import type { StoreType } from '@/model/store';
import type { ProjectType } from '@/project';
import {
  Menu,
  Plus,
  Grid2X2,
  Star,
  ShoppingBag,
  FileText,
  Presentation,
  Share2,
  Printer,
  Link2,
  Image,
  FileImage,
  Smartphone,
  Monitor,
  Square,
  Languages,
  Check,
} from 'lucide-react';
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { translate } from '@/utils/l10n';

// 左侧分类菜单
const categories = [
  { key: 'all', label: '全部', icon: Grid2X2 },
  { key: 'common', label: '常用尺寸', icon: Star },
  // { key: 'recent', label: '最近使用', icon: Clock },
  { key: 'ecommerce', label: '电商物料', icon: ShoppingBag },
  { key: 'office', label: '行政办公', icon: FileText },
  { key: 'presentation', label: '演示文稿', icon: Presentation },
  { key: 'social', label: '社交媒体', icon: Share2 },
  { key: 'print', label: '印刷物料', icon: Printer },
];

// 预设尺寸
const presetSizes = [
  { name: '电商主图（1:1）', width: 1440, height: 1440, unit: 'px' },
  { name: '电商主图（1:1）', width: 800, height: 800, unit: 'px' },
  { name: '手机海报', width: 1242, height: 2208, unit: 'px' },
  { name: '小红书封面', width: 1242, height: 1656, unit: 'px' },
  { name: '竖版视频封面', width: 1080, height: 1920, unit: 'px' },
  { name: 'PPT（16:9）', width: 1920, height: 1080, unit: 'px' },
];

export const FileMenu = observer(({ store, project }: { store: StoreType; project: ProjectType }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [customWidth, setCustomWidth] = useState<number>(800);
  const [customHeight, setCustomHeight] = useState<number>(800);
  const [unit, setUnit] = useState('px');

  const items: MenuProps['items'] = [
    {
      label: translate('topbar.newDesign'),
      key: 'new_design',
      icon: <Plus size={16} />,
    },
    {
      label: translate('topbar.language'),
      key: 'language',
      icon: (
        // antd有子元素的menu图标有点对不齐，需要套一层DIV自己控制
        <div style={{ height: 22, display: 'flex', alignItems: 'center' }}>
          <Languages size={16} />
        </div>
      ),
      children: [
        {
          key: 'en',
          label: 'English',
          onClick: () => {
            project.setLanguage('en');
          },
          extra: project.language === 'en' ? <Check size={16} /> : null,
        },
        {
          key: 'zh',
          label: '中文',
          onClick: () => {
            project.setLanguage('zh');
          },
          extra: project.language === 'zh' ? <Check size={16} /> : null,
        },
      ],
    },
  ];

  const onClick: MenuProps['onClick'] = ({ key }) => {
    if (key === 'new_design') {
      setIsModalOpen(true);
    }
  };

  const handleCreate = () => {
    // 根据单位转换尺寸
    let width = customWidth;
    let height = customHeight;
    if (unit === 'mm') {
      // mm 转 px (假设 96 DPI)
      width = Math.round(customWidth * 3.7795275591);
      height = Math.round(customHeight * 3.7795275591);
    } else if (unit === 'cm') {
      width = Math.round(customWidth * 37.795275591);
      height = Math.round(customHeight * 37.795275591);
    }
    store.setSize({ width, height });
    setIsModalOpen(false);
  };

  const handleSelectPreset = (preset: (typeof presetSizes)[0]) => {
    let width = preset.width;
    let height = preset.height;
    if (preset.unit === 'mm') {
      width = Math.round(preset.width * 3.7795275591);
      height = Math.round(preset.height * 3.7795275591);
    }
    store.setSize({ width, height });
    setIsModalOpen(false);
  };

  const handleCancel = () => {
    setIsModalOpen(false);
  };

  const swapDimensions = () => {
    setCustomWidth(customHeight);
    setCustomHeight(customWidth);
  };

  return (
    <>
      <Dropdown menu={{ items, onClick }} trigger={['click']} styles={{ root: { width: 188 } }}>
        <Button type="text">
          <Menu size={16} />
        </Button>
      </Dropdown>
      {/* 新建设计弹窗 */}
      <Modal
        title="创建设计"
        open={isModalOpen}
        onCancel={handleCancel}
        footer={null}
        maskClosable={false}
        width={840}
        styles={{
          container: {
            height: 540,
            overflow: 'hidden',
          },
          body: {
            height: 488,
          },
        }}
      >
        <div className="flex" style={{ padding: '16px 0px 0px 0px', height: '100%' }}>
          {/* 左侧分类导航 */}
          <div className="w-40 border-r border-gray-100 pr-2">
            {categories.map(cat => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.key}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer mb-1 ${
                    activeCategory === cat.key ? 'bg-blue-500 text-white' : 'hover:bg-gray-100'
                  }`}
                  onClick={() => setActiveCategory(cat.key)}
                >
                  <Icon size={16} />
                  <span className="text-sm">{cat.label}</span>
                </div>
              );
            })}
          </div>

          {/* 右侧内容区 */}
          <div className="flex-1 pl-6 overflow-y-auto">
            {/* 打开文件按钮 */}
            <div className="flex gap-4 mb-6">
              <div className="flex-1 flex items-center gap-2 px-4 py-3 border border-gray-200 rounded-lg cursor-pointer hover:border-blue-400">
                <Image size={20} className="text-blue-500" />
                <span>打开图片</span>
              </div>
              <div className="flex-1 flex items-center gap-2 px-4 py-3 border border-gray-200 rounded-lg cursor-pointer hover:border-blue-400">
                <FileImage size={20} className="text-blue-500" />
                <span>打开PSD</span>
              </div>
            </div>

            {/* 常用尺寸 */}
            <div className="mb-6">
              <h3 className="text-base font-medium mb-3">常用尺寸</h3>
              <div className="flex items-center gap-2 mb-4">
                <Input
                  type="number"
                  value={customWidth}
                  onChange={e => setCustomWidth(Number(e.target.value))}
                  suffix="宽"
                  style={{ width: 100 }}
                />
                <Button type="text" icon={<Link2 size={16} />} onClick={swapDimensions} />
                <Input
                  type="number"
                  value={customHeight}
                  onChange={e => setCustomHeight(Number(e.target.value))}
                  suffix="高"
                  style={{ width: 100 }}
                />
                <Select
                  value={unit}
                  onChange={setUnit}
                  style={{ width: 100 }}
                  options={[
                    { value: 'px', label: 'px 像素' },
                    { value: 'mm', label: 'mm 毫米' },
                    { value: 'cm', label: 'cm 厘米' },
                  ]}
                />
                <Button type="primary" onClick={handleCreate}>
                  创建
                </Button>
              </div>

              {/* 预设尺寸卡片 */}
              <div className="grid grid-cols-6 gap-3">
                {presetSizes.map((preset, index) => (
                  <div
                    key={index}
                    className="flex flex-col items-center p-3 border border-gray-200 rounded-lg cursor-pointer hover:border-blue-400 hover:shadow-sm"
                    onClick={() => handleSelectPreset(preset)}
                  >
                    <div className="w-10 h-10 flex items-center justify-center mb-2 text-gray-400">
                      {preset.width === preset.height ? (
                        <Square size={24} />
                      ) : preset.width < preset.height ? (
                        <Smartphone size={24} />
                      ) : (
                        <Monitor size={24} />
                      )}
                    </div>
                    <span className="text-xs text-center text-gray-700">{preset.name}</span>
                    <span className="text-xs text-gray-400">
                      {preset.width}*{preset.height} {preset.unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 电商物料 */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-medium">电商物料</h3>
                <span className="text-sm text-blue-500 cursor-pointer hover:underline">查看更多 &gt;</span>
              </div>
              <div className="grid grid-cols-6 gap-3">
                {presetSizes.slice(0, 4).map((preset, index) => (
                  <div
                    key={index}
                    className="flex flex-col items-center p-3 border border-gray-200 rounded-lg cursor-pointer hover:border-blue-400 hover:shadow-sm"
                    onClick={() => handleSelectPreset(preset)}
                  >
                    <div className="w-10 h-10 flex items-center justify-center mb-2 text-gray-400">
                      <ShoppingBag size={24} />
                    </div>
                    <span className="text-xs text-center text-gray-700">{preset.name}</span>
                    <span className="text-xs text-gray-400">
                      {preset.width}*{preset.height} {preset.unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
});
