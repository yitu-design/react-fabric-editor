import { createRoot } from 'react-dom/client';
import createStore from '@ydesign/react-editor/model/store';

import App from './App';
import { parseStudioParams } from './iframe-bridge';

import '@ydesign/react-editor/style.css';
import './styles/globals.css';

const params = parseStudioParams();
const store = createStore({ key: params.key });

createRoot(document.getElementById('root')!).render(<App store={store} params={params} />);
