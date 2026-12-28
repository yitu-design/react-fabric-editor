import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['@ydesign/react-editor', '@ydesign/core'],
  },
  server: {
    host: '0.0.0.0',
    watch: {
      ignored: ['**/node_modules/**', '!**/packages/{core,react-editor}/**'],
    },
  },
});
