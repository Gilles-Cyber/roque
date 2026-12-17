import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'

export default defineConfig({
  plugins: [preact()],
  build: {
    // Vieux téléphones Android : on reste sur une syntaxe et un CSS largement compris.
    target: ['chrome80', 'edge80', 'firefox78', 'safari14'],
    cssTarget: ['chrome80', 'edge80', 'firefox78', 'safari14'],
    assetsInlineLimit: 4096,
  },
})
