import styled from 'styled-components';

import './styles/globals.css';

export const DesignEditorContainer = styled.div`
  display: flex;
  height: 100%;
  width: 100%;
  max-height: 100vh;
`;

export const SidePanelWrap = styled.div`
  height: 100%;
  width: auto;
  max-height: 100vh;
`;

export const WorkspaceWrap = styled.div`
  display: flex;
  height: 100%;
  width: 100%;
  flex: 1;
  flex-direction: column;
  position: relative;
`;

export const DesignEditorApp = () => {
  return <DesignEditorContainer>1231232</DesignEditorContainer>;
};

export const createDesignEditorApp = (): void => {
  console.log('createDesignEditorApp');
};

export const createDemoApp = createDesignEditorApp;
