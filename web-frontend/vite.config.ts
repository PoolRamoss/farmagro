/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const apiProxyTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:8080';
  const analyticsProxyTarget = env.VITE_ANALYTICS_PROXY_TARGET || 'http://localhost:8000';

  return {
    // Deployment path: the app is served from the root of its host. Nginx serves dist/ at `location /`
    // with the SPA fallback, the Kubernetes probes check `/` and BrowserRouter has no basename.
    // To publish it under a sub-path, change this value, the router basename and the Nginx location together.
    base: '/',
    plugins: [react()],
    server: {
      port: 5173,
      // Order matters: the analytics prefix must be matched before the generic /api rule.
      proxy: {
        '/api/v1/analytics': {
          target: analyticsProxyTarget,
          changeOrigin: true,
        },
        '/api': {
          target: apiProxyTarget,
          changeOrigin: true,
        },
        // Product pictures uploaded through the admin panel are served by the functional backend.
        '/uploads': {
          target: apiProxyTarget,
          changeOrigin: true,
        },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: { modules: { classNameStrategy: 'non-scoped' } },
      restoreMocks: true,
      // UI tests type into forms; leave room for slower CI runners.
      testTimeout: 15_000,
      include: ['src/**/*.test.{ts,tsx}'],
    },
  };
});
