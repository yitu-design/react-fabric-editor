import { useState, useEffect, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { Button, Switch, Tooltip, InputNumber, Select } from 'antd';
import { Info, Instagram, Linkedin, Twitter, Video, Printer } from 'lucide-react';

import type { StoreType } from '../model/store';
import { pxToUnit, pxToUnitRounded, unitToPx } from '@/utils/unit';
import { translate } from '@/utils/l10n';

const SIZE_CATEGORIES = [
  {
    name: 'Instagram',
    icon: <Instagram size={16} />,
    sizes: [
      ['Post', 1080, 1080, 'px', <Instagram />],
      ['Story', 1080, 1920, 'px', <Instagram />],
      ['Ad', 1080, 1080, 'px', <Instagram />],
    ],
  },
  {
    name: 'LinkedIn',
    icon: <Linkedin size={16} />,
    sizes: [
      ['Post', 1200, 627, 'px', <Linkedin />],
      ['Banner', 1584, 396, 'px', <Linkedin />],
      ['Square', 1080, 1080, 'px', <Linkedin />],
    ],
  },
  {
    name: 'Twitter',
    icon: <Twitter size={16} />,
    sizes: [
      ['Post', 1600, 900, 'px', <Twitter />],
      ['Header', 1500, 500, 'px', <Twitter />],
      ['Square', 1080, 1080, 'px', <Twitter />],
    ],
  },
  {
    name: 'Video',
    icon: <Video size={16} />,
    sizes: [
      ['Full HD', 1920, 1080, 'px', <Video />],
      ['4K UHD', 3840, 2160, 'px', <Video />],
      ['Vertical HD', 1080, 1920, 'px', <Video />],
      ['Square HD', 1080, 1080, 'px', <Video />],
    ],
  },
  {
    name: 'Print',
    icon: <Printer size={16} />,
    sizes: [
      ['Invitation', 14, 14, 'cm', <Printer />],
      ['A4 Portrait', 21, 29.7, 'cm', <Printer />],
      ['A4 Landscape', 29.7, 21, 'cm', <Printer />],
      ['A3', 29.7, 42, 'cm', <Printer />],
      ['Letter Portrait', 8.5, 11, 'in', <Printer />],
      ['Letter Landscape', 11, 8.5, 'in', <Printer />],
      ['Business card', 3.5, 2, 'in', <Printer />],
      ['Poster', 18, 24, 'in', <Printer />],
    ],
  },
];

const NumericInputDelayed = (props: any) => {
  const { value, onChange } = props;
  const [val, setVal] = useState(value);
  const valRef = useRef(value);
  valRef.current = val;
  const setNum = () => {
    onChange(Math.max(props.min || 0, parseFloat(valRef.current)));
  };

  useEffect(() => {
    setVal(value);
  }, [value]);

  return (
    <InputNumber
      {...props}
      value={val}
      onChange={n => {
        if (!Number.isNaN(n)) {
          setVal(n as number);
        }
      }}
      onBlur={setNum}
      onKeyDown={e => {
        if (e.key === 'Enter') {
          setNum();
        }
      }}
    />
  );
};

export const SizePanel = observer(({ store }: { store: StoreType }) => {
  const [isMagic, setIsMagic] = useState(true);
  const [computedWidth, setComputedWidth] = useState(store.width);
  const [computedHeight, setComputedHeight] = useState(store.height);
  const unit = pxToUnit({ px: 10, unit: store.unit as any, dpi: store.dpi });

  const W = store.width;
  const H = store.height;

  useEffect(() => {
    setComputedWidth(pxToUnitRounded({ px: W, unit: store.unit as any, dpi: store.dpi, precious: 0 }));
  }, [W, store.unit, store.dpi]);
  useEffect(() => {
    setComputedHeight(pxToUnitRounded({ px: H, unit: store.unit as any, dpi: store.dpi, precious: 0 }));
  }, [H, store.unit, store.dpi]);

  return (
    <div
      className="no-scrollbar"
      style={{
        height: '100%',
        overflow: 'auto',
        paddingRight: '3px',
      }}
    >
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      <div style={{ paddingBottom: '15px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            marginTop: 8,
            marginBottom: 25,
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span>{translate('sidePanel.useMagicResize')}</span>
            <Tooltip title={translate('sidePanel.magicResizeDescription')} placement="bottom">
              <Button
                type="text"
                styles={{
                  root: {
                    padding: '0 7px',
                  },
                }}
              >
                <Info size={16} />
              </Button>
            </Tooltip>
          </div>
          <Switch checked={isMagic} onChange={setIsMagic} />
        </div>
        <div style={{ width: '50%', display: 'inline-block' }}>{`${translate('sidePanel.width')} (${store.unit})`}</div>
        <div style={{ width: '50%', display: 'inline-block' }}>
          <NumericInputDelayed
            min={unit}
            max={1e4}
            value={computedWidth}
            style={{ width: '100%' }}
            styles={{
              actions: { opacity: 1, width: 24 },
            }}
            onChange={(e: number) => {
              e || (e = computedWidth);
              setComputedWidth(e);
            }}
          />
        </div>
      </div>
      <div style={{ paddingBottom: '15px' }}>
        <div style={{ width: '50%', display: 'inline-block' }}>{`${translate('sidePanel.height')} (${store.unit})`}</div>
        <div style={{ width: '50%', display: 'inline-block' }}>
          <NumericInputDelayed
            min={unit}
            max={1e4}
            value={computedHeight}
            style={{ width: '100%' }}
            styles={{
              actions: { opacity: 1, width: 24 },
            }}
            onChange={(e: number) => {
              e || (e = computedHeight);
              setComputedHeight(e);
            }}
          />
        </div>
      </div>
      <div style={{ paddingBottom: '15px' }}>
        <div style={{ width: '50%', display: 'inline-block' }}>{translate('sidePanel.units')}</div>
        <div style={{ width: '50%', display: 'inline-block' }}>
          <Select
            value={store.unit}
            style={{ width: '100%' }}
            onChange={value => {
              store.setUnit({
                unit: value,
                dpi: store.dpi,
              });
            }}
            options={[
              { label: 'px', value: 'px' },
              { label: 'cm', value: 'cm' },
              { label: 'mm', value: 'mm' },
            ]}
          />
        </div>
      </div>
      <div style={{ paddingBottom: '15px' }}>
        <div style={{ width: '50%', display: 'inline-block' }}>{translate('sidePanel.dpi')}</div>
        <div style={{ width: '50%', display: 'inline-block' }}>
          <NumericInputDelayed
            min={1}
            max={1200}
            value={store.dpi}
            style={{ width: '100%' }}
            onChange={(value: number) => {
              if (value) {
                store.setUnit({ unit: store.unit, dpi: value });
              }
            }}
          />
        </div>
      </div>
      <div style={{ paddingBottom: '15px' }}>
        <Button
          type="primary"
          onClick={() => {
            const newWidth = unitToPx({ unitVal: computedWidth, dpi: store.dpi, unit: store.unit });
            const newHeight = unitToPx({ unitVal: computedHeight, dpi: store.dpi, unit: store.unit });
            if (newWidth === store.width && newHeight === store.height) return;
            store.setSize({ width: newWidth, height: newHeight, useMagic: isMagic });
            store.editor?.historyHandler.save('update');
          }}
          block
        >
          {translate('sidePanel.resize')}
        </Button>
      </div>
      {SIZE_CATEGORIES.map(item => {
        return (
          <div key={item.name}>
            <div
              style={{
                paddingBottom: '15px',
                paddingTop: '15px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {item.icon}
              {item.name}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '10px' }}>
              {item.sizes.map(size => {
                const [name, width, height, unit, icon] = size;
                return (
                  <Button
                    type="text"
                    key={name as string}
                    style={{
                      height: '80px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      fontSize: '13px',
                      maxWidth: 103,
                    }}
                    styles={{
                      root: {
                        padding: '0 10px',
                        gap: 0,
                      },
                    }}
                    onClick={() => {
                      const newWidth = unitToPx({ unitVal: width, dpi: store.dpi, unit: unit });
                      const newHeight = unitToPx({ unitVal: height, dpi: store.dpi, unit: unit });
                      if (newHeight === store.height && newWidth === store.width) return;
                      store.setUnit({ unit: unit, dpi: store.dpi });
                      store.setSize({ width: newWidth, height: newHeight, useMagic: isMagic });
                      store.editor?.historyHandler.save('update');
                    }}
                  >
                    <div style={{ fontSize: '22px', marginBottom: '4px' }}>{icon}</div>
                    <div style={{ fontSize: '12px' }}>{name}</div>
                    <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>
                      {width}x{height} {unit}
                    </div>
                  </Button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
});
