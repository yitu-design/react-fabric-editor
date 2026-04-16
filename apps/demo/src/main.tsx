// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client';

import createStore from '@ydesign/react-editor/model/store';
import { createProject, ProjectContext } from '@ydesign/react-editor/project';
import { setBaseURL } from '@ydesign/react-editor/config';

import App from './App.tsx';
import Photo from './photo.tsx';

// 正式环境的
// const token =
//   'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzZXNzaW9uSWQiOiI4MWQ3ODU1ZC0zOWU5LTQ0YWMtOWRjNS0zYzkzNWIyNWZlY2EiLCJ1c2VybmFtZSI6Ijk3OTAwMzUzLTA0OGYtNDc5Mi05MWJkLWJkY2QyZDc1MWQzYiIsInN1YiI6IjQ2MDIwMDEyM0BxcS5jb20iLCJvcmdhbml6YXRpb25JZHMiOlsiOTBkOWUxMmEtZWRhYS00NDdiLTlhYzItNmZkZDdlYzYzOTdjIl0sImlzUGFzc3dvcmRMb2dpbiI6dHJ1ZSwiaWF0IjoxNzczOTIzMDk2LCJleHAiOjE3NzQ1Mjc4OTZ9.yqFMS-0lnuJjRqS9pl2KH8-Gc6bCcgDPyeZorQbRlSQ';
// const workspaceId = '90d9e12a-edaa-447b-9ac2-6fdd7ec6397c';

// 测试环境
const token_dev =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzZXNzaW9uSWQiOiIzYmZjOTU1Ni0xYWFlLTQ1ZGEtYjliZi01YmIwOTNmZjhjNGYiLCJ1c2VybmFtZSI6ImRiN2ZhYmQ1LTg1NWMtNDAwZi1iZWNiLWY0NjkxNzhiNzViMiIsInN1YiI6IjQ2MDIwMDEyM0BxcS5jb20iLCJvcmdhbml6YXRpb25JZHMiOlsiZTQ4MjgzMDktOWYwZi00NGY1LThhNjYtMWY0NjM5NDdlMDc4Il0sImlzU1NPTG9naW4iOmZhbHNlLCJpc1Bhc3N3b3JkTG9naW4iOnRydWUsImlhdCI6MTc3NTAxMjQ4NSwiZXhwIjoxNzc1NjE3Mjg1fQ.pG1lCqCuD01Lv0RrPUoX9QE_VNDkrJJnWf_lMyQFf0I';
const workspaceId_dev = 'e4828309-9f0f-44f5-8a66-1f463947e078';
setBaseURL('http://localhost:9003');

const store = createStore({
  key: 'nFA5H9elEytDyPyvKL7T',
  token: token_dev,
  workspaceId: workspaceId_dev,
});
const project = createProject({ store });

const getParams = () => {
  const url = new URL(window.location.href);
  const params = new URLSearchParams(url.search);

  return {
    width: params.get('width'),
    height: params.get('height'),
    createEmptyPoster: params.get('createEmptyPoster') === 'true',
    createInfo: params.get('createInfo'),
    unit: params.get('unit'), // 单位
    dpi: params.get('dpi'), // 分辨率
    open: params.get('open'),
    defaultSection: params.get('defaultSection'), // 默认打开的section
    sections: params.get('sections'), // 打开的section列表，多个用逗号分隔
  };
};

const params = getParams();
export type ParamsType = ReturnType<typeof getParams>;
// 模板编辑器
createRoot(document.getElementById('root')!).render(
  <ProjectContext.Provider value={project}>
    <App store={store} params={params} />
  </ProjectContext.Provider>
);
// 图片编辑器
// createRoot(document.getElementById('root')!).render(<Photo />);
