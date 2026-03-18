import { App, Modal, Upload } from 'antd';
import { Inbox } from 'lucide-react';
import { ApiResponse } from '@/utils/use-axios';
import type { UploadProps } from 'antd';
import { useRef, useState } from 'react';

import { psdParse, createRecord } from '@/utils/api';
import axios from '@/utils/use-axios';
import { useProject } from '@/project';

const { Dragger } = Upload;

interface PSDParserProps {
  visible: boolean;
  onClose: () => void;
}

export const PSDParser = ({ visible, onClose }: PSDParserProps) => {
  const { message, modal } = App.useApp();
  const [uploading, setUploading] = useState(false);
  // 用 ref 持有 message.loading 返回的关闭函数，方便随时关闭
  const hideLoadingRef = useRef<(() => void) | null>(null);
  const project = useProject();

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
    async onChange(info) {
      const { status } = info.file;
      console.log('info', info);

      if (status === 'done') {
        // 关闭 loading
        hideLoadingRef.current?.();
        hideLoadingRef.current = null;
        setUploading(false);

        message.success(`${info.file.name} 解析成功`);

        // TODO: 这里可以处理解析结果，比如加载到编辑器中
        const parserRes = info.file.response;
        console.log('PSD 解析结果:', parserRes.result);
        const { thumbnailUrl, content, name, width, height, filename, parseUrl } = parserRes.result;
        const postRecord = {
          sourceResourcesId: crypto.randomUUID(), //源素材id
          content: content,
          width: width,
          height: height,
          parseUrl: parseUrl,
          thumbnailUrl: thumbnailUrl,
          filename: filename,
          name: name,
          // categoryId: '9a349dc2-0882-4466-9c9d-85b3c0f32865',
        };
        console.log('postRecord ---> ', postRecord);
        // 创建作图记录
        const postData = createRecord(postRecord);
        console.log('postData', postData);
        try {
          const res = (await axios.post(postData.url, postData.data)) as ApiResponse;
          console.log('res ---> ', res.result);
          const record = res.result;

          // 新开编辑器url是做图记录
          const editUrl = `${project.urls.editorUrl}?id=${record.id}&type=record`;
          console.log('editUrl', editUrl);
          const newWindow = window.open(editUrl, '_blank');
          if (!newWindow || newWindow.closed) {
            modal.info({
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
