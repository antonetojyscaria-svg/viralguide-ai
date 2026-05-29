import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: 'dist',
  },
  server: {
    port: 5173,
    host: '0.0.0.0', // Bind to all interfaces for team preview
    allowedHosts: true, // Disable host header allowlist
  },
});