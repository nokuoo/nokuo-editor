import { Extension, type Editor, type Range } from '@tiptap/core'
import Suggestion from '@tiptap/suggestion'
import { VueRenderer } from '@tiptap/vue-3'
import tippy from 'tippy.js'
import { Heading1, Heading2, Heading3, List, ListOrdered, ListTodo, Quote, Code2, Minus, Highlighter, LockKeyhole, KeyRound, Server, Bot, Link2 } from 'lucide-vue-next'
import CommandsList from '../components/ui/CommandsList.vue'

export type Translate = (key: string) => string

export function getSlashItems(t: Translate, query = '') {
  const insert = (type: string) => ({ editor, range }: { editor: Editor; range: Range }) => {
    editor.chain().focus().deleteRange(range).insertContent({ type }).run()
  }
  const items = [
    { title: t('toolbar.secretBlock'), group: 'commands.groups.basic', badge: LockKeyhole, keywords: 'secret vault', command: insert('secretBlock') },
    { title: t('toolbar.credential'), group: 'commands.groups.basic', badge: KeyRound, keywords: 'credential vault', command: insert('credentialBlock') },
    { title: t('toolbar.serviceConfig'), group: 'commands.groups.basic', badge: Server, keywords: 'service vault', command: insert('serviceBlock') },
    { title: t('editor.aiProviderBlock.defaultName'), group: 'commands.groups.basic', badge: Bot, keywords: 'ai provider vault', command: insert('aiProviderBlock') },
    { title: t('toolbar.linkBlock'), group: 'commands.groups.basic', badge: Link2, keywords: 'link vault', command: insert('linkBlock') },
    { title: t('commands.callout.title'), group: 'commands.groups.basic', badge: Highlighter, command: ({ editor, range }: { editor: Editor; range: Range }) => editor.chain().focus().deleteRange(range).toggleCallout().run() },
    { title: t('commands.divider.title'), group: 'commands.groups.basic', badge: Minus, command: ({ editor, range }: { editor: Editor; range: Range }) => editor.chain().focus().deleteRange(range).setHorizontalRule().run() },
    ...([1, 2, 3] as const).map(level => ({ title: t(`commands.h${level}.title`), group: 'commands.groups.text', badge: [Heading1, Heading2, Heading3][level - 1], command: ({ editor, range }: { editor: Editor; range: Range }) => editor.chain().focus().deleteRange(range).setHeading({ level }).run() })),
    { title: t('commands.quote.title'), group: 'commands.groups.text', badge: Quote, command: ({ editor, range }: { editor: Editor; range: Range }) => editor.chain().focus().deleteRange(range).toggleBlockquote().run() },
    { title: t('commands.ul.title'), group: 'commands.groups.list', badge: List, command: ({ editor, range }: { editor: Editor; range: Range }) => editor.chain().focus().deleteRange(range).toggleBulletList().run() },
    { title: t('commands.ol.title'), group: 'commands.groups.list', badge: ListOrdered, command: ({ editor, range }: { editor: Editor; range: Range }) => editor.chain().focus().deleteRange(range).toggleOrderedList().run() },
    { title: t('commands.task.title'), group: 'commands.groups.list', badge: ListTodo, command: ({ editor, range }: { editor: Editor; range: Range }) => editor.chain().focus().deleteRange(range).toggleTaskList().run() },
    { title: t('commands.code.title'), group: 'commands.groups.advanced', badge: Code2, command: ({ editor, range }: { editor: Editor; range: Range }) => editor.chain().focus().deleteRange(range).toggleCodeBlock().run() },
  ]
  const term = query.trim().toLowerCase()
  return items.filter(item => `${item.title} ${'keywords' in item ? item.keywords : ''}`.toLowerCase().includes(term))
}

export const SlashCommand = Extension.create<{ t: Translate }>({
  name: 'slashCommand',
  addOptions() { return { t: (key: string) => key } },
  addProseMirrorPlugins() {
    const t = this.options.t
    return [Suggestion({
      editor: this.editor,
      char: '/',
      allow: ({ state, range }) => {
        const $from = state.doc.resolve(range.from)
        for (let depth = $from.depth; depth > 0; depth--) {
          if (['codeBlock', 'callout'].includes($from.node(depth).type.name)) return false
        }
        return true
      },
      items: ({ query }) => getSlashItems(t, query),
      command: ({ editor, range, props }) => props.command({ editor, range }),
      render: () => {
        let component: VueRenderer | undefined
        let popup: ReturnType<typeof tippy> | undefined
        return {
          onStart: props => {
            component = new VueRenderer(CommandsList, { props, editor: props.editor })
            if (props.clientRect) popup = tippy('body', { getReferenceClientRect: props.clientRect as () => DOMRect, appendTo: () => document.body, content: component.element, showOnCreate: true, interactive: true, trigger: 'manual', placement: 'bottom-start' })
          },
          onUpdate: props => {
            component?.updateProps(props)
            if (props.clientRect) popup?.[0]?.setProps({ getReferenceClientRect: props.clientRect as () => DOMRect })
          },
          onKeyDown: props => {
            if (props.event.key === 'Escape') { popup?.[0]?.hide(); return true }
            return (component?.ref as any)?.onKeyDown(props) ?? false
          },
          onExit: () => { popup?.[0]?.destroy(); component?.destroy() },
        }
      },
    })]
  },
})
