import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteCommonjs } from '@originjs/vite-plugin-commonjs';
import { fileURLToPath } from 'node:url';

const cornerstoneToolsEsm = fileURLToPath(
  new URL('./node_modules/@cornerstonejs/tools/dist/esm', import.meta.url)
);

export default defineConfig({
  plugins: [react(), viteCommonjs()],
  resolve: {
    alias: {
      '@cornerstone-tools-esm': cornerstoneToolsEsm,
    },
  },
  optimizeDeps: {
    exclude: ['@cornerstonejs/dicom-image-loader'],
    include: ['dicom-parser'],
  },
  worker: {
    format: 'es',
  },
});
