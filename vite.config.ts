import {defineConfig} from 'vite';

const AGENT_PORT = Number(process.env.AGENT_PORT ?? 8787);

export default defineConfig({
  root: 'client',
  server: {
    port: 5173,
    proxy: {'/api': `http://localhost:${AGENT_PORT}`},
  },
  build: {outDir: '../dist', emptyOutDir: true},
  test: {root: '.', include: ['test/**/*.test.ts']},
});
