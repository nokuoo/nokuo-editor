import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': resolve(__dirname, 'src') } },
  build: {
    lib: { entry: resolve(__dirname, 'src/index.ts'), formats: ['es'], fileName: 'index' },
    // Windows 绝对路径以盘符开头（如 D:\...\src\index.ts），不拦会把入口误判为外部模块。
    rollupOptions: {
      external: (id) => {
        const normalized = id.replace(/\\/g, '/')
        return !normalized.startsWith('.')
          && !normalized.startsWith('/')
          && !/^[a-zA-Z]:\//.test(normalized)
          && !normalized.startsWith('\0')
          && !normalized.startsWith('@/')
      },
    },
  },
})
