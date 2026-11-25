import { defineComponent, h, type SlotsType } from 'vue'
import type { PptEditorContext } from './context.js'
import { pptEditorProps } from './props.js'
import { PptEditorProvider } from './PptEditorProvider.js'
import { PptHeader } from './PptHeader.js'
import { PptToolbar } from './PptToolbar.js'
import { PptSlideNavigator } from './PptSlideNavigator.js'
import { PptCanvas } from './PptCanvas.js'
import { PptInspector } from './PptInspector.js'
import { PptStatusbar } from './PptStatusbar.js'
import { PptEditorAlerts } from './PptEditorAlerts.js'
/** Default layout; each region can also be composed under PptEditorProvider. */
export const PptEditor = defineComponent({
  name: 'PptEditor',
  inheritAttrs: false,
  props: pptEditorProps,
  emits: ['ready', 'change', 'error'],
  slots: Object as SlotsType<{
    top: PptEditorContext
    toolbar: PptEditorContext
    tools: PptEditorContext
    alerts: PptEditorContext
    left: PptEditorContext
    center: PptEditorContext
    right: PptEditorContext
    statusbar: PptEditorContext
    overlays: PptEditorContext
    header: {
      editor: PptEditorContext['editor']
      state: PptEditorContext['state']['value']
    }
  }>,
  setup(props, { emit, expose, slots, attrs }) {
    const publicApi = {} as PptEditorContext['api']
    expose(publicApi)
    return () =>
      h(
        PptEditorProvider,
        {
          ...attrs,
          ...props,
          onReady: (v: unknown) => emit('ready', v),
          onChange: (v: unknown) => emit('change', v),
          onError: (v: unknown) => emit('error', v),
        },
        {
          default: (workspace: PptEditorContext) => {
            Object.assign(publicApi, workspace.api)
            return [
              slots.top
                ? slots.top(workspace)
                : h(PptHeader, null, {
                    actions: () =>
                      slots.header?.({
                        editor: workspace.editor,
                        state: workspace.state.value,
                      }),
                  }),
              slots.toolbar
                ? slots.toolbar(workspace)
                : h(PptToolbar, null, {
                    default: () => slots.tools?.(workspace),
                  }),
              slots.alerts ? slots.alerts(workspace) : h(PptEditorAlerts),
              h('div', { class: 'ppt-workbench' }, [
                slots.left ? slots.left(workspace) : h(PptSlideNavigator),
                slots.center ? slots.center(workspace) : h(PptCanvas),
                slots.right ? slots.right(workspace) : h(PptInspector),
              ]),
              slots.statusbar ? slots.statusbar(workspace) : h(PptStatusbar),
            ]
          },
          ...(slots.overlays ? { overlays: slots.overlays } : {}),
        }
      )
  },
})
