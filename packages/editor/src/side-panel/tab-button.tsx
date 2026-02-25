import styled from 'styled-components';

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

  .bp5-dark &:hover,
  .bp5-dark &.active {
    color: #48aff0 !important;
  }

  // 这个看到时候可不可以用 变量来实现，需要让用户能配置
  &:hover,
  &.active {
    background-color: rgba(22, 119, 255, 0.3);
  }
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
