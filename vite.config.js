import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const previewSecurityHeaders = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self' https://meet.jit.si; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https://lh3.googleusercontent.com; connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8080 ws://127.0.0.1:9099 ws://127.0.0.1:8080 ws://127.0.0.1:9150 http://localhost:9099 http://localhost:8080 ws://localhost:9099 ws://localhost:8080 https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://meet.jit.si wss://meet.jit.si; frame-src 'self' https://meet.jit.si; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self';",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(self "https://meet.jit.si"), microphone=(self "https://meet.jit.si"), geolocation=()',
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  preview: {
    headers: previewSecurityHeaders,
  },
  build: {
    // Hidden source maps: generated for secure Sentry error symbolication,
    // but omitted from public //# sourceMappingURL comments in dist.
    sourcemap: 'hidden',
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-dom/client', 'react-router-dom'],
          'firebase-core': ['firebase/app', 'firebase/auth'],
          'firebase-firestore': ['firebase/firestore'],
          motion: ['framer-motion'],
          icons: ['lucide-react'],
        },
      },
    },
  },
})
