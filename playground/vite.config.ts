import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'node:path'
export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@nokuo/editor/style.css': resolve(__dirname, '../packages/editor/src/styles/tiptap-content.scss'), '@nokuo/editor': resolve(__dirname, '../packages/editor/src/index.ts'), '@': resolve(__dirname, '../packages/editor/src') }, dedupe: ['vue', 'vue-i18n'] },
  server: { fs: { allow: ['..'] } },
})
