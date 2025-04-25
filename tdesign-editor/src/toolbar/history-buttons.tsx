import React from 'react';
import { Navbar, Alignment, NavbarDivider } from '@blueprintjs/core';
import { StoreType } from '../model/store';
import { GoOn, Return } from '@icon-park/react';
import { Button } from 'antd';

export const HistoryButtons = ({ store }: { store: StoreType }) => {
  return (
    <Navbar.Group align={Alignment.START} style={{ paddingRight: '10px' }}>
      <Button
        icon={<Return theme="outline" size="20" style={{ display: 'flex' }} />}
        type="text"
        disabled={!(store.history?.undos.length > 0)}
        onClick={() => {
          store.history.undo();
        }}
      ></Button>
      <Button
        icon={<GoOn theme="outline" size="20" style={{ display: 'flex' }} />}
        type="text"
        disabled={!(store.history?.redos.length > 0)}
        onClick={() => {
          store.history.redo();
        }}
      ></Button>
      <NavbarDivider></NavbarDivider>
    </Navbar.Group>
  );
};
