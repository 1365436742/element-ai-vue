# 组件组合与独立导入

默认 `<PptEditor>` 仍可直接使用。它现在由独立区域组件组成，所有区域共享一个文档、撤销历史、选区和编辑锁。`ElAPpt` 转发同样的区域插槽。

## 三种自定义层级

1. 默认布局：通过 `PptEditor` 的 `top`、`toolbar`、`left`、`center`、`right`、`statusbar` 插槽替换某一区域；空插槽可隐藏该区域。
2. 自由布局：在 `PptEditorProvider` 内任意排列或省略区域组件；Provider 管理控制器和生命周期，不强制工作区布局。
3. 原子复用：用 `usePptEditor()` 获取状态和操作，搭配单页缩略图、导航项、画布对象或属性分组，编写自己的 UI。

## 区域与原子组件

| 导出                                        | 职责                                                                         |
| ------------------------------------------- | ---------------------------------------------------------------------------- |
| `PptEditorProvider`                         | 共享上下文、编辑锁、快捷键、控制器生命周期、文件选择与弹层                   |
| `PptHeader`                                 | 标题、状态、打开、链接、预览、导出；`actions` 插槽添加按钮                   |
| `PptToolbar`                                | 工作区、撤销重做、内容插入；默认插槽扩展工具                                 |
| `PptSlideNavigator`                         | 左侧页面导航；`item`、`header`、`footer` 插槽                                |
| `PptSlideItem`                              | 单个可点击导航项，接收 `slide` 和 `index`；默认插槽定制内容                  |
| `PptSlideThumbnail`                         | 纯缩略图；接收 `page`、`canvasWidth`、`canvasHeight`、`width`，无需 Provider |
| `PptCanvas`                                 | 画布、缩放、平移、预览翻页；`overlay` 插槽叠加自定义 UI                      |
| `PptCanvasObject`                           | 单个可选择、拖动和编辑的对象；接收 `object`，需 Provider                     |
| `PptObjectView`                             | 单个纯展示对象；接收 `object`，无需 Provider                                 |
| `PptInspector`                              | 右侧属性面板容器                                                             |
| `PptObjectProperties` / `PptPageProperties` | 对象属性 / 页面属性分组，可自行组合                                          |
| `PptTableInspector` / `PptAssetInspector`   | 表格结构与资源精细控制，按 props 接入命令                                    |
| `PptStatusbar`                              | 页码、缩放和移动端抽屉入口                                                   |
| `PptEditorAlerts`                           | 流式生成、错误及未提交草稿提示                                               |
| `PptEditorOverlays`                         | URL/表格对话框与提示；Provider 已默认挂载，无需再添加                        |

除纯展示组件与基于 props 的表格/资源控制外，区域组件必须位于 `PptEditorProvider` 或 `PptEditor` 内。Provider 中同时放一个主画布；单独使用 `PptCanvasObject` 时需自己提供与幻灯片一致的定位、尺寸和缩放容器。

完整 Vue 示例见 [examples/CustomLayout.vue](./examples/CustomLayout.vue)。使用已有控制器时传入 `:controller="controller"`；Provider 卸载不会销毁外部控制器，由创建者调用 `destroy()`。Provider 自建的控制器会在卸载时销毁。

## 替换默认编辑器的区域

```vue
<PptEditor :source="source">
  <template #left="{ pages, page, choose }">
    <aside>
      <button
        v-for="item in pages.value"
        :key="item.part"
        :aria-current="page.value?.part === item.part ? 'page' : undefined"
        @click="choose(item)"
      >{{ item.name }}</button>
    </aside>
  </template>
  <template #right><!-- 隐藏默认属性面板 --></template>
  <template #tools="{ writable, add }">
    <button :disabled="!writable.value" @click="add('text')">插入标题</button>
  </template>
</PptEditor>
```

`top` 替换标题栏，`toolbar` 替换工具栏。已有 `header` 插槽继续表示标题栏内的附加操作，参数仍为 `{ editor, state }`。其余区域插槽和 Provider 默认插槽接收 `PptEditorContext`；其中状态为 Vue ref/computed，在脚本与插槽里使用 `.value`。自定义弹层可使用 `overlays` 插槽替换 Provider 默认弹层；隐藏默认弹层时需自行处理相关按钮。

## 编写自己的工具组件

```ts
import { usePptEditor } from 'element-ai-vue-ppt'

// 在 Provider 的后代组件 setup 中调用。
const { state, scene, page, object, writable, choose, run, open, insertImage } =
  usePptEditor()
// run 会遵守预览/生成锁并处理未提交的单元格草稿。
// open 会提交当前编辑、打开文档并重置页面选择。
// insertImage(file, { frame }) 可绕过默认图片尺寸解码。
```

`editor` 是底层控制器，用于协作/流式协议等高级集成；自定义 UI 普通命令优先用 `run`，因为控制器本身不了解某一个界面的预览状态。`selected`、`pagePart`、`zoom`、`pan`、`panel`、`pagesOpen` 是界面状态。程序化选页优先用 `choose`，它会先处理未提交的编辑。

## 独立导入方法

所有方法从包根和 `element-ai-vue-ppt/import` 导出，导入方法子路径不依赖 Vue。它们接收控制器或满足相同接口的对象，返回 Promise，异常向调用方抛出，不弹对话框、不依赖隐藏 input。

```ts
import { EditorController } from 'element-ai-vue-ppt'
import {
  importPresentation,
  importPresentationFromUrl,
  importPresentationFromFile,
  importPresentationFromStream,
  importPresentationFromEvents,
  importSlides,
  insertImageFromFile,
  replaceObjectResource,
} from 'element-ai-vue-ppt/import'

const controller = new EditorController()
await importPresentationFromFile(controller, file)
// 其他形式按需选择：
// await importPresentationFromUrl(controller, url, { headers })
// await importPresentationFromStream(controller, byteStream, 'demo.pptx')
// await importPresentationFromEvents(controller, events, 'append')
// await importPresentation(controller, source)
// await importSlides(controller, pptxBytes, ['ppt/slides/slide2.xml'])
// await insertImageFromFile(controller, targetPart, imageFile, { frame })
// await replaceObjectResource(controller, objectRef, replacementFile)
```

`importSlides` 的页面路径来自**源文件**，省略时导入全部页面。图片未传 frame 时在浏览器用 `createImageBitmap` 计算尺寸，传 frame 后可在支持 Blob 的非浏览器环境调用。文件/URL/字节流/事件流继续使用相同的 OOXML 导入和校验逻辑；旧版 PPT 仍需配置转换适配器。所有方法遵守控制器的编辑锁；异步图片插入和资源替换会检查读取前后的文档版本。

从已有编辑 UI 调用导入时，建议用上下文 `open` / `insertImage` / `replaceAsset`，以便先处理 UI 草稿；纯导入方法只负责文档，不读取界面草稿。

## 可复制的完整示例

本包携带以下 Vue SFC，可复制到业务项目中使用。示例通过 `example-data.ts` 生成文稿，替换成自己的 `source` 即可接入真实文件：

- [CustomLayout.vue](./examples/CustomLayout.vue)：顶部、工具栏、左侧、画布、右侧和状态栏独立组合；导航 footer、标题 actions 和画布 overlay 定制。
- [CustomTools.vue](./examples/CustomTools.vue)：后代组件使用 `usePptEditor()` 实现业务标题、图片插入和新建入口。
- [CustomToolbarEditor.vue](./examples/CustomToolbarEditor.vue)：将业务工具挂到完整编辑器，并隐藏右侧区域。
- [example-data.ts](./examples/example-data.ts)：标准 OOXML 示例文稿工厂，不包含用户测试文件。

文档站的 PPT 页面包含基础接入、File/URL/ArrayBuffer、区域替换、单页项、单对象交互、纯展示、表格/资源属性、弹层、主题、流式、独立导入、命令式挂载等 **13 个可运行演示**。仓库源码位于 `docs/examples/ppt`；中英文正文位于 `docs/zh/base/ppt.md`、`docs/en/base/ppt.md`。

### 作用域与模板解包

- `PptEditor` 区域插槽和 Provider 插槽里的 `page`、`scene`、`state`、`writable` 是 ref/computed，访问 `.value`。
- `header` 的 `state` 是普通 `EditorState`；导航 `item` 插槽的 `page` 是普通 `ScenePage`，不加 `.value`。
- 在子组件中解构 `usePptEditor()` 得到的顶层 ref，在 Vue 模板中自动解包，脚本中仍使用 `.value`。
- 不要在创建 Provider 的同一个 `setup` 中调用 Hook，应在它的后代组件中调用。
- `run` 把错误交给界面提示，失败可能返回 `undefined`。需要 Promise rejection 的业务回调应显式处理锁和草稿后调用控制器。

### 自定义区域的责任

默认 `PptCanvas` 保留复杂背景、缩放平移、触摸手势、内联编辑及演示翻页。直接使用 `PptCanvasObject` 时，调用方必须提供文稿坐标容器并同步上下文缩放；背景、自动适应和手势由调用方负责。纯 `PptObjectView` 需要自己提供 frame 容器。

自定义左右容器应自行处理窄屏抽屉和 `.is-presenting` 下的隐藏。覆盖 `overlays` 时，需保留或重写链接/表格等对话框；不要在默认 Provider 下重复挂载 `PptEditorOverlays`。

已有组合的数据保存在 `ScenePage.groups`，叶对象继续位于 `objects`。自定义对象画布需单独绘制被选中的组合操作框；`groupIds` 是祖先列表，`childIds` 是直接成员列表。
