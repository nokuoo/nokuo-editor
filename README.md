# Nokuo Editor

独立的 Vue 3 / Tiptap 编辑器，包含基础富文本、代码高亮、任务列表、Callout 和 Nokuo Vault 区块。应用通过 `VaultAdapter` 注入密钥派生、密码验证和加解密，不依赖应用的 Pinia store。图片粘贴和拖放保存在文档中，不上传到对象存储。

```bash
pnpm install
pnpm build
pnpm test
pnpm dev
```

`playground` 仅使用临时加密密钥，适合界面调试，不要用于保存真实数据。

应用使用 Git 子目录安装 `packages/editor`，并导入样式：

```ts
import { TiptapEditor, type VaultAdapter } from '@nokuo/editor'
import '@nokuo/editor/style.css'
```

`TiptapEditor` 接收 `modelValue`、`editable`、`placeholder` 和必需的 `vaultAdapter`，通过 `update:modelValue` 返回 Tiptap JSON，通过 `error` 报告本地图片读取错误。宿主应用负责文档保存、同步与冲突处理，并提供 Vue I18n。`getNokuoExtensions()` 可用于不创建编辑器的导入解析；`createNokuoEditor()` 用于需要直接创建 Tiptap 实例的场景。

`VaultAdapter.getBlockKey()` 返回 `Uint8Array`，`encrypt` / `decrypt` 由宿主提供，避免把具体加密实现和密钥存储绑定到编辑器。预览其他文档时，宿主必须以该文档 ID 解析密钥。

许可证：GPL-3.0-only。
