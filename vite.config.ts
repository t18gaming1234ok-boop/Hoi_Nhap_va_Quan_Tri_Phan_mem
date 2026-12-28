import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    host: '127.0.0.1',
    watch: {
      ignored: [
        '**/blender/**',
        '**/_backup_*/**',
        '**/*.blend',
        '**/*.blend1',
        '**/workspaces/**',
        '**/server/**',
        '**/.agent/**',
      ],
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
