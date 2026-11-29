import { defineConfig } from 'vite';

export default defineConfig({
  // Lets any .jsx file use JSX without writing "import React" at the top.
  esbuild: { jsx: 'automatic' },
  // The backend only allows http://localhost:5173 (CORS), so fail loudly instead of
  // silently switching to another port if 5173 is busy.
  server: { port: 5173, strictPort: true },
});
