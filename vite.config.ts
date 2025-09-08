import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tsconfigPaths()],
    server: { port: 5173, open: true },
    define: {
      __APP_ENV__: JSON.stringify(env.VITE_ENVIRONMENT || 'DEV')
    }
  };
});
