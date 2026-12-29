import styled from 'styled-components';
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

  &:hover {
    background-color: var(--sidebar-accent);
    color: var(--sidebar-accent-foreground);
  }

  &.active {
    background-color: color-mix(in srgb, var(--sidebar-primary) 12%, var(--sidebar));
    color: var(--sidebar-primary);
  }
  ${mobileStyle('\n    height: 54px;\n    padding-top: 9px;\n    min-width: 72px;\n    width: min-content;\n  ')}
`;

interface SectionTabProps {
  children: any;
  name: string;
  onClick: any;
  active: boolean;
  iconSize?: number;
}
export const SectionTab = ({ children, name, iconSize, onClick, active }: SectionTabProps) => {
  return (
    <SidePanelTab className={`design-side-panel-tab ${active ? 'active' : ''}`} onClick={onClick}>
      <div style={{ fontSize: iconSize || 14 }}>{children}</div>
      <div style={{ paddingTop: 3, userSelect: 'none' }}>{name}</div>
    </SidePanelTab>
  );
};
