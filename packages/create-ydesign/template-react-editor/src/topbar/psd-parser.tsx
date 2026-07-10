import { Modal, Upload, message } from '@ydesign/ui-react';
import { Inbox } from 'lucide-react';
import type { ApiResponse } from '../utils/use-axios';
import type { UploadProps } from '@ydesign/ui-react';
import { useRef, useState } from 'react';

import { psdParse, createRecord } from '../utils/api';
import axios from '../utils/use-axios';
import { useProject } from '../project';
import { v4 as uuidv4 } from 'uuid';

const { Dragger } = Upload;

interface PSDParserProps {
  visible: boolean;
  onClose: () => void;
}

export const PSDParser = ({ visible, onClose }: PSDParserProps) => {
  const [uploading, setUploading] = useState(false);
  const hideLoadingRef = useRef<(() => void) | null>(null);
  const project = useProject();

  const props: UploadProps = {
    name: 'file-psd',
    multiple: false,
    accept: '.psd',
    showUploadList: false,

    beforeUpload(file) {
      const isPsd = file.name.toLowerCase().endsWith('.psd');
      if (!isPsd) {
        message.error('仅支持 .psd 格式文件');
        return false;
      }
      return true;
    },

    customRequest(options) {
      const { file, onSuccess, onError, onProgress } = options;

      setUploading(true);
      hideLoadingRef.current = message.loading('PSD 文件解析中，请稍候...', 0);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('isTemporary', 'true');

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

    async onChange(info) {
      const { status } = info.file;

      if (status === 'done') {
        hideLoadingRef.current?.();
        hideLoadingRef.current = null;
        setUploading(false);

        message.success(`${info.file.name} 解析成功`);

        const parserRes = info.file.response as { result: Record<string, unknown> };
        const { thumbnailUrl, content, name, width, height, filename, parseUrl } = parserRes.result as {
          thumbnailUrl: string;
          content: unknown;
          name: string;
          width: number;
          height: number;
          filename: string;
          parseUrl: string;
        };
        const postRecord = {
          sourceResourcesId: uuidv4(),
          content,
          width,
          height,
          parseUrl,
          thumbnailUrl,
          filename,
          name,
        };

        const postData = createRecord(postRecord);

        try {
          const res = (await axios.post(postData.url, postData.data)) as ApiResponse;
          const record = res.result;
          const editUrl = `${project.urls.editorUrl}?id=${record.id}&type=record`;
          const newWindow = window.open(editUrl, '_blank');
          if (!newWindow || newWindow.closed) {
            Modal.info({
              title: '允许显示弹出窗口',
              width: 480,
              content: (
                <div style={{ padding: '16px 0' }}>
                  <p style={{ marginBottom: 8, color: '#666' }}>你需要授权本站在浏览器打开多个窗口。</p>
                  <div style={{ marginBottom: 12 }}>
                    <p>
                      <b>第1步</b>
                    </p>
                    <p>点击浏览器右侧顶部弹出的阻止程序图标。</p>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <p>
                      <b>第2步</b>
                    </p>
                    <p>点击始终允许显示弹出式窗口和进行重定向。</p>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <p>
                      <b>第3步</b>
                    </p>
                    <p>点击完成按钮，即可正常使用功能啦~</p>
                  </div>
                </div>
              ),
              okText: '我知道啦',
            });
          }
        } catch (error) {
          console.error(error);
        }
      } else if (status === 'error') {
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
      stacked
      trapFocus={false}
      restoreFocus={false}
      preventScroll={false}
      onCancel={() => {
        if (uploading) {
          message.warning('文件正在解析中，请稍候...');
          return;
        }
        onClose();
      }}
      footer={null}
      maskClosable={!uploading}
      styles={{
        body: {
          height: 'calc(100% - 40px)',
          padding: '20px',
        },
        // container: {
        //   height: 500,
        // },
      }}
    >
      <div style={{ height: '100%' }}>
        <Dragger {...props} disabled={uploading}>
          <p className="flex items-center justify-center">
            <Inbox size={60} />
          </p>
          <p className="ydl-upload-dragger__text">{uploading ? '解析中...' : '拖拽文件到此处上传或点击上传'}</p>
          <p className="ydl-upload-dragger__hint">
            <a
              href="https://www.yuque.com/meitumcp/vvtts5/gfv8e5"
              target="_blank"
              rel="noreferrer"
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
