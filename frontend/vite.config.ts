import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// ============================================================================
//  Vite configuration (the frontend's build/dev tool).
// ============================================================================
//  Two important things happen here:
//
//  1) PLUGINS: we turn on React and Tailwind CSS.
//
//  2) PROXY: our frontend runs on port 5173 and the backend on port 4000.
//     Browsers block a page on one port from freely calling another port.
//     To keep life simple, we tell Vite: "any request that starts with /api,
//     secretly forward it to the backend at http://localhost:4000."
//     So in our React code we can just call "/api/health" and it works.
// ============================================================================
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000', // where the backend lives
        changeOrigin: true,
      },
    },
  },
})
