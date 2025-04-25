/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useRef, useState } from 'react';
import { Popover, Button, Position, Menu, MenuItem, MenuDivider, Dialog, Classes } from '@blueprintjs/core';
import { StoreType } from 'tdesign-editor/lib/model/store';
import { FolderOpen, Plus, FloppyDisk, InfoSign } from '@blueprintjs/icons';
import { downloadFile } from 'tdesign-editor/lib/utils/download';

interface FileMenuProps {
  store: StoreType;
  project?: any;
}
export const FileMenu: React.FC<FileMenuProps> = ({ store, project }) => {
  const inputRefPsd = useRef<HTMLInputElement>();
  const inputRefJson = useRef<HTMLInputElement>();

  const [faqOpened, toggleFaq] = useState(false);
  return (
    <>
      <Popover
        position={Position.BOTTOM_RIGHT}
        content={
          <Menu>
            <MenuItem
              icon={<Plus />}
              text="创建新设计"
              onClick={() => {
                project.createNewDesign();
              }}
            />
            <MenuDivider />
            <MenuItem
              icon={<FolderOpen />}
              text="打开JSON"
              onClick={() => {
                const file = inputRefJson.current;
                if (file) {
                  file.click();
                }
              }}
            />
            <MenuItem
              icon={<FolderOpen />}
              text="打开PSD"
              onClick={() => {
                const file = inputRefPsd.current;
                if (file) {
                  file.click();
                }
              }}
            />
            <MenuItem
              icon={<FloppyDisk />}
              text="保存JSON"
              onClick={() => {
                const json = store.toJSON();

                const url = 'data:text/json;base64,' + window.btoa(unescape(encodeURIComponent(JSON.stringify(json))));

                downloadFile(url, 'polotno.json');
              }}
            />
            <MenuDivider />
            <MenuItem text="语言" icon="translate">
              <MenuItem text="English" onClick={() => {}} />
            </MenuItem>
            <MenuItem
              text="关于我们"
              icon={<InfoSign />}
              onClick={() => {
                toggleFaq(true);
              }}
            />
          </Menu>
        }
      >
        <Button minimal text="文件" />
      </Popover>
      {/* psd */}
      <input
        type="file"
        accept=".psd"
        ref={inputRefPsd as any}
        style={{ width: '180px', display: 'none' }}
        // onChange={(e) => {
        //   // const input = e.target;
        //   // if (!input.files?.length) {
        //   //   return;
        //   // }
        //   // const file = input.files[0];
        //   // const reader = new FileReader();
        //   // reader.onloadend = async function () {
        //   //   // 删除这个API，不在前端解析psd类
        //   //   store.insertPSD(file);
        //   // };
        //   // reader.onerror = function () {
        //   //   alert('Can not load the project.');
        //   // };
        //   // reader.readAsText(file, 'UTF-8');
        // }}
      />
      {/* json */}
      <input
        type="file"
        accept=".json"
        ref={inputRefJson as any}
        style={{ width: '180px', display: 'none' }}
        onChange={(e) => {
          const input = e.target;

          if (!input.files?.length) {
            return;
          }

          const reader = new FileReader();
          reader.onloadend = async function () {
            const text = reader.result;
            let json;
            try {
              json = JSON.parse(text as string);
            } catch (e) {
              alert('Can not load the project.');
            }

            console.log(json);
            // const errors = store.validate(json);
            // if (errors.length > 0) {
            //   alert('Can not load the project. See console for details.');
            //   console.error(errors);
            //   return;
            // }

            if (json) {
              //   await project.createNewDesign();
              store.loadJSON(json);
              //   project.save();
              input.value = '';
            }
          };
          reader.onerror = function () {
            alert('Can not load the project.');
          };
          reader.readAsText(input.files[0]);
        }}
      ></input>
      <Dialog
        icon="info-sign"
        onClose={() => toggleFaq(false)}
        title="关于我们"
        isOpen={faqOpened}
        style={{
          width: '80%',
          maxWidth: '700px',
        }}
      >
        <div className={Classes.DIALOG_BODY}>
          <h2>这是什么的？</h2>
          <p>
            <strong>易图设计工具</strong> 是一款用于创建图形设计的 Web 应用程序。您可以混合使用图像、文本
            和插图来制作社交媒体帖子、YouTube 预览、播客封面、名片和演示文稿。
          </p>
          <h2>它是开源的嘛?</h2>
          <p>部分源代码开源</p>
        </div>
      </Dialog>
    </>
  );
};
