---
aside: false
pageClass: ppt-examples-page
---

# PPT 演示文稿编辑

`ElAPpt` 基于独立包 `element-ai-vue-ppt`。同一套 OOXML 内核提供文件导入、画布编辑、流式生成和 PPTX 导出，可以使用完整编辑器，也可以分别组合导航、画布、属性和工具区域。

当前为开发版。支持 PPTX；旧版 `.ppt` 需要自部署转换服务。图表数据编辑、完整 SmartArt 布局、旋转组合和富文本协作等仍有边界，不能视为 PowerPoint 的完整替代。下面的演示均在浏览器本地生成测试文稿，不需要上传文件。

## 选择接入方式

| 场景               | 入口                                  | 自定义方式                               |
| ------------------ | ------------------------------------- | ---------------------------------------- |
| 在主组件库中直接用 | `ElAPpt` from `element-ai-vue`        | 属性、事件、实例方法、区域插槽           |
| 只安装核心包       | `PptEditor` from `element-ai-vue-ppt` | 与主库组件相同的编辑界面                 |
| 四个区域重新排布   | `PptEditorProvider` + 区域组件        | 顶部、左侧、中间、右侧、状态栏可分别放置 |
| 自己设计操作界面   | `usePptEditor()` + 原子组件           | 共享文档、选区、编辑锁和撤销记录         |
| 只展示页面/对象    | `PptSlideThumbnail` / `PptObjectView` | 无需 Provider，不提供编辑操作            |
| 命令式挂载         | `createPptEditor(element, options)`   | 使用现有 DOM 容器，离开时销毁            |
| 只处理文件         | `EditorController` + `/import`        | 无需挂载编辑器                           |

按需使用时引入 `element-ai-vue-ppt/style.css`；主库完整 CSS 已包含该样式。核心包当前尚未发布到 npm，在仓库构建、打包后可本地安装。以下包名表示安装后的入口。

## 基础编辑器

`ready` 在控制器可用后触发。示例中用命令添加标题；也可以直接传 `source="/slides/report.pptx"`。尺寸、位置和字号使用 CSS px。

:::demo PptBase

```vue
<!-- @include: ../../examples/ppt/base.vue -->
```

:::

## 文件、链接、只读和导出

同一个 `open` 可接收 URL 字符串、File、Blob、ArrayBuffer。下面同时演示自定义上传入口、链接输入、只读切换和将导出的 Blob 下载为 PPTX。示例的 `createDemoBytes` / `initializeDemo` 定义在本页最后的“示例数据”中。

:::demo PptInputs

```vue
<!-- @include: ../../examples/ppt/inputs.vue -->
```

:::

`editable=false` 禁止人工编辑，但保留导航和预览。点击内置“预览”可进入演示模式，禁止拖拽和修改对象，并提供上一页、下一页和退出按钮。跨域 URL 需要文件服务允许 CORS；鉴权链接可使用结构化输入：

```ts
await editor.open({
  type: 'url',
  url: '/api/presentations/123/file',
  request: { credentials: 'include', headers: { 'X-Workspace': 'team-a' } },
})
// 同样可传给 source；建议把对象保存在变量中，避免每次渲染都创建新 source。
```

## 顶部、左侧、中间、右侧分开使用

`PptEditorProvider` 提供共享状态和生命周期，不强制布局。`PptHeader` 为顶部，`PptToolbar` 为工具栏，`PptSlideNavigator` 为左侧，`PptCanvas` 为中间，`PptInspector` 为右侧。可以省略或替换其中任何一个。

保留 `ppt-workbench` 容器可以沿用默认布局；使用自己的容器时自行设置 flex/grid、最小宽高和溢出样式。每个 Provider 放一个主画布。Provider 已自动提供文件选择器和默认弹层，不要重复挂载弹层组件。

:::demo PptLayout

```vue
<!-- @include: ../../examples/ppt/layout.vue -->
```

:::

## 替换默认区域、定制导航和属性面板

如果主要布局不变，直接用插槽更简洁。此例替换左侧、中间、右侧和状态栏，并在原工具栏添加业务操作。自定义容器的响应式布局和预览时隐藏行为也由业务侧控制。

:::demo PptSlots

```vue
<!-- @include: ../../examples/ppt/slots.vue -->
```

:::

隐藏一个区域可以提供空插槽：

```vue
<PptEditor>
  <template #top />
  <template #left />
  <template #right />
</PptEditor>
```

`top` 替换整个标题栏；`header` 仅扩展默认标题栏中的操作。`toolbar` 替换整个工具栏；`tools` 在默认工具栏追加内容。替换 `top` 后 `header` 不再使用，替换 `toolbar` 后 `tools` 不再使用。

## 自己编写工具组件：usePptEditor

Hook 必须在 Provider/编辑器的**后代组件** `setup` 中调用。不能在渲染 Provider 的同一个组件里调用，因为它尚未处于该 Provider 的注入范围。

这个独立工具组件提供业务标题、图片插入和新建文稿：

```vue
<!-- @include: ../../examples/ppt/hook-tools.vue -->
```

把它放入编辑器工具栏，自动共享当前文档、选区和编辑锁：

:::demo PptTools

```vue
<!-- @include: ../../examples/ppt/tools.vue -->
```

:::

UI 命令优先使用上下文 `run`，打开文档使用 `open`，图片插入使用 `insertImage`，资源替换使用 `replaceAsset`；这些操作会处理对应的界面草稿。`run` 会把错误显示到编辑器并返回 `undefined`，不要把它当成一定成功的结果。需要调用者接收异常时，先处理编辑锁/草稿，再调用底层 `editor.execute`。

## 单页导航项、对象属性、页面属性

无需保留整个左侧或右侧容器，可以复用 `PptSlideItem` 的选页行为，以及 `PptObjectProperties` / `PptPageProperties` 的属性控件。自定义 `PptSlideItem` 默认插槽时会替换编号、缩略图和标题，需要按需自行绘制。

:::demo PptAtoms

```vue
<!-- @include: ../../examples/ppt/atoms.vue -->
```

:::

## 不带编辑器的缩略图和单对象展示

这两个纯展示组件不需要 Provider。`PptSlideThumbnail` 接收完整页面和文稿尺寸，按 `width` 等比渲染；`PptObjectView` 绘制对象局部内容，调用者提供大小、定位和旋转容器。它们不会发出文档编辑命令；媒体对象仍可能具有原生播放控件。

:::demo PptReadonly

```vue
<!-- @include: ../../examples/ppt/readonly.vue -->
```

:::

如果需要完整只读编辑器，直接使用 `<PptEditor :editable="false" />`，无需自己实现翻页。

## 单对象交互：自定义中间画布

`PptCanvasObject` 复用选择、拖动、缩放手柄和双击编辑。它依赖 Provider；容器的坐标、尺寸和缩放必须与上下文 `scene` / `scale` 一致。下面是纯色背景的最小画布示例，主动省略了自动适应、平移、多指手势和复杂背景绘制；需要这些功能时优先使用 `PptCanvas` 的 `overlay` 插槽。

```vue
<!-- @include: ../../examples/ppt/atomic-stage.vue -->
```

:::demo PptCanvasObject

```vue
<!-- @include: ../../examples/ppt/canvas-object.vue -->
```

:::

已有组合的叶对象仍在 `page.objects` 中；`page.groups` 保留组合节点，`groupIds` 表示外到内的祖先，`childIds` 表示直接成员。完整画布会整体选择组合，双击进入成员编辑。自定义画布也应绘制当前选中组合的操作框，如上例所示。

## 表格和资源属性独立使用

`PptTableInspector`、`PptAssetInspector` 自身通过 props/回调工作，不强制依赖 Provider。下面用一个后代组件把它们连接到当前选中对象。默认只在画布编辑表格文字，右侧保留行列结构和裁剪、资源替换；设置 `contentEditing=true` 可启用表格属性中的文字输入。

```vue
<!-- @include: ../../examples/ppt/special-inspector.vue -->
```

:::demo PptInspectors

```vue
<!-- @include: ../../examples/ppt/inspectors.vue -->
```

:::

表格 `commit(row, column, value, original, revision?)` 应检查版本/原值并返回 Promise；失败时抛出异常，组件会保留草稿并提示。`structure(axis, action, index)` 负责行列增删。合并表格暂不支持行列结构修改。资源组件的 `execute(command)` 为必需回调，`replace(file)` 可选；需把 `editable` 与实际编辑锁同步。

## 自定义弹层

`overlays` 替换 Provider 的默认弹层。此例只替换链接导入，其他状态交回 `PptEditorOverlays`，保留表格插入对话框和提示。若完全隐藏弹层，也应隐藏或接管会打开这些弹层的按钮。生产弹层可替换成业务 Dialog，并补充焦点管理。

:::demo PptOverlays

```vue
<!-- @include: ../../examples/ppt/overlays.vue -->
```

:::

## 主题和界面样式

`options.theme` 控制浅色/深色界面；CSS 变量可覆盖强调色、边框、画布背景和阴影。主题只影响编辑器外壳，不改变 PPT 页面内容颜色。自定义区块需自行适配深色样式。

:::demo PptTheme

```vue
<!-- @include: ../../examples/ppt/theme.vue -->
```

:::

可用变量：`--ppt-ink`、`--ppt-muted`、`--ppt-accent`、`--ppt-accent-soft`、`--ppt-border`、`--ppt-surface`、`--ppt-canvas`、`--ppt-shadow`。

## 流式生成与实时预览

此例模拟事件逐个到达，生成时锁定编辑，显式完成后恢复。它不调用网络服务，可直接运行。

:::demo PptStream

```vue
<!-- @include: ../../examples/ppt/stream.vue -->
```

:::

**文件协议是标准 PPTX/OOXML；GenerationEvent 是本包的应用层传输封装，不是 Office 标准流协议。** 后端可以发送 NDJSON 或 SSE：

```ts
import { readGenerationStream } from 'element-ai-vue-ppt/stream'
const abort = new AbortController()
const response = await fetch('/api/generate', {
  method: 'POST',
  signal: abort.signal,
})
if (!response.ok || !response.body) throw new Error('生成请求失败')
await editor.open({
  type: 'events',
  events: readGenerationStream(response.body, 'ndjson', {
    signal: abort.signal,
  }),
  mode: 'replace',
})
// SSE 改为 readGenerationStream(response.body, 'sse', { signal: abort.signal })。
// 取消网络请求用 abort.abort()；处理保留的候选内容用 editor.resolveDraft('accept' | 'discard')。
```

事件以 `generation.start`（seq=0）开始，序号连续递增，以 `generation.complete` 显式结束。`command` 必须是完整命令，不能把半截 JSON 交给编辑器。`append` 的对象路径应从现有文稿读取。二进制图片事件通过 `encodeGenerationEvent` 编码，不直接 `JSON.stringify(Uint8Array)`。

字节下载流 `{ type: 'binary-stream', stream, fileName }` 必须完整下载 ZIP 后解析；它与逐步生成的内容事件流不同。生成中禁止导出；断流、取消或出错会保留候选草稿，接受或丢弃后才能继续。

## 所有独立导入方法

下面是可直接复用的导入工具集合，覆盖新建、File/Blob/ArrayBuffer、带请求配置的 URL、下载流、事件流、导入另一份 PPTX 的页面、图片插入和资源替换。传入 `EditorController` 或编辑器 `ready` 返回的句柄即可。

```ts
<!-- @include: ../../examples/ppt/import-methods.ts -->
```

```ts
import { EditorController } from 'element-ai-vue-ppt'
import { createImportActions } from './import-methods'
const controller = new EditorController()
const imports = createImportActions(controller)
try {
  await imports.url('/slides/report.pptx')
  const output: Blob = await controller.exportFile()
  // 把 output 保存到下载或你的业务存储。
} finally {
  controller.destroy()
}
```

这些方法只处理文档，不读取已挂载 UI 的未提交输入。已有编辑界面优先使用上下文方法。`importSlides` 的路径来自源文件；图片传入 `frame` 后不需要浏览器尺寸解码，省略时使用 `createImageBitmap`。图片/媒体类型仍受当前内核支持范围限制。

## 命令式挂载

适合已有 DOM 容器、微前端或不想在模板中声明编辑器的场景。仍使用 Vue 运行时，需要安装 Vue peer dependency；SSR 时只在客户端生命周期调用。

:::demo PptImperative

```vue
<!-- @include: ../../examples/ppt/imperative.vue -->
```

:::

## 外部控制器与生命周期

外部控制器可以被业务逻辑持有。Provider 不会销毁传入的控制器，由创建方负责 `unsubscribe` 和 `destroy`。不要把同一控制器同时交给多个可编辑主画布。

```vue
<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { EditorController, PptEditor } from 'element-ai-vue-ppt'
import 'element-ai-vue-ppt/style.css'
const controller = new EditorController()
const snapshot = shallowRef(controller.getState())
const unsubscribe = controller.subscribe((state) => {
  snapshot.value = state
})
onBeforeUnmount(() => {
  unsubscribe()
  controller.destroy()
})
</script>
<template>
  <p>文档版本：{{ snapshot.revision }}</p>
  <PptEditor :controller="controller" />
</template>
```

`options` 中协作和转换配置用于控制器创建；更换服务、身份或房间时重建控制器/组件。`source`、`editable` 可响应式更新，界面主题可切换。

## 旧版 PPT 和多人协作配置

这两种能力需要部署自己的服务。下面的 URL、token、房间 ID 由业务系统提供，文档演示不会自动连接任何服务。

```ts
import type { PptEditorOptions } from 'element-ai-vue-ppt'
import { createHttpConversionAdapter } from 'element-ai-vue-ppt/stream'
export function createOptions(token: string, roomId: string): PptEditorOptions {
  return {
    conversion: createHttpConversionAdapter('/api/ppt/convert', {
      headers: { Authorization: `Bearer ${token}` },
    }),
    collaboration: {
      url: 'wss://your-service.example/collaboration',
      roomId,
      token,
      user: { id: 'current-user', name: '当前用户' },
    },
  }
}
// <PptEditor :options="options" />
// 转换适配器配置后，open(file) 可打开旧 PPT；exportFile({ format: 'ppt' }) 可导出旧格式。
```

真实身份和房间权限由服务端校验，客户端 `user` 不是授权依据。已有协作文稿不能被 `source` 覆盖。服务端入口为 `element-ai-vue-ppt/server`，LibreOffice 转换、WebSocket 服务及存储示例见核心包 README / `examples/server.mjs`。当前结构撤销、富文本 CRDT 和远端光标仍有能力限制。

## API 速查

### 完整编辑器 / Provider

| 属性         | 说明                                            | 默认值   |
| ------------ | ----------------------------------------------- | -------- |
| `source`     | `PptSource`：URL、文件、二进制/事件流或新建输入 | 空白文稿 |
| `editable`   | 是否允许人工编辑；生成/加载期间仍会锁定         | `true`   |
| `options`    | `PptEditorOptions`：转换、协作、主题等          | `{}`     |
| `controller` | 外部 `EditorController`，创建者负责销毁         | 内部创建 |

`ElAPpt` 透传 `controller` 等附加属性。`ready(handle)` 返回控制器，`change(state)` 返回 `EditorState`，`error(error)` 通知异常。

实例支持 `open`、`getState`、`execute`、`exportFile`、`undo`、`redo`、`setWorkspace`、`applyGenerationEvent`、`cancelGeneration`、`resolveDraft`。核心 `PptEditor` / Provider 还暴露 `subscribe`、`destroy` 等句柄方法；主库包装组件仅显式暴露前述常用方法。

### 插槽

| 插槽                                             | 用途                             | 参数                                                       |
| ------------------------------------------------ | -------------------------------- | ---------------------------------------------------------- |
| `top` / `toolbar`                                | 替换标题栏 / 工具栏              | `PptEditorContext`                                         |
| `left` / `center` / `right`                      | 替换导航 / 画布 / 属性区域       | `PptEditorContext`                                         |
| `statusbar` / `alerts` / `overlays`              | 替换状态栏 / 警告草稿提示 / 弹层 | `PptEditorContext`                                         |
| `tools`                                          | 扩展默认工具栏                   | `PptEditorContext`                                         |
| `header`                                         | 扩展默认标题栏操作               | `{ editor, state }`，state 为普通 `EditorState`            |
| Provider 的 `default` / `overlays`               | 自由布局 / 自定义弹层            | `PptEditorContext`                                         |
| `PptHeader.actions`                              | 扩展操作                         | `PptEditorContext`                                         |
| `PptToolbar.default`                             | 扩展工具                         | `PptEditorContext`                                         |
| `PptSlideNavigator.item`、`PptSlideItem.default` | 自定义单页内容                   | `{ page, index, active, select }`，page 是普通 `ScenePage` |
| `PptSlideNavigator.header` / `footer`            | 导航前后扩展                     | `PptEditorContext`                                         |
| `PptCanvas.overlay`                              | 叠加标记或工具                   | `PptEditorContext`                                         |

上下文插槽里的 `scene`、`page`、`state`、`writable` 等是 ref/computed，使用 `.value`；Hook 解构出的顶层 ref 在 Vue 模板中会自动解包。`header` 的 state 和导航项插槽的 page 已是普通对象，**不加 `.value`**。

### 组件与依赖

| 组件                                                                | 必需参数                                                                       | 需要 Provider           |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------- |
| `PptHeader` / `PptToolbar`                                          | 无                                                                             | 是                      |
| `PptSlideNavigator` / `PptCanvas` / `PptInspector` / `PptStatusbar` | 无                                                                             | 是                      |
| `PptEditorAlerts` / `PptEditorOverlays`                             | 无                                                                             | 是；Overlays 默认已挂载 |
| `PptSlideItem`                                                      | `slide: ScenePage`、`index: number`（0 开始）                                  | 是                      |
| `PptCanvasObject`                                                   | `object: SceneObject`                                                          | 是                      |
| `PptObjectProperties` / `PptPageProperties`                         | 无，读取当前选区/页面                                                          | 是                      |
| `PptSlideThumbnail`                                                 | `page`、`canvasWidth`、`canvasHeight`、`width`                                 | 否                      |
| `PptObjectView`                                                     | `object: SceneObject`                                                          | 否                      |
| `PptTableInspector`                                                 | `object`、`commit`；可选 `editable`、`revision`、`contentEditing`、`structure` | 否                      |
| `PptAssetInspector`                                                 | `object`、`execute`；可选 `editable`、`replace`                                | 否                      |

### 常用上下文成员

| 成员                                                                          | 用法                                                    |
| ----------------------------------------------------------------------------- | ------------------------------------------------------- |
| `scene` / `pages` / `page` / `object`                                         | 当前文稿、页面列表、页面、选中对象                      |
| `selected` / `pagePart`                                                       | 选中对象 ID / 当前页面部件路径；选页优先 `choose(page)` |
| `writable`                                                                    | 同时考虑只读、生成和演示模式的 UI 编辑开关              |
| `run(command)` / `update(patch)` / `style(style)`                             | 执行 UI 命令 / 改当前对象 / 改文字样式                  |
| `open(source)` / `insertImage(file, options?)` / `replaceAsset(object, file)` | 处理 UI 草稿后导入                                      |
| `enterPresentation()` / `stepPresentation(delta)`                             | 进入演示 / 上下页                                       |
| `zoom` / `scale` / `pan` / `fitCanvas()`                                      | 缩放配置 / 生效缩放 / 平移 / 恢复适应                   |
| `editor`                                                                      | 底层控制器，不包含某个 UI 的预览状态                    |

## 示例数据

本页多个例子共享这个本地文稿工厂；复制示例时一并保存为 `example-data.ts`，或替换成自己的 `source`。它不包含任何测试附件。

```ts
<!-- @include: ../../examples/ppt/example-data.ts -->
```
