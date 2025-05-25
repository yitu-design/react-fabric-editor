import React, { useRef } from 'react';
import { Popover, Position, Menu, MenuItem, MenuDivider } from '@blueprintjs/core';
import { Button } from 'antd';
import { getName } from '../utils/l10n';
import { AddOne, DownOne } from '@icon-park/react';
import { selectImage } from '../side-panel/select-image';
import { localFileToURL } from '../utils/file';
import { extendToolbar, ElementContainer } from './element-container';
const uploadFunc = async (e) => localFileToURL(e);

export const AddText = ({ store }) => {
  return (
    <Popover
      position={Position.BOTTOM_LEFT}
      content={
        <Menu>
          <MenuItem
            icon="new-text-box"
            text={getName('sidePanel.createHeader')}
            onClick={() => {
              const textData = {
                type: 'textbox',
                fontSize: 76,
                text: getName('sidePanel.headerText'),
                fontFamily: 'Roboto',
              };
              store.addElement(textData, { skipSelect: false, centered: true });
            }}
          />
          <MenuItem
            icon="new-text-box"
            text={getName('sidePanel.createSubHeader')}
            onClick={() => {
              const textData = {
                type: 'textbox',
                fontSize: 44,
                text: getName('sidePanel.subHeaderText'),
                fontFamily: 'Roboto',
              };
              store.addElement(textData, { skipSelect: false, centered: true });
            }}
          />
          <MenuItem
            icon="new-text-box"
            text={getName('sidePanel.createBody')}
            onClick={() => {
              const textData = {
                type: 'textbox',
                fontSize: 30,
                text: getName('sidePanel.bodyText'),
                fontFamily: 'Roboto',
              };
              store.addElement(textData, { skipSelect: false, centered: true });
            }}
          />
          <MenuDivider />
          <MenuItem
            icon="new-text-box"
            text="文本框"
            onClick={() => {
              const textData = {
                type: 'textbox',
                fontSize: 30,
                text: getName('sidePanel.bodyText'),
                fontFamily: 'Roboto',
                width: 255,
                splitByGrapheme: true,
              };
              store.addElement(textData, { skipSelect: false, centered: true });
            }}
          />
        </Menu>
      }
    >
      <Button
        icon={<AddOne theme="outline" size="20" style={{ display: 'flex' }} />}
        type="text"
        style={{ padding: '0 10px' }}
      >
        {getName('toolbar.addText')}
        <DownOne theme="filled" size="20" className="bp5-icon" />
      </Button>
    </Popover>
  );
};

export const AddImg = ({ store }) => {
  const inputFileRef = useRef<HTMLInputElement>(null);

  const handleFileInput = async (e) => {
    const { target } = e;
    for (const file of target.files) {
      // 有token的话上传图片到cos
      const previewDataURL = await uploadFunc(file);
      selectImage({ src: previewDataURL as string, store: store });
    }

    target.value = null;
  };

  return (
    <label htmlFor="input-file">
      <Button
        icon={<AddOne theme="outline" size="20" style={{ display: 'flex' }} />}
        type="text"
        onClick={() => {
          inputFileRef.current.click();
        }}
        style={{ padding: '0 10px' }}
      >
        {getName('toolbar.addImg')}
      </Button>
      <input
        type="file"
        id="input-file"
        style={{ display: 'none' }}
        onChange={handleFileInput}
        ref={inputFileRef}
        accept="image/png, image/jpeg"
      />
    </label>
  );
};

const PROPS_MAP = {
  CommonAddText: AddText,
  CommonAddImg: AddImg,
};

export const CommonToolbar = ({ store, components }) => {
  const keys = ['CommonAddText', 'CommonAddImg'];
  const r = extendToolbar({ type: 'common', usedItems: keys, components: components });

  return (
    <ElementContainer
      items={r}
      itemRender={(a) => {
        const RenderComponent = components[a] || PROPS_MAP[a];
        return RenderComponent && <RenderComponent store={store} key={a}></RenderComponent>;
      }}
    ></ElementContainer>
  );
};
