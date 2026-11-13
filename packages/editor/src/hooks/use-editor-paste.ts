import type { Ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import type { EditorView } from '@tiptap/pm/view'
import type { Slice } from '@tiptap/pm/model'
import MarkdownIt from 'markdown-it'
import taskLists from 'markdown-it-task-lists'

const markdown = new MarkdownIt({ html: false, breaks: true, linkify: true }).use(taskLists)
const features = [/^#+\s/m, /^\s*[-*+]\s/m, /^\s*\d+\.\s/m, /`[^`]+`/, /^```/m, /\[.+\]\(.+\)/, /^> /m, /\*\*.+\*\*/, /\*.+\*/]

export function useEditorPaste(editor: Ref<Editor | undefined>, onError: (error: Error) => void) {
  const insertImage = (view: EditorView, file: File, position?: number) => {
    const reader = new FileReader()
    reader.onerror = () => onError(new Error('Failed to read pasted image'))
    reader.onload = () => {
      if (typeof reader.result !== 'string' || !view.editable || view.isDestroyed) return
      const node = view.state.schema.nodes.image.create({ src: reader.result })
      const tr = position == null ? view.state.tr.replaceSelectionWith(node) : view.state.tr.insert(Math.min(position, view.state.doc.content.size), node)
      view.dispatch(tr)
    }
    reader.readAsDataURL(file)
  }
  return {
    handlePaste: (view: EditorView, event: ClipboardEvent, _slice: Slice) => {
      const file = event.clipboardData?.files?.[0]
      if (file?.type.startsWith('image/')) { event.preventDefault(); insertImage(view, file); return true }
      const text = event.clipboardData?.getData('text/plain')
      if (!text || !features.some(re => re.test(text)) || view.state.selection.$from.parent.type.name === 'codeBlock') return false
      try {
        const processed = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/\[\s*([^\]]+?)\s*\]\s*\(([^)]+?)\)/g, (_, label, url) => `[${label.trim()}](${url.trim()})`)
        editor.value?.commands.insertContent(markdown.render(processed))
        return !!editor.value
      } catch (error) { onError(error instanceof Error ? error : new Error(String(error))); return false }
    },
    handleDrop: (view: EditorView, event: DragEvent, _slice: Slice, moved: boolean) => {
      if (moved) return false
      const file = event.dataTransfer?.files?.[0]
      if (!file?.type.startsWith('image/')) return false
      const position = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
      if (position == null) return false
      event.preventDefault()
      insertImage(view, file, position)
      return true
    },
  }
}
