import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nirBundleDev } from './scripts/nir/viteNirBundle.js'

export default defineConfig({
  // nirBundleDev hanya aktif saat `vite serve` (apply: 'serve'): menyajikan bundle lokal
  // gitignored untuk pratinjau ?preview=nir-*&data=bundle, tidak pernah ikut build.
  plugins: [react(), nirBundleDev()],
  server: {
    port: parseInt(process.env.PORT || '5173'),
    strictPort: false,
  },
})
