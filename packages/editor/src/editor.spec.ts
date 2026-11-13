import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { nextTick, reactive, shallowRef } from 'vue'
import { createNokuoEditor } from './editor'
import { getSlashItems } from './extensions/SlashCommand'
import type { VaultAdapter } from './vault'
import TiptapEditor from './components/TiptapEditor.vue'
import SecretBlock from './components/nodes/SecretBlock.vue'
import LinkBlock from './components/nodes/LinkBlock.vue'
import { useEditorPaste } from './hooks/use-editor-paste'

function vault(): VaultAdapter {
  return {
    state: reactive({ isUnlocked: true, currentDocId: 'doc-1' }),
    isSessionActive: () => true,
    getBlockKey: vi.fn(async () => new Uint8Array(32)),
    verifyPassword: async () => true,
    unlockVault: async () => true,
    encrypt: vi.fn(async () => ({ ciphertext: 'encrypted-data', nonce: 'nonce' })),
    decrypt: vi.fn(async () => JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'secret' }] }] })),
  }
}
const i18n = () => createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })

describe('Nokuo editor', () => {
  it('offers and inserts every Vault block through slash commands', () => {
    const cases = [
      ['toolbar.secretBlock', 'secretBlock'],
      ['toolbar.credential', 'credentialBlock'],
      ['toolbar.serviceConfig', 'serviceBlock'],
      ['editor.aiProviderBlock.defaultName', 'aiProviderBlock'],
      ['toolbar.linkBlock', 'linkBlock'],
    ] as const
    for (const [title, nodeType] of cases) {
      const editor = createNokuoEditor({ vaultAdapter: vault(), content: JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '/' }] }] }) })
      const command = getSlashItems(key => key).find(item => item.title === title)
      expect(command).toBeDefined()
      command!.command({ editor, range: { from: 1, to: 2 } })
      expect(JSON.stringify(editor.getJSON())).toContain(`"type":"${nodeType}"`)
      editor.destroy()
    }
  })

  it('round-trips changes through the component and applies readonly mode', async () => {
    const wrapper = mount(TiptapEditor, { attachTo: document.body, props: { vaultAdapter: vault(), modelValue: '', editable: true }, global: { plugins: [i18n()] } })
    await nextTick()
    const editor = (wrapper.vm as any).editor
    editor.commands.insertContent('Hello')
    await nextTick()
    const content = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as string
    expect(JSON.parse(content).content[0].content[0].text).toBe('Hello')
    await wrapper.setProps({ editable: false, modelValue: content })
    expect(editor.isEditable).toBe(false)
    expect(editor.getText()).toBe('Hello')
    wrapper.unmount()
  })



  it('pastes local image files into the document without a remote upload', async () => {
    const editor = createNokuoEditor({ vaultAdapter: vault() })
    const reportError = vi.fn()
    const { handlePaste } = useEditorPaste(shallowRef(editor), reportError)
    const file = new File(['image-data'], 'test.png', { type: 'image/png' })
    const preventDefault = vi.fn()
    const event = { clipboardData: { files: [file] }, preventDefault } as unknown as ClipboardEvent
    expect(handlePaste(editor.view, event, {} as any)).toBe(true)
    await vi.waitFor(() => expect(JSON.stringify(editor.getJSON())).toContain('data:image/png;base64,'))
    expect(preventDefault).toHaveBeenCalled()
    expect(reportError).not.toHaveBeenCalled()
    editor.destroy()
  })

  it('stores link card edits in the declared data attribute and rejects unsafe URLs', async () => {
    const updateAttributes = vi.fn()
    const wrapper = mount(LinkBlock, {
      props: {
        node: { attrs: { data: { title: 'Old', url: 'https://example.com' } } },
        editor: { isEditable: true }, updateAttributes, selected: false, extension: {}, getPos: vi.fn(),
        decorations: [], innerDecorations: {}, view: {}, HTMLAttributes: {}, deleteNode: vi.fn(),
      } as any,
      global: { plugins: [i18n()], provide: { onDragStart: () => {}, decorationClasses: '' } },
    })
    await wrapper.find('.link-display').trigger('click')
    const inputs = wrapper.findAll('input')
    await inputs[0].setValue('Docs')
    await inputs[1].setValue('javascript:alert(1)')
    await wrapper.find('.btn-save').trigger('click')
    expect(updateAttributes).not.toHaveBeenCalled()
    expect(wrapper.find('[role=alert]').exists()).toBe(true)
    await inputs[1].setValue('https://example.org/docs')
    await wrapper.find('.btn-save').trigger('click')
    expect(updateAttributes).toHaveBeenCalledWith({ data: { title: 'Docs', url: 'https://example.org/docs', description: '' } })
    wrapper.unmount()
  })

  it('encrypts SecretBlock content with the host adapter before storing attributes', async () => {
    vi.useFakeTimers()
    const adapter = vault()
    const updateAttributes = vi.fn()
    const wrapper = mount(SecretBlock, {
      attachTo: document.body,
      props: {
        node: { attrs: { id: 'block-1', docId: 'doc-1' } },
        editor: { isEditable: true, storage: { nokuoVault: { adapter } } },
        updateAttributes, selected: false, extension: {}, getPos: vi.fn(),
        decorations: [], innerDecorations: {}, view: {}, HTMLAttributes: {}, deleteNode: vi.fn(),
      } as any,
      global: { plugins: [i18n()], provide: { onDragStart: () => {}, decorationClasses: '' } },
    })
    await nextTick()
    const innerEditor = (wrapper.vm as any).$?.setupState.editor
    expect(innerEditor).toBeDefined()
    innerEditor.commands.insertContent('very secret')
    await vi.advanceTimersByTimeAsync(0)
    expect(adapter.encrypt).toHaveBeenCalledWith(expect.stringContaining('very secret'), expect.any(Uint8Array))
    await wrapper.find('button[title="editor.secret.hide"]').trigger('click')
    await Promise.resolve()
    expect(adapter.getBlockKey).toHaveBeenCalledWith('block-1', 'doc-1')
    expect(adapter.encrypt).toHaveBeenCalledWith(expect.stringContaining('very secret'), expect.any(Uint8Array))
    expect(updateAttributes).toHaveBeenCalledWith({ ciphertext: 'encrypted-data', nonce: 'nonce', docId: 'doc-1' })
    expect(JSON.stringify(updateAttributes.mock.calls)).not.toContain('very secret')
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('keeps secret text visible when encryption fails', async () => {
    const adapter = vault()
    vi.mocked(adapter.encrypt).mockRejectedValue(new Error('encryption failed'))
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(SecretBlock, {
      attachTo: document.body,
      props: {
        node: { attrs: { id: 'block-1', docId: 'doc-1' } },
        editor: { isEditable: true, storage: { nokuoVault: { adapter } } },
        updateAttributes: vi.fn(), selected: false, extension: {}, getPos: vi.fn(),
        decorations: [], innerDecorations: {}, view: {}, HTMLAttributes: {}, deleteNode: vi.fn(),
      } as any,
      global: { plugins: [i18n()], provide: { onDragStart: () => {}, decorationClasses: '' } },
    })
    await nextTick()
    const innerEditor = (wrapper.vm as any).$?.setupState.editor
    innerEditor.commands.insertContent('unsaved secret')
    await vi.waitFor(() => expect(wrapper.find('[role=alert]').exists()).toBe(true))
    await wrapper.find('button[title="editor.secret.hide"]').trigger('click')
    expect(innerEditor.getText()).toBe('unsaved secret')
    expect(wrapper.find('.revealed-content').exists()).toBe(true)
    wrapper.unmount()
    errorLog.mockRestore()
  })
})
