import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      base: './',
      root: '.',
      publicDir: 'public',
      build: {
        outDir: 'dist',
        rollupOptions: {
          input: {
            main: path.resolve(__dirname, 'index.html'),
          },
        },
        assetsInlineLimit: 0,
      },
      server: {
        port: 3000,
        host: '0.0.0.0',
        proxy: {
          '/api/pvgis': {
            target: 'https://re.jrc.ec.europa.eu',
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/api\/pvgis/, '/api/v5_3/PVcalc'),
            secure: true,
          }
        }
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
