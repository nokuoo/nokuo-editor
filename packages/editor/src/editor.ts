import { Editor, type EditorOptions } from '@tiptap/vue-3'
import type { EditorProps } from '@tiptap/pm/view'
import { getNokuoExtensions } from './extensions'
import type { Translate } from './extensions/SlashCommand'
import type { VaultAdapter } from './vault'

export interface NokuoEditorOptions {
  vaultAdapter: VaultAdapter
  content?: string
  editable?: boolean
  placeholder?: string
  translate?: Translate
  handlePaste?: EditorProps['handlePaste']
  handleDrop?: EditorProps['handleDrop']
  onUpdate?: (editor: Editor, content: string) => void
}

export function parseEditorContent(content: string): EditorOptions['content'] {
  try {
    const json = JSON.parse(content)
    if (json && typeof json === 'object') return json
  } catch { /* 文本由 Tiptap 解析 */ }
  return content
}

export function createNokuoEditor(options: NokuoEditorOptions): Editor {
  return new Editor({
    content: parseEditorContent(options.content || ''),
    editable: options.editable ?? true,
    extensions: getNokuoExtensions(options.vaultAdapter, options.placeholder, options.translate),
    editorProps: { attributes: { class: 'tiptap codex-editor' }, handlePaste: options.handlePaste, handleDrop: options.handleDrop },
    onUpdate: ({ editor }) => options.onUpdate?.(editor as Editor, JSON.stringify(editor.getJSON())),
    onCreate: ({ editor }) => {
      const attrs = editor.state.doc.attrs.vault
      if (attrs?.salt && attrs?.check) void options.vaultAdapter.refreshVaultConfig?.()
    },
  })
}
