import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// BASE_PATH lets the same build run at a domain root ("/", Vercel / Netlify)
// or in a sub-folder such as GitHub Pages ("/card-invitation/").
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), tailwindcss()],
  build: { target: 'es2020', assetsDir: '_app', assetsInlineLimit: 2048, chunkSizeWarningLimit: 700 },
});
