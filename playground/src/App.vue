<template>
  <main>
    <header><h1>Nokuo Editor Playground</h1><button type="button" @click="state.isUnlocked = !state.isUnlocked">{{ state.isUnlocked ? '锁定' : '解锁' }}</button></header>
    <TiptapEditor v-model="content" :vault-adapter="adapter" placeholder="输入 / 插入内容" @error="error = $event.message" />
    <p v-if="error" role="alert">{{ error }}</p>
  </main>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { TiptapEditor, type VaultAdapter } from '@nokuo/editor'

// Playground 使用独立临时密钥；刷新后无法解密，不保存真实数据。
const state = reactive({ isUnlocked: true, currentDocId: 'playground' })
const content = ref('')
const error = ref('')
const keyPromise = crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
const adapter: VaultAdapter = {
  state,
  isSessionActive: () => true,
  getBlockKey: async () => new Uint8Array(await crypto.subtle.exportKey('raw', await keyPromise)),
  verifyPassword: async () => true,
  unlockVault: async () => { state.isUnlocked = true; return true },
  encrypt: async (text, key) => {
    const nonce = crypto.getRandomValues(new Uint8Array(12))
    const cryptoKey = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt'])
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, cryptoKey, new TextEncoder().encode(text))
    return { ciphertext: btoa(String.fromCharCode(...new Uint8Array(data))), nonce: btoa(String.fromCharCode(...nonce)) }
  },
  decrypt: async (data, key) => {
    const bytes = (value: string) => Uint8Array.from(atob(value), char => char.charCodeAt(0))
    const cryptoKey = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['decrypt'])
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(data.nonce) }, cryptoKey, bytes(data.ciphertext)))
  },
}
</script>

<style>
:root { font-family: system-ui, sans-serif; --app-surface: #fff; --app-surface-elevated: #fff; --app-surface-hover: #f2f3f5; --app-surface-muted: #f5f6f8; --app-text-primary: #222; --app-text-secondary: #666; --app-text-muted: #888; --app-border: #ddd; --app-border-soft: #eee; --app-accent: #4967dd; --app-info: #4488d8; --app-info-soft: #eaf3ff; --app-success: #238551; --app-success-soft: #e9f8ee; --app-warning: #c98716; --app-warning-soft: #fff7e0; --app-danger: #d54545; --app-danger-soft: #fff0f0; }
body { margin: 0; background: #f5f6f8; }
main { display: flex; flex-direction: column; max-width: 1000px; height: 100vh; margin: auto; background: white; }
header { display: flex; align-items: center; justify-content: space-between; padding: 0 24px; }
</style>
