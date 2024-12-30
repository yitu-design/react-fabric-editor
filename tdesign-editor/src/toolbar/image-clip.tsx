import { Button, Popover, Position } from '@blueprintjs/core';
import { getName } from '../utils/l10n';
import React from 'react';
import { TYPES, figureToSvg } from '../utils/figure-to-svg';
import { svgToURL } from '../utils/svg';
import styled from 'styled-components';
import { StoreType } from '../model/store';

const FIGURE_DEFAULTS = { width: 300, height: 300, fill: 'lightgray', stroke: '#0c0c0c', strokeWidth: 0, url: '' };

const subTypes = Object.keys(TYPES);

const DEFAULTS = [FIGURE_DEFAULTS];

const FIGURES = [];

subTypes.forEach((e) => {
  DEFAULTS.forEach((t) => {
    FIGURES.push(Object.assign({ subType: e }, t));
  });
});

FIGURES.forEach((e) => {
  e.url = svgToURL(figureToSvg(e));
});

const BasicShapesContainer = styled.div`
  width: 253px;
  // height: 335px;
  max-height: 250px;
  padding: 18px 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  overflow-y: scroll;
`;

const Img = styled.img`
  width: 100%;
  cursor: pointer;
  display: block;
  max-height: 300px;
  min-height: 50px;
  object-fit: contain;
`;

export const ImageClip = ({ element, store }: { element: fabric.Image; store: StoreType }) => {
  return (
    <>
      {element.clipSrc ? (
        <Button
          minimal={true}
          text={getName('toolbar.removeClip')}
          onClickCapture={() => {
            store.setElement(element, { clipSrc: '' });
          }}
        ></Button>
      ) : (
        <Popover
          position={Position.BOTTOM}
          content={
            <BasicShapesContainer>
              {FIGURES.map((item, index) => {
                return (
                  <div
                    key={index}
                    style={{ width: 71 }}
                    onClick={() => {
                      store.setElement(element, { clipSrc: item.url });
                    }}
                  >
                    <Img src={item.url} />
                  </div>
                );
              })}
            </BasicShapesContainer>
          }
        >
          <Button minimal={true} text={getName('toolbar.clip')}></Button>
        </Popover>
      )}
    </>
  );
};
