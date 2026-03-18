import { App, Modal, Upload } from 'antd';
import { Inbox } from 'lucide-react';

import type { UploadProps } from 'antd';
import { useRef, useState } from 'react';

import { psdParse, createRecord } from '@/utils/api';
import axios from '@/utils/use-axios';

const { Dragger } = Upload;

interface PSDParserProps {
  visible: boolean;
  onClose: () => void;
}

export const PSDParser = ({ visible, onClose }: PSDParserProps) => {
  const { message } = App.useApp();
  const [uploading, setUploading] = useState(false);
  // 用 ref 持有 message.loading 返回的关闭函数，方便随时关闭
  const hideLoadingRef = useRef<(() => void) | null>(null);

  const props: UploadProps = {
    name: 'file-psd',
    multiple: false,
    accept: '.psd',
    showUploadList: false,

    // 文件选择前校验
    beforeUpload(file) {
      const isPsd = file.name.toLowerCase().endsWith('.psd');
      if (!isPsd) {
        message.error('仅支持 .psd 格式文件');
        return Upload.LIST_IGNORE;
      }
      return true;
    },

    // 用自己的 axios 接管上传，不走 antd 内置的 XHR
    customRequest(options) {
      const { file, onSuccess, onError, onProgress } = options;

      setUploading(true);
      // 显示 loading 提示，duration=0 表示不自动关闭
      hideLoadingRef.current = message.loading('PSD 文件解析中，请稍候...', 0);

      const formData = new FormData();
      formData.append('file', file);

      axios
        .post(psdParse().url, formData, {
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

    // onChange 是 antd Upload 的统一状态回调，
    // 无论是点击上传还是拖拽上传，文件状态变化都会经过这里：
    //   uploading → done / error
    // onDrop 只是拖拽放下时的原生事件回调，仅用于获取拖入的文件列表，
    // 实际上传流程仍然走 customRequest → onChange
    onChange(info) {
      const { status } = info.file;
      console.log('info', info);

      if (status === 'done') {
        // 关闭 loading
        hideLoadingRef.current?.();
        hideLoadingRef.current = null;
        setUploading(false);

        message.success(`${info.file.name} 解析成功`);

        // TODO: 这里可以处理解析结果，比如加载到编辑器中
        const result = info.file.response;
        console.log('PSD 解析结果:', result);

        // 创建作图记录
        const postData = createRecord(result);
        console.log('postData', postData);
      } else if (status === 'error') {
        // 关闭 loading
        hideLoadingRef.current?.();
        hideLoadingRef.current = null;
        setUploading(false);

        const errMsg = info.file.error?.message || '解析失败，请重试';
        message.error(errMsg);
      }
    },
  };

  return (
    <Modal
      width={750}
      title="上传 PSD 文件"
      open={visible}
      onCancel={() => {
        // 上传中禁止关闭弹窗
        if (uploading) {
          message.warning('文件正在解析中，请稍候...');
          return;
        }
        onClose();
      }}
      footer={null}
      mask={{
        closable: !uploading,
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
        <Dragger {...props} disabled={uploading}>
          <p className="flex items-center justify-center">
            <Inbox size={60} />
          </p>
          <p className="ant-upload-text">{uploading ? '解析中...' : '拖拽文件到此处上传或点击上传'}</p>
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
