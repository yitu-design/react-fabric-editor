import type { FabricObject } from '@ydesign/core/legacy';
import styled from 'styled-components';
import { useRef, useEffect } from 'react';
import { Spinner } from '@/components/ui/spinner';
import { observer } from 'mobx-react-lite';

import { mobileStyle } from '../utils/screen';
import { translate } from '@/utils/l10n';

const ImagesListContainer = styled.div`
  height: 100%;
  overflow: auto;
`;

const ImagesRow = styled.div`
  width: 33%;
  float: left;
`;

const ImgWrapDiv = styled.div`
  padding: 4px;
  width: 100%;
  &:hover .credit {
    opacity: 1;
  }
  ${mobileStyle(`.credit {opacity: 1;}`)}
`;

const ImgContainerDiv = styled.div<{ $dataShadowenabled?: boolean; $spacing?: string }>`
  border-radius: 5px;
  position: relative;
  overflow: hidden;
  box-shadow: ${props => (props.$dataShadowenabled ? '0 0 5px rgba(16, 22, 26, 0.3)' : '')};
  padding: ${props => (props.$spacing ? props.$spacing + 'px' : '0px')};
`;

const Img = styled.img`
  width: 100%;
  cursor: pointer;
  display: block;
  max-height: 300px;
  min-height: 50px;
  object-fit: cover;
`;

const ExtraWrap = styled.div`
  position: absolute;
  bottom: 0px;
  left: 0px;
  font-size: 10px;
  padding: 3px;
  padding-top: 10px;
  text-align: center;
  background: linear-gradient(to bottom, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.6));
  width: 100%;
  opacity: 0;
  color: white;
`;

const NoResults = styled.p`
  text-align: center;
  padding: 30px;
`;

const ImageCol = ({ url, onSelect, shadowEnabled, className, itemHeight, crossOrigin, onLoad, credit, spacing }: any) => {
  return (
    <ImgWrapDiv className="ydesign-close-panel" onClick={onSelect}>
      <ImgContainerDiv $spacing={spacing} $dataShadowenabled={shadowEnabled} className="border-1 border-gray-200">
        <Img
          className={className}
          style={{
            height: null != itemHeight ? itemHeight : 'auto ',
          }}
          src={url}
          draggable={true}
          loading="lazy"
          crossOrigin={crossOrigin}
          onLoad={onLoad}
        />
        {credit && <ExtraWrap className="credit">{credit}</ExtraWrap>}
      </ImgContainerDiv>
    </ImgWrapDiv>
  );
};

type Props<ImageType> = {
  images: ImageType[] | undefined;
  onSelect: (
    image: ImageType,
    pos?: {
      x: number;
      y: number;
    },
    element?: FabricObject | undefined,
    event?: any
  ) => void;
  isLoading: boolean;
  getPreview: (image: ImageType) => string;
  loadMore?: false | undefined | null | (() => void);
  getCredit?: (image: ImageType) => any;
  getImageClassName?: (image: ImageType) => string;
  rowsNumber?: number;
  crossOrigin?: string;
  shadowEnabled?: boolean;
  itemHeight?: number;
  spacing?: number;
  error?: any;
  hideNoResults?: boolean;
};
export const ImagesGrid = observer(
  <ImageType,>({
    images,
    rowsNumber,
    isLoading,
    getPreview,
    getCredit,
    getImageClassName,
    onSelect,
    crossOrigin = 'anonymous',
    shadowEnabled,
    itemHeight,
    error,
    hideNoResults = false,
    spacing,
  }: Props<ImageType>) => {
    const rows = rowsNumber || 2;
    const imgListContainerRef = useRef(null);
    const renderList = [];
    for (let f = 0; f < rows; f++) {
      //@ts-ignore
      renderList.push((images || []).filter((e, t) => t % rows === f)); // 注意 image || [] 表达式 从右往左边执行
    }

    const H = useRef(null);
    const j = () => {};
    const S = () => {
      j();
    };

    useEffect(() => {
      j();
      return () => {
        if (H.current) {
          window.clearTimeout(H.current);
          H.current = null;
        }
      };
    }, [images?.length, isLoading]);

    return (
      <ImagesListContainer className="no-scrollbar" ref={imgListContainerRef} onScroll={() => {}}>
        <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
        {renderList.map((item, i) => {
          return (
            <ImagesRow key={i} style={{ width: 100 / rows + '%' }}>
              {item.map((child, j) => {
                return (
                  <ImageCol
                    key={j}
                    image={child}
                    url={getPreview(child)}
                    onSelect={(e?: any, r?: any, o?: any) => {
                      onSelect(child, e, r, o);
                    }}
                    credit={getCredit && getCredit(child)}
                    crossOrigin={crossOrigin}
                    shadowEnabled={shadowEnabled}
                    itemHeight={itemHeight}
                    className={getImageClassName && getImageClassName(child)}
                    onLoad={S}
                    spacing={spacing}
                  />
                );
              })}
              {isLoading && (
                <div className="flex justify-center p-8">
                  <Spinner className="size-5 text-muted-foreground" />
                </div>
              )}
            </ImagesRow>
          );
        })}
        {!isLoading && (!images || !images.length) && !error && !hideNoResults && <NoResults>{translate('sidePanel.noResults')}</NoResults>}
        {error && <NoResults>{translate('sidePanel.error')}</NoResults>}
      </ImagesListContainer>
    );
  }
);
