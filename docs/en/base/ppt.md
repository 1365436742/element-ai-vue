---
aside: false
pageClass: ppt-examples-page
---

# PPT Editor

`ElAPpt` wraps `element-ai-vue-ppt`, an independent Vue editor backed by standard PPTX/OOXML. Use the complete editor, replace individual regions, or compose your own interface from providers, controls and display atoms.

This is a development release. Legacy `.ppt` needs a self-hosted converter. Advanced charts, complete SmartArt layout, rotated groups and rich-text collaboration are not yet fully supported. Every demo below generates its own local document; no private test presentation is bundled or uploaded.

## Choose an integration

| Need                                | Entry point                                             |
| ----------------------------------- | ------------------------------------------------------- |
| Main component library              | `ElAPpt` from `element-ai-vue`                          |
| Independent Vue package             | `PptEditor` from `element-ai-vue-ppt`                   |
| Arrange all editor regions yourself | `PptEditorProvider` with region components              |
| Custom business controls            | `usePptEditor()` inside a descendant component          |
| Display only                        | `PptSlideThumbnail`, `PptObjectView` without a Provider |
| Mount into an existing DOM element  | `createPptEditor(element, options)`                     |
| Import/export without UI            | `EditorController` and `element-ai-vue-ppt/import`      |

Import `element-ai-vue-ppt/style.css` for standalone/on-demand use. The main library's complete stylesheet already includes it. The core package is not published yet; build and pack it locally before using the package imports shown here.

## Basic editor

The `ready` event exposes the controller. Position, size and font-size values use CSS pixels. You may also pass `source="/slides/report.pptx"` directly.

:::demo PptBase

```vue
<!-- @include: ../../examples/ppt/base.vue -->
```

:::

## File, URL, ArrayBuffer, read-only mode and export

The following demo uses custom file and URL controls, toggles editing, and downloads the Blob returned by `exportFile()`. Shared fixture helpers are listed under “Demo document” below.

:::demo PptInputs

```vue
<!-- @include: ../../examples/ppt/inputs.vue -->
```

:::

`editable=false` prevents manual changes while preserving navigation. Built-in presentation mode also disables dragging/editing and includes previous/next/exit controls. Remote files require CORS. Authenticated downloads can use a structured source:

```ts
await editor.open({
  type: 'url',
  url: '/api/presentations/123/file',
  request: { credentials: 'include', headers: { 'X-Workspace': 'team-a' } },
})
```

Keep object-valued `source` in a stable variable to avoid reopening it on unrelated renders.

## Compose top, left, center and right independently

The Provider supplies shared state and lifecycle without forcing a layout. Use `PptHeader` and `PptToolbar` at the top, `PptSlideNavigator` on the left, `PptCanvas` in the center, and `PptInspector` on the right. Keep `ppt-workbench` for the stock layout or supply your own flex/grid container.

Use one main canvas per Provider. File inputs and default overlays are already mounted by the Provider.

:::demo PptLayout

```vue
<!-- @include: ../../examples/ppt/layout.vue -->
```

:::

## Replace regions and customize navigation/properties

This example replaces navigation, canvas decoration, properties and status, while extending the existing header and toolbar. Custom wrappers own their responsive layout and presentation-mode visibility.

:::demo PptSlots

```vue
<!-- @include: ../../examples/ppt/slots.vue -->
```

:::

An empty slot removes a region:

```vue
<PptEditor>
  <template #top />
  <template #left />
  <template #right />
</PptEditor>
```

`top` replaces the header; `header` extends the default header actions. `toolbar` replaces the toolbar; `tools` extends the default toolbar. Replacing the parent region bypasses its extension slot.

## Custom tools with usePptEditor

Call the hook in a **descendant** of the Provider/editor, not in the component that creates that Provider. This component inserts a business title, imports an image and opens a new document:

```vue
<!-- @include: ../../examples/ppt/hook-tools.vue -->
```

:::demo PptTools

```vue
<!-- @include: ../../examples/ppt/tools.vue -->
```

:::

Prefer context `run`, `open`, `insertImage` and `replaceAsset` for UI operations: they handle relevant editing drafts and locks. `run` reports errors through the UI and may return `undefined`; it is not a success guarantee. For callbacks that must reject, handle locks/drafts first and use `editor.execute`.

## Navigation items and property atoms

Reuse `PptSlideItem` selection behavior inside your own container. Place `PptObjectProperties` and `PptPageProperties` in your own tabs, drawers or side panels. The item default slot replaces its number, thumbnail and caption together.

:::demo PptAtoms

```vue
<!-- @include: ../../examples/ppt/atoms.vue -->
```

:::

## Standalone thumbnails and object display

These atoms do not require a Provider. A thumbnail uses the presentation dimensions and requested width. An object view draws local content; its caller supplies size, position and rotation. Display atoms issue no editing commands, though media may still have native playback controls.

:::demo PptReadonly

```vue
<!-- @include: ../../examples/ppt/readonly.vue -->
```

:::

For a full read-only viewer with navigation, use `<PptEditor :editable="false" />` instead.

## Interactive object atom and custom canvas

`PptCanvasObject` provides selection, dragging, resize handles and double-click editing. Its coordinate container must match the context's `scene` and `scale`. This minimal stage supports solid backgrounds and object interactions; it deliberately leaves out fit-to-view, pan, touch gestures and complex backgrounds. Prefer `PptCanvas` with an `overlay` slot for those features.

```vue
<!-- @include: ../../examples/ppt/atomic-stage.vue -->
```

:::demo PptCanvasObject

```vue
<!-- @include: ../../examples/ppt/canvas-object.vue -->
```

:::

`page.objects` contains flattened leaves; `page.groups` preserves group nodes. `groupIds` lists outer-to-inner ancestry and `childIds` lists direct members. A custom canvas should also render the selected group outline, as above.

## Independent table and asset inspectors

These inspectors use props and Promise callbacks; they do not require injection. This adapter binds them to the current selection. Table text stays on the canvas by default; set `contentEditing=true` to enable inspector-based text input.

```vue
<!-- @include: ../../examples/ppt/special-inspector.vue -->
```

:::demo PptInspectors

```vue
<!-- @include: ../../examples/ppt/inspectors.vue -->
```

:::

`commit(row, column, value, original, revision?)` must check conflicts and reject on failure. `structure(axis, action, index)` changes rows/columns; merged-table structure changes remain unsupported. Asset inspectors require `execute(command)` and optionally accept `replace(file)`. Keep `editable` synchronized with actual locks.

## Custom overlays

The `overlays` slot replaces the default overlay layer. This demo replaces only the URL dialog and delegates other states back to `PptEditorOverlays`, keeping table insertion and notifications. If removing all overlays, remove or replace the buttons that open them too. A production dialog should add focus management through your dialog component.

:::demo PptOverlays

```vue
<!-- @include: ../../examples/ppt/overlays.vue -->
```

:::

## Theme and branding

`options.theme` changes the editor shell, not slide colors. Override CSS variables for branding; custom regions need their own dark-mode styles.

:::demo PptTheme

```vue
<!-- @include: ../../examples/ppt/theme.vue -->
```

:::

Available variables: `--ppt-ink`, `--ppt-muted`, `--ppt-accent`, `--ppt-accent-soft`, `--ppt-border`, `--ppt-surface`, `--ppt-canvas`, `--ppt-shadow`.

## Streaming generation

This runnable demo emits local events gradually. Editing is locked until the explicit completion event.

:::demo PptStream

```vue
<!-- @include: ../../examples/ppt/stream.vue -->
```

:::

**PPTX/OOXML is the standard file format; GenerationEvent is this package's application transport, not an Office streaming standard.** NDJSON and SSE can feed the same editor:

```ts
import { readGenerationStream } from 'element-ai-vue-ppt/stream'
const abort = new AbortController()
const response = await fetch('/api/generate', {
  method: 'POST',
  signal: abort.signal,
})
if (!response.ok || !response.body) throw new Error('Generation request failed')
await editor.open({
  type: 'events',
  events: readGenerationStream(response.body, 'ndjson', {
    signal: abort.signal,
  }),
  mode: 'replace',
})
// Replace 'ndjson' with 'sse' for SSE framing.
// abort.abort() cancels the request; resolveDraft('accept' | 'discard') handles retained content.
```

Start with `generation.start` at seq=0, increment sequence numbers consecutively, and finish with `generation.complete`. Each command must be complete. In append mode, derive object paths from the existing scene. Use `encodeGenerationEvent` for binary image fields instead of directly serializing `Uint8Array`.

A `binary-stream` downloads a complete ZIP before parsing; it is not incremental content generation. Generation prevents exporting. EOF, errors or cancellation preserve a candidate draft, which must be accepted or discarded before continuing.

## Every standalone import helper

This complete utility covers new documents, File/Blob/ArrayBuffer, URLs, binary streams, event streams, slide import, image insertion and resource replacement. Pass an `EditorController` or the handle from `ready`.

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
  // Save output to a download or your own storage.
} finally {
  controller.destroy()
}
```

Helpers do not read mounted UI drafts. Prefer context operations when a user is editing. `importSlides` paths belong to the source document. Explicit image frames avoid browser image-size decoding; otherwise `createImageBitmap` is used. Current media/type restrictions still apply.

## Imperative mounting

Vue remains a peer dependency. Mount only in the browser and destroy the handle when leaving the view.

:::demo PptImperative

```vue
<!-- @include: ../../examples/ppt/imperative.vue -->
```

:::

## External controller lifecycle

An external controller is owned by its creator. The Provider does not destroy it on unmount. Unsubscribe listeners and destroy the controller yourself; avoid sharing one controller across multiple editable main canvases.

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
  <p>Revision: {{ snapshot.revision }}</p>
  <PptEditor :controller="controller" />
</template>
```

Collaboration/conversion options configure controller creation. Recreate the controller when changing services, identity or room. Source and editability can update reactively; the shell theme can also change.

## Legacy PPT and collaboration

These integrations need your own backend. The endpoint, token and room below are application values; demos do not connect automatically.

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
      user: { id: 'current-user', name: 'Current user' },
    },
  }
}
// <PptEditor :options="options" />
// With conversion configured, open(file) accepts PPT; exportFile({ format: 'ppt' }) exports it.
```

The server authenticates membership; client `user` is not authorization. Source cannot overwrite an existing room. See the core README and `examples/server.mjs` for the `/server` entry, LibreOffice, persistence and authentication. Collaborative structural undo, rich-text CRDT and remote cursors remain limited.

## API reference

### Editor and Provider props

| Prop         | Meaning                                                        | Default            |
| ------------ | -------------------------------------------------------------- | ------------------ |
| `source`     | URL, file, binary/event stream, or new-document source         | Blank presentation |
| `editable`   | Allows manual edits, still subject to loading/generation locks | `true`             |
| `options`    | Conversion, collaboration, shell theme                         | `{}`               |
| `controller` | External controller owned by caller                            | Internally created |

`ElAPpt` forwards extra attributes including `controller`. Events: `ready(handle)`, `change(EditorState)`, `error(error)`.

Common exposed methods: `open`, `getState`, `execute`, `exportFile`, `undo`, `redo`, `setWorkspace`, `applyGenerationEvent`, `cancelGeneration`, `resolveDraft`. Core editor/Provider also expose handle lifecycle methods such as `subscribe` and `destroy`; the main-library wrapper explicitly exposes only the common methods.

### Slots

| Slot                                                                           | Purpose / scope                                                             |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `top`, `toolbar`, `left`, `center`, `right`, `statusbar`, `alerts`, `overlays` | Replace a region; `PptEditorContext`                                        |
| `tools`                                                                        | Extend default toolbar; context                                             |
| `header`                                                                       | Extend default header actions; `{ editor, state }` with plain `EditorState` |
| Provider `default`, `overlays`                                                 | Free layout / overlays; context                                             |
| `PptHeader.actions`                                                            | Header action extension; context                                            |
| `PptToolbar.default`                                                           | Tools; context                                                              |
| `PptSlideNavigator.item`, `PptSlideItem.default`                               | `{ page, index, active, select }` with plain `ScenePage`                    |
| `PptSlideNavigator.header`, `footer`                                           | Navigation extensions; context                                              |
| `PptCanvas.overlay`                                                            | Canvas decoration; context                                                  |

Context slot refs/computeds require `.value`. Top-level refs destructured from the hook unwrap automatically in Vue templates. Header `state` and navigation-item `page` are already plain objects and must not use `.value`.

### Components

| Component                                                        | Required input                                                                     | Provider required |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------- |
| `PptHeader`, `PptToolbar`                                        | None                                                                               | Yes               |
| `PptSlideNavigator`, `PptCanvas`, `PptInspector`, `PptStatusbar` | None                                                                               | Yes               |
| `PptEditorAlerts`, `PptEditorOverlays`                           | None; overlays are already mounted by default                                      | Yes               |
| `PptSlideItem`                                                   | `slide: ScenePage`, zero-based `index`                                             | Yes               |
| `PptCanvasObject`                                                | `object: SceneObject`                                                              | Yes               |
| `PptObjectProperties`, `PptPageProperties`                       | Current selection/page via context                                                 | Yes               |
| `PptSlideThumbnail`                                              | `page`, `canvasWidth`, `canvasHeight`, `width`                                     | No                |
| `PptObjectView`                                                  | `object`                                                                           | No                |
| `PptTableInspector`                                              | `object`, `commit`; optional `editable`, `revision`, `contentEditing`, `structure` | No                |
| `PptAssetInspector`                                              | `object`, `execute`; optional `editable`, `replace`                                | No                |

### Common context fields

| Fields                                  | Use                                                              |
| --------------------------------------- | ---------------------------------------------------------------- |
| `scene`, `pages`, `page`, `object`      | Presentation, pages, active page and selected object             |
| `selected`, `pagePart`, `choose(page)`  | Selection/page identity; prefer choose for navigation            |
| `writable`                              | Includes UI presentation mode and controller edit locks          |
| `run`, `update`, `style`                | Commands, selected-object patches, text styling                  |
| `open`, `insertImage`, `replaceAsset`   | Import operations that handle UI drafts                          |
| `enterPresentation`, `stepPresentation` | Presentation controls                                            |
| `zoom`, `scale`, `pan`, `fitCanvas`     | Zoom configuration/effective scale, pan and reset                |
| `editor`                                | Underlying controller; unaware of a particular UI's preview mode |

## Demo document

Copy this helper as `example-data.ts` with the examples, or replace it with your own source:

```ts
<!-- @include: ../../examples/ppt/example-data.ts -->
```
