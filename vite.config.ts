import { defineConfig } from 'vite'
import { textureIndex } from './tools/texture_index.mjs'

export default defineConfig(({ mode }) => {
  const pages = mode === 'pages'
  return {
    base: './',
    define: {
      __NANHU_BLOCKS__: JSON.stringify(pages ? {} : textureIndex()),
      __PACKED_MODELS__: JSON.stringify(pages),
    },
    server: { host: '127.0.0.1' },
    preview: { host: '127.0.0.1' },
    build: {
      rolldownOptions: {
        output: { codeSplitting: { groups: [{ name: 'nanhu-map', test: /atlas\.json/ }] } },
      },
    },
  }
})
