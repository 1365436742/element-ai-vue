import { h, defineComponent, provide, type SlotsType } from 'vue'
import type { PptEditorContext } from './context.js'
import { pptEditorProps } from './props.js'
import { useWorkspace } from './useWorkspace.js'
import { pptEditorContextKey } from './context.js'
import { PptFileInputs } from './PptFileInputs.js'
import { PptEditorOverlays } from './PptEditorOverlays.js'
export const PptEditorProvider = defineComponent({
  name: 'PptEditorProvider',
  props: pptEditorProps,
  emits: ['ready', 'change', 'error'],
  slots: Object as SlotsType<{
    default: PptEditorContext
    overlays: PptEditorContext
  }>,
  setup(props, { emit, expose, slots }) {
    const workspace = useWorkspace(props, emit)
    provide(pptEditorContextKey, workspace)
    expose(workspace.api)
    return () =>
      h('div', workspace.rootProps(), [
        h(PptFileInputs),
        slots.default?.(workspace),
        slots.overlays ? slots.overlays(workspace) : h(PptEditorOverlays),
      ])
  },
})
