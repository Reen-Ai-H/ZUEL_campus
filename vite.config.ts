import { defineConfig } from 'vite'
import { textureIndex } from './tools/texture_index.mjs'

export default defineConfig({
  base: './',
  define: { __NANHU_BLOCKS__: JSON.stringify(textureIndex()) },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  build: {
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'nanhu-map', test: /atlas\.json/ }] } },
    },
  },
})
