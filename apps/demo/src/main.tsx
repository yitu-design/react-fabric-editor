// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client';
import createStore from '@ydesign/react-editor/model/store';
import './main.css';
import App from './App.tsx';

const store = createStore({ key: 'nFA5H9elEytDyPyvKL7T' });

createRoot(document.getElementById('root')!).render(<App store={store} />);
