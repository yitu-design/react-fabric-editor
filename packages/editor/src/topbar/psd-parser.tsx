import { Modal, Upload, message } from 'antd';
import { Inbox } from 'lucide-react';

import type { UploadProps } from 'antd';

import { psdParse } from '@/utils/api';
import axios from '@/utils/use-axios';

const { Dragger } = Upload;

const props: UploadProps = {
  name: 'file-psd',
  multiple: false,
  accept: '.psd',
  // 用自己的 axios 接管上传，不走 antd 内置的 XHR
  customRequest(options) {
    const { file, onSuccess, onError, onProgress } = options;

    const formData = new FormData();
    formData.append('file', file);

    axios
      .post(psdParse(), formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress(e) {
          if (e.total && onProgress) {
            onProgress({ percent: Math.round((e.loaded / e.total) * 100) });
          }
        },
      })
      .then(res => {
        onSuccess?.(res);
      })
      .catch(err => {
        onError?.(err);
      });
  },
  onChange(info) {
    const { status } = info.file;
    if (status === 'done') {
      message.success(`${info.file.name} 上传成功`);
    } else if (status === 'error') {
      message.error(`${info.file.name} 上传失败`);
    }
  },
  onDrop(e) {
    console.log('Dropped files', e.dataTransfer.files);
  },
  showUploadList: false,
};

interface PSDParserProps {
  visible: boolean;
  onClose: () => void;
}
export const PSDParser = ({ visible, onClose }: PSDParserProps) => {
  return (
    <Modal
      width={750}
      title="上传文件"
      open={visible}
      onCancel={onClose}
      footer={null}
      mask={{
        closable: false,
      }}
      styles={{
        body: {
          height: 'calc(100% - 40px)',
          padding: '10px 0 0 0',
        },
        container: {
          height: 500,
        },
      }}
      centered
    >
      <div style={{ height: '100%' }}>
        <Dragger {...props}>
          <p className="flex items-center justify-center">
            <Inbox size={65} color="#4d4d4d" />
          </p>
          <p className="ant-upload-text">拖拽文件到此处上传或点击上传</p>
          <p className="ant-upload-hint">
            <a
              href="https://www.yuque.com/meitumcp/vvtts5/gfv8e5"
              target="_blank"
              onClick={e => {
                e.stopPropagation();
              }}
            >
              PSD文件导入规范
            </a>
          </p>
        </Dragger>
      </div>
    </Modal>
  );
};
