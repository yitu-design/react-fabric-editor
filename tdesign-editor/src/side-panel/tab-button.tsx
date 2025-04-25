import { mobileStyle } from '../utils/screen';
import React from 'react';
import styled from 'styled-components';
import { theme } from 'antd';
const { useToken } = theme;

// 将十六进制颜色转换为带透明度的 rgba
const hexToRgba = (hex: string, opacity: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

const TabContainer = styled.div<{ $primaryColor: string }>`
  width: 100%;
  height: 72px;
  padding-left: 5px;
  padding-right: 5px;
  text-align: center;
  font-size: 12px;
  font-family: ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol,
    Noto Color Emoji;
  font-weight: 600;
  cursor: pointer;
  white-space: pre;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #374151;

  &:hover,
  &.active {
    background-color: ${(props) => hexToRgba(props.$primaryColor, 0.2)};
    color: ${(props) => props.$primaryColor} !important;
  }

  ${mobileStyle(`
    height: 72px;
    min-width: 72px;
    width: min-content;
  `)}
`;
interface SectionTabProps {
  children: any;
  name: string;
  onClick: any;
  active: boolean;
  iconSize?: number;
}
export const SectionTab = ({ children, name, iconSize, onClick, active }: SectionTabProps) => {
  const { token } = useToken();

  return (
    <TabContainer
      $primaryColor={token.colorPrimary}
      className={`tdesign-side-panel-tab ${active ? 'active' : ''}`}
      onClick={onClick}
    >
      <div style={{ fontSize: (iconSize || 14) + 'px', display: 'flex', justifyContent: 'center' }}>{children}</div>
      <div>{name}</div>
    </TabContainer>
  );
};
