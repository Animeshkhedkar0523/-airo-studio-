import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const back = { target: 'http://localhost:8787', changeOrigin: true, headers: { origin: 'http://localhost:8787' } };
export default defineConfig({ plugins: [react()], server: { proxy: { '/api': back, '/media': back } } });
