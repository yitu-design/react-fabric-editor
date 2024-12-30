import React from 'react';
import { getName } from '../utils/l10n';
import styled from 'styled-components';
import { TYPES, figureToSvg } from '../utils/figure-to-svg';
import { svgToURL } from '../utils/svg';
import { ImagesGrid } from './images-grid';
import { StoreType } from '../model/store';

let defaultColor = 'rgba(191, 191, 191, 100)';
export const setDefaultColor = (e) => {
  defaultColor = e;
};

const FIGURE_DEFAULTS = {
  width: 300,
  height: 300,
  fill: 'rgba(191, 191, 191, 100)',
  stroke: '#0c0c0c',
  strokeWidth: 0,
  url: '',
};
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
const LinesContainer = styled.div`
  height: 220px;
`;

const BasicShapesContainer = styled.div`
  height: 220px;
`;

const BasicShapes = ({ store }: { store: StoreType }) => {
  const t = Math.ceil(FIGURES.length / 4) || 1;
  return (
    <BasicShapesContainer style={{ height: 110 * t + 'px' }}>
      <ImagesGrid
        shadowEnabled={false}
        rowsNumber={4}
        images={FIGURES}
        getPreview={(e) => e.url}
        isLoading={false}
        itemHeight={100}
        onSelect={async (t: any, r, a) => {
          console.log(t, r, a);
          const scale = (store.width + store.height) / 2160;
          const o = t.width * scale;
          const n = t.height * scale;
          const l = ((null == r ? void 0 : r.x) || store.width / 2) - o / 2;
          const d = ((null == r ? void 0 : r.y) || store.height / 2) - n / 2;
          const addData = Object.assign(Object.assign({ type: 'figure' }, t), {
            // left: l,
            // top: d,
            // width: o,
            // height: n,
            fill: defaultColor,
          });
          console.log('addData', addData);
          store.addElement(addData, { skipSelect: false, centered: false });
        }}
      ></ImagesGrid>
    </BasicShapesContainer>
  );
};

export const Shapes = ({ store }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'auto' }}>
      {/* <p>{getName('sidePanel.lines')}</p>
      <LinesContainer></LinesContainer> */}
      <p>{getName('sidePanel.shapes')}</p>
      <BasicShapes store={store}></BasicShapes>
    </div>
  );
};

export const ElementsPanel = () => {
  return <div>元素</div>;
};
