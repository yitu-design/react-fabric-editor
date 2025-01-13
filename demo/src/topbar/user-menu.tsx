/* eslint-disable @typescript-eslint/no-explicit-any */

import { Popover, Menu, MenuItem, Button, Position } from '@blueprintjs/core';
import { LogIn, User } from '@blueprintjs/icons';
import { StoreType } from 'tdesign-editor/lib/model/store';

export const UserMenu = ({ store, project }: { store: StoreType; project?: any }) => {
  return (
    <>
      <Popover
        content={
          <Menu style={{ width: '80px !important' }}>
            <MenuItem
              text="退出登陆"
              icon={<LogIn />}
              onClick={() => {
                console.log(store, project);
              }}
            />
          </Menu>
        }
        position={Position.BOTTOM_RIGHT}
      >
        <Button icon={<User />} minimal></Button>
      </Popover>
    </>
  );
};
