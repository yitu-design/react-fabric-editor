// 公共的创建设计组件
import { Modal } from 'antd';
import type { StoreType } from '@/model/store';

interface CreateDesignProps {
  store: StoreType;
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}
export const CreateDesign = ({ visible, onClose, onConfirm }: CreateDesignProps) => {
  return (
    <Modal
      title="创建设计"
      open={visible}
      onCancel={onClose}
      onOk={onConfirm}
      footer={null}
      width={'70%'}
      maskClosable={false}
    >
      <div className="createrSideBar" style={{ width: 140 }}>
        左侧
      </div>
      <div className="createrContent">内容</div>
    </Modal>
  );
};
