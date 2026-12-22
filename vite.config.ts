import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base: the build works on any GitHub Pages path (user.github.io/<repo>/).
export default defineConfig(({ command }) => ({
  base: './',
  // Gym photos and videos are hosted once, by the training site.
  define: {
    __MEDIA_BASE__: JSON.stringify(
      command === 'serve'
        ? 'http://localhost:3000/'
        : 'https://ahmeddeveloper2226-del.github.io/Adham-Coaching/',
    ),
  },
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore', 'firebase/analytics'],
          react: ['react', 'react-dom', 'motion/react'],
        },
      },
    },
  },
}));
