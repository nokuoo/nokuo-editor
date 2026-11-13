<template>
  <BubbleMenu v-if="editor" :editor="editor" class="bubble-menu">
    <button v-for="item in items" :key="item.name" type="button" :title="t(item.label)"
      :aria-label="t(item.label)" :aria-pressed="editor.isActive(item.name)"
      :class="{ active: editor.isActive(item.name) }" @mousedown.prevent @click="item.run()">
      <component :is="item.icon" :size="16" />
    </button>
  </BubbleMenu>
</template>

<script setup lang="ts">
import { BubbleMenu } from '@tiptap/vue-3/menus'
import type { Editor } from '@tiptap/vue-3'
import { useI18n } from 'vue-i18n'
import { Bold, Italic, Code } from 'lucide-vue-next'
const props = defineProps<{ editor: Editor }>()
const { t } = useI18n()
const items = [
  { name: 'bold', label: 'toolbar.bold', icon: Bold, run: () => props.editor.chain().focus().toggleBold().run() },
  { name: 'italic', label: 'toolbar.italic', icon: Italic, run: () => props.editor.chain().focus().toggleItalic().run() },
  { name: 'code', label: 'toolbar.code', icon: Code, run: () => props.editor.chain().focus().toggleCode().run() },
]
</script>

<style scoped>
.bubble-menu { display: flex; gap: 2px; padding: 4px; border: 1px solid var(--app-border, #ddd); border-radius: 7px; background: var(--app-surface-elevated, white); box-shadow: var(--app-shadow-popover, 0 4px 18px #0002); }
.bubble-menu button { display: flex; padding: 6px; border: 0; border-radius: 4px; background: transparent; color: var(--app-text-primary, #222); cursor: pointer; }
.bubble-menu button:hover, .bubble-menu button.active { background: var(--app-surface-hover, #eee); }
</style>
