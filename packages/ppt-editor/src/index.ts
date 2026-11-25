import { createApp, h } from 'vue'
import { EditorController } from './controller.js'
import { PptEditor } from './ui/PptEditor.js'
import type { PptEditorOptions, PptEditorHandle } from './types.js'
export { PptEditor, EditorController }
export type * from './types.js'

/** DOM is accessed only when mounting, so importing the package is SSR-safe. */
export function createPptEditor(
  element: HTMLElement,
  options: PptEditorOptions = {}
): PptEditorHandle {
  const controller = new EditorController(options)
  const app = createApp({
    render: () =>
      h(PptEditor, { controller, options, editable: options.editable ?? true }),
  })
  app.mount(element)
  const destroy = controller.destroy.bind(controller)
  controller.destroy = () => {
    app.unmount()
    destroy()
  }
  return controller
}

export { PptEditorProvider } from './ui/PptEditorProvider.js'
export { PptHeader } from './ui/PptHeader.js'
export { PptToolbar } from './ui/PptToolbar.js'
export { PptSlideNavigator } from './ui/PptSlideNavigator.js'
export { PptCanvas } from './ui/PptCanvas.js'
export { PptInspector } from './ui/PptInspector.js'
export { PptStatusbar } from './ui/PptStatusbar.js'
export { PptEditorAlerts } from './ui/PptEditorAlerts.js'
export { PptEditorOverlays } from './ui/PptEditorOverlays.js'
export { usePptEditor } from './ui/context.js'
export type { PptEditorContext } from './ui/context.js'
export {
  SlidePreview as PptSlideThumbnail,
  SceneObjectView as PptObjectView,
} from './ui/scene.js'
export * from './import.js'

export { TableInspector as PptTableInspector } from './ui/TableInspector.js'
export { AssetInspector as PptAssetInspector } from './ui/AssetInspector.js'

export { PptCanvasObject } from './ui/PptCanvasObject.js'
export { PptSlideItem } from './ui/PptSlideItem.js'
export { PptObjectProperties } from './ui/PptObjectProperties.js'
export { PptPageProperties } from './ui/PptPageProperties.js'
