declare module '@ydesign/react-editor' {
  import type { ComponentType, CSSProperties, ReactNode } from 'react';

  export const DesignEditorContainer: ComponentType<{
    className?: string;
    style?: CSSProperties;
    children?: ReactNode;
  }>;
  export const SidePanelWrap: ComponentType<{ children?: ReactNode }>;
  export const WorkspaceWrap: ComponentType<{ children?: ReactNode }>;
}
