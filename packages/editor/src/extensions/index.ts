import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Markdown } from '@tiptap/markdown'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Image from '@tiptap/extension-image'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import CharacterCount from '@tiptap/extension-character-count'
import { common, createLowlight } from 'lowlight'
import { SecretBlock } from './SecretBlock'
import { CredentialBlock } from './CredentialBlock'
import { ServiceBlock } from './ServiceBlock'
import { AiProviderBlock } from './AiProviderBlock'
import { LinkBlock } from './LinkBlock'
import { Callout } from './Callout'
import { DocumentWithVault } from './DocumentWithVault'
import { ListNormalizationExtension } from './list-normalization-extension'
import { SlashCommand, type Translate } from './SlashCommand'
import { VaultContext, type VaultAdapter } from '../vault'

const lowlight = createLowlight(common)
if (common.xml) lowlight.register('vue', common.xml)

export function getNokuoExtensions(vaultAdapter?: VaultAdapter, placeholder = '', t: Translate = key => key) {
  return [
    ...(vaultAdapter ? [VaultContext.configure({ adapter: vaultAdapter })] : []),
    StarterKit.configure({ document: false, codeBlock: false, link: { openOnClick: false } }),
    DocumentWithVault,
    Markdown.configure({ transformPastedText: true, transformCopiedText: true, tightLists: true } as any),
    Placeholder.configure({ placeholder }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Image.configure({ allowBase64: true }),
    CodeBlockLowlight.configure({ lowlight }),
    SecretBlock, CredentialBlock, ServiceBlock, AiProviderBlock, LinkBlock,
    Callout,
    SlashCommand.configure({ t }),
    ListNormalizationExtension,
    CharacterCount,
  ]
}
