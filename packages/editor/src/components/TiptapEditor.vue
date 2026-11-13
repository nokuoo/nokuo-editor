<template>
  <div class="tiptap-editor notion-like-editor-wrapper" :class="{ 'is-full-width': fullWidth, 'is-readonly': !editable }">
    <EditorToolbar v-if="editor && editor.isEditable && !hideToolbar" :editor="editor" />
    <div class="editor-main">
      <div class="editor-scroll-container">
        <div class="editor-layout-wrapper">
          <div class="editor-content-column">
            <div class="editor-header-slot"><slot name="header" /></div>
            <EditorContent v-if="editor" :editor="editor" class="editor-content" />
            <EditorBubbleMenu v-if="editor" :editor="editor" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import '../styles/tiptap-content.scss'
import { onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { EditorContent, type Editor } from '@tiptap/vue-3'
import { useI18n } from 'vue-i18n'
import EditorToolbar from './ui/EditorToolbar.vue'
import EditorBubbleMenu from './ui/EditorBubbleMenu.vue'
import { createNokuoEditor, parseEditorContent } from '../editor'
import { useEditorPaste } from '../hooks/use-editor-paste'
import type { VaultAdapter } from '../vault'

const props = withDefaults(defineProps<{
  modelValue?: string
  editable?: boolean
  hideToolbar?: boolean
  fullWidth?: boolean
  placeholder?: string
  vaultAdapter: VaultAdapter
}>(), { modelValue: '', editable: true, hideToolbar: false, fullWidth: false, placeholder: '' })

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'update', value: { editor: Editor }): void
  (e: 'error', error: Error): void
}>()
const { t } = useI18n()
const editor = shallowRef<Editor>()
let lastEmittedJson: string | null = null
const { handlePaste, handleDrop } = useEditorPaste(editor, error => emit('error', error))

onMounted(() => {
  editor.value = createNokuoEditor({
    vaultAdapter: props.vaultAdapter,
    content: props.modelValue,
    editable: props.editable,
    placeholder: props.placeholder || t('editor.placeholder'),
    translate: key => t(key),
    handlePaste,
    handleDrop,
    onUpdate: (instance, content) => {
      lastEmittedJson = content
      emit('update:modelValue', content)
      emit('update', { editor: instance })
    },
  })
})

watch(() => props.modelValue, value => {
  if (!editor.value || value === lastEmittedJson) return
  editor.value.commands.setContent(parseEditorContent(value || ''), { emitUpdate: false })
})
watch(() => props.editable, value => editor.value?.setEditable(value))
onBeforeUnmount(() => editor.value?.destroy())
defineExpose({ editor })
</script>

<style scoped>
.tiptap-editor { --editor-content-padding-x: 32px; --editor-content-inline-width: clamp(640px, 62vw, 720px); display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0; background: var(--app-surface, #fff); }
.tiptap-editor.is-full-width { --editor-content-inline-width: clamp(760px, 76vw, 980px); }
.editor-main { flex: 1; min-height: 0; }
.editor-scroll-container { height: 100%; overflow: auto; }
.editor-layout-wrapper { display: flex; justify-content: center; min-height: 100%; }
.editor-content-column { width: 100%; }
.editor-header-slot, .editor-content { box-sizing: content-box; width: auto; max-width: var(--editor-content-inline-width); padding: 0 var(--editor-content-padding-x); margin: 0 auto; }
.editor-content { min-height: 300px; padding-bottom: 100px; }
.editor-content :deep(.ProseMirror) { min-height: 300px; }
@media (max-width: 768px) { .tiptap-editor { --editor-content-inline-width: 100%; --editor-content-padding-x: 16px; } }
</style>
