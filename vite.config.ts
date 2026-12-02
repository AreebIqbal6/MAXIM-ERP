import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallbackDenylist: [/^\/api\//],
      },
      includeAssets: [
        'brand/maxim-logo-cutout.png',
        'brand/maxim-logo-dark.png',
        'brand/maxim-mark-192.png',
        'brand/maxim-mark-512.png',
        'brand/maxim-map-texture.png',
        'og-preview.svg',
        'robots.txt',
      ],
      manifest: {
        name: 'Maxim Thermal Engineering — Radiator Factory ERP',
        short_name: 'Maxim ERP',
        description:
          'Multi-Godam G1-G5 Radiator Factory ERP with Weighted Average Costing, Dual-Unit Invoicing, Auto-Ledgers & Forecasting.',
        theme_color: '#c62828',
        background_color: '#f3f4f6',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/brand/maxim-mark-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/brand/maxim-mark-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/exceljs')) {
            return 'export-excel';
          }
          if (
            id.includes('node_modules/jspdf') ||
            id.includes('node_modules/html-to-image') ||
            id.includes('node_modules/canvg') ||
            id.includes('node_modules/fflate') ||
            id.includes('node_modules/pako') ||
            id.includes('node_modules/dompurify') ||
            id.includes('node_modules/core-js')
          ) {
            return 'export-pdf';
          }
          if (id.includes('node_modules/@phosphor-icons')) return 'icons';
          if (id.includes('node_modules/gsap')) return 'motion';
          if (id.includes('node_modules')) return 'vendor';
        },
      },
    },
  },
});
