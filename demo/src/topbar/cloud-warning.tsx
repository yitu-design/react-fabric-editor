/* eslint-disable @typescript-eslint/no-explicit-any */
import { Button } from '@blueprintjs/core';
import { Cloud } from '@blueprintjs/icons';
import { observer } from 'mobx-react-lite';
import { useProject } from '../project';

export const CloudWarning = observer(() => {
  const project: any = useProject();
  if (project.cloudEnabled) {
    return null;
  }
  return (
    <div>
      <p style={{ color: '#e38313' }}>警告！您的数据仅保存在本地。</p>
      <p>如果您想要更大的存储空间并启用云保存，请登录我们平台。</p>
      <Button
        fill
        intent="success"
        onClick={() => {
          project.signIn();
        }}
        icon={<Cloud />}
      >
        登录
      </Button>
    </div>
  );
});
