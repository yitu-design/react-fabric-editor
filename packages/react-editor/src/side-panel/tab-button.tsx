import styled from 'styled-components';
import { theme } from 'antd';
import { mobileStyle } from '@/utils/screen';

const SidePanelTab = styled.div`
  width: 100%;
  min-width: 78px;
  height: 72px;
  padding-top: 15px;
  padding-left: 5px;
  padding-right: 5px;
  text-align: center;
  font-size: 12px;
  cursor: pointer;
  white-space: pre;

  &:hover,
  &.active {
    background-color: var(--side-panel-tab-active-bg);
  }
  ${mobileStyle('\n    height: 62px;\n    padding-top: 9px;\n    min-width: 78px;\n    width: min-content;\n  ')}
`;

interface SectionTabProps {
  children: any;
  name: string;
  onClick: any;
  active: boolean;
  iconSize?: number;
}
export const SectionTab = ({ children, name, iconSize, onClick, active }: SectionTabProps) => {
  const { token } = theme.useToken();

  return (
    <SidePanelTab
      className={`design-side-panel-tab ${active ? 'active' : ''}`}
      onClick={onClick}
      style={{ '--side-panel-tab-active-bg': token.colorPrimaryBg } as React.CSSProperties}
    >
      <div style={{ fontSize: iconSize || 14 }}>{children}</div>
      <div style={{ paddingTop: 3, userSelect: 'none' }}>{name}</div>
    </SidePanelTab>
  );
};
