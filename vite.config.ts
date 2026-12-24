import { defineConfig } from 'vite';

// Caminhos relativos: o mesmo build serve para a web e para uma app Android (Capacitor).
export default defineConfig({ base: './' });
