<template>
  <div class="editor-toolbar" role="toolbar" :aria-label="t('toolbar.headings')">
    <button v-for="item in items" :key="item.key" type="button" :title="t(item.label)"
      :aria-label="t(item.label)" :aria-pressed="item.active ? editor.isActive(item.active) : undefined"
      :class="{ active: item.active && editor.isActive(item.active) }" @mousedown.prevent @click="item.run()">
      <component :is="item.icon" :size="16" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Editor } from '@tiptap/vue-3'
import { Bold, Italic, Code, Quote, List, ListOrdered, ListTodo, Minus } from 'lucide-vue-next'

const props = defineProps<{ editor: Editor }>()
const { t } = useI18n()
const items = [
  { key: 'bold', label: 'toolbar.bold', icon: Bold, active: 'bold', run: () => props.editor.chain().focus().toggleBold().run() },
  { key: 'italic', label: 'toolbar.italic', icon: Italic, active: 'italic', run: () => props.editor.chain().focus().toggleItalic().run() },
  { key: 'code', label: 'toolbar.code', icon: Code, active: 'code', run: () => props.editor.chain().focus().toggleCode().run() },
  { key: 'quote', label: 'toolbar.blockquote', icon: Quote, active: 'blockquote', run: () => props.editor.chain().focus().toggleBlockquote().run() },
  { key: 'bullet', label: 'toolbar.bulletList', icon: List, active: 'bulletList', run: () => props.editor.chain().focus().toggleBulletList().run() },
  { key: 'ordered', label: 'toolbar.orderedList', icon: ListOrdered, active: 'orderedList', run: () => props.editor.chain().focus().toggleOrderedList().run() },
  { key: 'task', label: 'toolbar.taskList', icon: ListTodo, active: 'taskList', run: () => props.editor.chain().focus().toggleTaskList().run() },
  { key: 'divider', label: 'toolbar.horizontalRule', icon: Minus, run: () => props.editor.chain().focus().setHorizontalRule().run() },
]
</script>

<style scoped>
.editor-toolbar { display: flex; align-items: center; gap: 3px; padding: 6px 12px; border-bottom: 1px solid var(--app-border-soft, #e5e7eb); }
.editor-toolbar button { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border: 0; border-radius: 5px; background: transparent; color: var(--app-text-secondary, #555); cursor: pointer; }
.editor-toolbar button:hover, .editor-toolbar button.active { background: var(--app-surface-hover, #eee); color: var(--app-text-primary, #111); }
</style>
