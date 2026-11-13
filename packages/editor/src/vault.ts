import { Extension, type Editor } from '@tiptap/core'

export interface EncryptedData {
  ciphertext: string
  nonce: string
  salt?: string
}

/** 宿主负责密钥和加密；编辑器不读取任何应用 store。 */
export interface VaultAdapter {
  readonly state: { readonly isUnlocked: boolean; readonly currentDocId: string | null }
  isSessionActive(timeoutMinutes: number): boolean
  getBlockKey(blockId: string, docId?: string): Promise<Uint8Array>
  verifyPassword(password: string): Promise<boolean>
  unlockVault(password: string): Promise<boolean>
  refreshVaultConfig?(): Promise<unknown>
  encrypt(plainText: string, key: Uint8Array): Promise<EncryptedData>
  decrypt(data: EncryptedData, key: Uint8Array): Promise<string>
}

export const VaultContext = Extension.create<{ adapter: VaultAdapter }>({
  name: 'nokuoVault',
  addOptions() { return { adapter: null as unknown as VaultAdapter } },
  addStorage() { return { adapter: this.options.adapter } },
})

export function getVaultAdapter(editor: Editor): VaultAdapter {
  const adapter = (editor.storage as any).nokuoVault?.adapter as VaultAdapter | undefined
  if (!adapter) throw new Error('Nokuo editor requires a VaultAdapter')
  return adapter
}
