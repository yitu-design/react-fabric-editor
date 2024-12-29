import React from 'react';
import { Navbar, Alignment, Button, NavbarDivider } from '@blueprintjs/core';
import { StoreType } from '../model/store';

export const HistoryButtons = ({ store }: { store: StoreType }) => {
  return (
    <Navbar.Group align={Alignment.LEFT} style={{ paddingRight: '10px' }}>
      <Button
        icon="undo"
        minimal={true}
        disabled={!(store.history?.undos.length > 0)}
        onClick={() => {
          store.history.undo();
        }}
      ></Button>
      <Button
        icon="redo"
        minimal={true}
        disabled={!(store.history?.redos.length > 0)}
        onClick={() => {
          store.history.redo();
        }}
      ></Button>
      <NavbarDivider></NavbarDivider>
    </Navbar.Group>
  );
};
