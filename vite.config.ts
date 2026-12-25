import { defineConfig } from 'vite';
import { reviewPlugin } from './generator/review-plugin.ts';

// Caminhos relativos: o mesmo build serve para a web e para uma app Android (Capacitor).
export default defineConfig({ base: './', build: { sourcemap: false }, plugins: [reviewPlugin()] });
