import { StoreType } from '../model/store';
import React from 'react';
import { PopoverPosition, Popover } from '@blueprintjs/core';
import styled from 'styled-components';
import { useState, useEffect, useRef, useMemo } from 'react';
import { ColorPicker, ConfigProvider } from 'antd';
import type { ColorPickerProps, GetProp } from 'antd';
type Color = Extract<GetProp<ColorPickerProps, 'value'>, string | { cleared: any }>;

export const DEFAULT_COLORS = [
  '#D0021B',
  '#F5A623',
  '#F8E71C',
  '#8B572A',
  '#7ED321',
  '#417505',
  '#BD10E0',
  '#9013FE',
  '#4A90E2',
  '#50E3C2',
  '#B8E986',
  '#000000',
  '#4A4A4A',
  '#9B9B9B',
  '#FFFFFF',
].reverse();

// const SolidContainer = styled.div`
//   & .sketch-picker {
//     padding: 0px !important;
//     box-shadow: none !important;
//     background: none !important;
//   }

//   & .flexbox-fix {
//     border-top: none !important;
//   }

//   .bp5-dark & .sketch-picker {
//     background-color: #394b59;
//   }

//   .bp5-dark & .sketch-picker label {
//     color: #f5f8fa !important;
//   }
// `;

// const SolidInput = () => {
//   // const [currentColor, setCurrentColor] = useState(color);
//   const s = useRef<undefined | number>();
//   const i = useRef<undefined | string>();
//   // useEffect(() => {
//   //   setCurrentColor(color);
//   // }, [color]);
//   return (
//     <SolidContainer
//       // style={style}
//       onMouseDown={(e) => {
//         //@ts-ignore
//         'INPUT' !== e.target.tagName && e.preventDefault();
//       }}
//     >
//       {/* <SketchPicker
//         color={n}
//         onChange={(e) => {
//           const { r: t, g: r, b: a, a: n } = e.rgb,
//             c = `rgba(${t},${r},${a},${n})`;
//           l(c),
//             (i.current = c),
//             s.current ||
//               (s.current = window.setTimeout(() => {
//                 (s.current = 0), onChange(c);
//               }, 50));
//         }}
//       /> */}
//     </SolidContainer>
//   );
// };

// const ColoredBox = (e) => {
//   // let { size = 30, background, style = {}, children = null, ...restProps } = e;
//   // console.log('restProps', restProps);
//   return (
//     <Button
//     // onMouseDown={(e) => {
//     //   e.preventDefault();
//     // }}
//     // style={{
//     //   ...{
//     //     width: size + 'px',
//     //     height: size + 'px',
//     //     background:
//     //       "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='15' height='15' viewBox='0 0 8 8'%3E%3Cg fill='rgba(112, 112, 116, 1)' fill-opacity='1'%3E%3Cpath fill-rule='evenodd' d='M0 0h4v4H0V0zm4 4h4v4H4V4z'/%3E%3C/g%3E%3C/svg%3E\")",
//     //     borderRadius: '2px',
//     //     boxShadow: '0 0 2px grey',
//     //     marginBottom: '-4px',
//     //   },
//     //   ...style,
//     // }}
//     >
//       123
//       {/* <div style={{ width: size + 'px', height: size + 'px', background: background }}></div> */}
//     </Button>
//   );
// };

type Props = {
  size?: number;
  onChange: (color: string) => void;
  value: string;
  store: StoreType;
  gradientEnabled?: boolean;
  style?: any;
  children?: any;
  position?: PopoverPosition;
};
export const ColorPickerCustom: React.FC<Props> = ({
  value,
  onChange,
  size,
  store,
  gradientEnabled,
  children,
  style,
  position = 'auto',
}) => {
  const [color, setColor] = useState<Color>(value);

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#2d72d2',
        },
      }}
    >
      <ColorPicker
        value={value}
        onChange={(val) => {
          setColor(val);
          if (typeof val === 'string') {
            onChange(val);
          } else {
            onChange(val!.toHexString());
          }
        }}
        placement="bottom"
      ></ColorPicker>
    </ConfigProvider>
    // <Popover
    //   autoFocus={false}
    //   enforceFocus={true}
    //   interactionKind="click"
    //   hasBackdrop={true}
    //   position={position}
    //   content={
    //     <div style={{ padding: 5 }}>
    //       <SolidInput />
    //     </div>
    //   }
    // >
    //   <ColoredBox size={size} background={value} style={style}>
    //     {children}
    //   </ColoredBox>
    // </Popover>
  );
};

export default ColorPickerCustom;
