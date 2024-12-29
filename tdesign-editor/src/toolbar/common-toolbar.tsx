import React, { useRef } from 'react';
import { Alignment, Navbar, Button, NavbarDivider } from '@blueprintjs/core';
import { getName } from '../utils/l10n';
import MdAddCircleOutline from '@meronex/icons/ios/MdAddCircleOutline';
import { getType, dataURLtoBlob } from '../utils';
import { selectImage } from '../side-panel/select-image';
import { localFileToURL } from '../utils/file';

export const AddText = () => {
  return (
    <Button
      icon={<MdAddCircleOutline className="bp5-icon" style={{ fontSize: 20 }} />}
      text={getName('toolbar.addText')}
      minimal={true}
      rightIcon="caret-down"
    ></Button>
  );
};

const getImageFilePreview = (file) => {
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const url = e.target.result;
      // now we need to render that image into smaller canvas and get data url
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 200;
        canvas.height = (200 * img.height) / img.width;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL());
      };
      img.src = url as string;
    };
    reader.readAsDataURL(file);
  });
};

const uploadFunc = async (e) => localFileToURL(e);

export const AddImg = ({ store }) => {
  const inputFileRef = useRef<HTMLInputElement>(null);

  const handleFileInput = async (e) => {
    const { target } = e;
    for (const file of target.files) {
      const previewDataURL = await uploadFunc(file);
      // const type = getType(file);
      // let previewDataURL = await getImageFilePreview(file);
      // console.log('previewDataURL', previewDataURL);
      // const preview = dataURLtoBlob(previewDataURL);
      // console.log(preview);
      selectImage({ src: previewDataURL as string, store: store });
    }

    target.value = null;
  };

  return (
    <label htmlFor="input-file">
      <Button
        icon={<MdAddCircleOutline className="bp5-icon" style={{ fontSize: 20 }} />}
        text={getName('toolbar.addImg')}
        minimal={true}
        onClick={() => {
          inputFileRef.current.click();
        }}
      ></Button>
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

export const CommonToolbar = ({ store }) => {
  return (
    <>
      <Navbar.Group align={Alignment.LEFT} style={{ paddingRight: '10px', marginLeft: -10 }}>
        <AddImg store={store}></AddImg>
        <AddText></AddText>
      </Navbar.Group>
    </>
  );
};
