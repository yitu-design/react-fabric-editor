import styled from 'styled-components';
import './normalize.css';
import '@blueprintjs/core/lib/css/blueprint.css';
import { mobileStyle } from './utils/screen';
// include blueprint-icons.css for icon font support
// import '@blueprintjs/icons/lib/css/blueprint-icons.css';
import './theme.less';

export const TdesignEditorContainer = styled.div`
  display: flex;
  height: 100%;
  width: 100%;
  max-height: 100vh;

  ${mobileStyle(`
    flex-direction: column-reverse;
  `)}
`;

export const SidePanelWrap = styled.div`
  height: 100%;
  width: auto;
  max-height: 100vh;

  ${mobileStyle(`
    width: 100vw;
    height: auto;
  `)}
`;

export const WorkspaceWrap = styled.div`
  display: flex;
  height: 100%;
  width: 100%;
  flex: 1;
  flex-direction: column;
  position: relative;
`;
