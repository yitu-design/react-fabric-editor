/**
 * Upload —— 文件上传（含 Dragger），兼容 antd Upload 在 react-editor 中的常用 API。
 */
import { type ChangeEvent, type CSSProperties, type DragEvent, type ReactNode, useRef, useState } from 'react';
import { cn } from '../utils/cn';
import './upload.css';

const LIST_IGNORE = Symbol('ydl-upload-list-ignore');
export type UploadListIgnore = typeof LIST_IGNORE;

export interface UploadFile {
  uid: string;
  name: string;
  status?: 'uploading' | 'done' | 'error';
  response?: unknown;
  error?: Error;
  originFileObj?: File;
}

export interface UploadChangeParam {
  file: UploadFile;
  fileList: UploadFile[];
}

export interface UploadRequestOption {
  file: File | Blob;
  onSuccess?: (response: unknown) => void;
  onError?: (error: Error) => void;
  onProgress?: (event: { percent: number }) => void;
}

export interface UploadProps {
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  showUploadList?: boolean;
  name?: string;
  className?: string;
  style?: React.CSSProperties;
  beforeUpload?: (file: File) => boolean | UploadListIgnore | Promise<boolean | UploadListIgnore>;
  customRequest?: (options: UploadRequestOption) => void;
  onChange?: (info: UploadChangeParam) => void;
  children?: ReactNode;
}

const makeUid = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const UploadBase = ({
  accept,
  multiple,
  disabled,
  beforeUpload,
  customRequest,
  onChange,
  className,
  style,
  children,
}: UploadProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const processFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    for (const file of list) {
      if (beforeUpload) {
        const result = await beforeUpload(file);
        if (result === LIST_IGNORE || result === false) continue;
      }

      const uid = makeUid();
      const uploadFile: UploadFile = {
        uid,
        name: file.name,
        status: 'uploading',
        originFileObj: file,
      };

      onChange?.({ file: uploadFile, fileList: [uploadFile] });

      if (customRequest) {
        customRequest({
          file,
          onProgress: () => {},
          onSuccess: response => {
            onChange?.({
              file: { ...uploadFile, status: 'done', response },
              fileList: [{ ...uploadFile, status: 'done', response }],
            });
          },
          onError: error => {
            onChange?.({
              file: { ...uploadFile, status: 'error', error },
              fileList: [{ ...uploadFile, status: 'error', error }],
            });
          },
        });
      }
    }
  };

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target;
    if (files?.length) void processFiles(files);
    event.target.value = '';
  };

  return (
    <div className={className} style={style}>
      <input
        ref={inputRef}
        type="file"
        className="ydl-upload-dragger__input"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={onInputChange}
      />
      <div
        onClick={() => {
          if (!disabled) inputRef.current?.click();
        }}
      >
        {children}
      </div>
    </div>
  );
};

export interface UploadDraggerProps extends UploadProps {}

const UploadDragger = ({
  accept,
  multiple,
  disabled,
  beforeUpload,
  customRequest,
  onChange,
  className,
  style,
  children,
}: UploadDraggerProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const processFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    for (const file of list) {
      if (beforeUpload) {
        const result = await beforeUpload(file);
        if (result === LIST_IGNORE || result === false) continue;
      }

      const uid = makeUid();
      const uploadFile: UploadFile = {
        uid,
        name: file.name,
        status: 'uploading',
        originFileObj: file,
      };

      onChange?.({ file: uploadFile, fileList: [uploadFile] });

      if (customRequest) {
        customRequest({
          file,
          onProgress: () => {},
          onSuccess: response => {
            onChange?.({
              file: { ...uploadFile, status: 'done', response },
              fileList: [{ ...uploadFile, status: 'done', response }],
            });
          },
          onError: error => {
            onChange?.({
              file: { ...uploadFile, status: 'error', error },
              fileList: [{ ...uploadFile, status: 'error', error }],
            });
          },
        });
      }
    }
  };

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target;
    if (files?.length) void processFiles(files);
    event.target.value = '';
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    if (disabled) return;
    const { files } = event.dataTransfer;
    if (files?.length) void processFiles(files);
  };

  return (
    <div className={className} style={style}>
      <input
        ref={inputRef}
        type="file"
        className="ydl-upload-dragger__input"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={onInputChange}
      />
      <div
        className="ydl-upload-dragger"
        data-disabled={disabled || undefined}
        data-dragover={dragOver || undefined}
        onClick={() => {
          if (!disabled) inputRef.current?.click();
        }}
        onDragOver={event => {
          event.preventDefault();
          if (!disabled) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {children}
      </div>
    </div>
  );
};

export const Upload = Object.assign(UploadBase, {
  Dragger: UploadDragger,
  LIST_IGNORE,
});

export { LIST_IGNORE };
