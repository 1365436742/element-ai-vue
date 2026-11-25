import { h, defineComponent, type PropType } from 'vue'
import type { SceneObject } from '../types.js'
import { SceneObjectView, objectPosition } from './scene.js'

import { usePptEditor } from './context.js'
export const PptCanvasObject = defineComponent({
  name: 'PptCanvasObject',
  props: { object: { type: Object as PropType<SceneObject>, required: true } },
  setup(props) {
    const workspace = usePptEditor()
    const {
      selected,
      page,
      editingId,
      draftFrame,
      presenting,
      inlineEdit,
      scale,
      writable,
      editCanvas,
      replaceResource,
      textEditor,
      canvasEditor,
      pointerDown,
      pointerMove,
      pointerUp,
      pointerCancel,
    } = workspace
    return () => {
      const o = props.object
      const active = selected.value === o.id && !o.inherited
      const draft = draftFrame.value
      let display = draft?.id === o.id ? { ...o, ...draft } : o
      if (draft && o.groupIds?.includes(draft.id)) {
        const group = page.value?.groups?.find((g) => g.id === draft.id)
        if (group) {
          const sx = group.width ? draft.width / group.width : 1
          const sy = group.height ? draft.height / group.height : 1
          display = {
            ...o,
            x: draft.x + (o.x - group.x) * sx,
            y: draft.y + (o.y - group.y) * sy,
            width: o.width * sx,
            height: o.height * sy,
          }
        }
      }
      return h(
        'div',
        {
          key: `${o.part}-${o.id}`,
          class: [
            'ppt-object',
            { 'ppt-group-selection': o.kind === 'group' },
            {
              'is-selected': active,
              'is-inherited': o.inherited,
              'is-editable': writable.value && !o.inherited,
            },
          ],
          'data-ppt-object-id': o.id,
          style: objectPosition(display),
          onPointerdown: (event: PointerEvent) => pointerDown(event, o),
          onPointermove: pointerMove,
          onPointerup: pointerUp,
          onPointercancel: pointerCancel,
          onDblclick: (event: MouseEvent) => void editCanvas(event, o),
        },
        [
          o.kind === 'group'
            ? null
            : h(SceneObjectView, {
                object: o,
                editor:
                  editingId.value === o.id
                    ? {
                        kind: 'text',
                        content: textEditor(),
                      }
                    : canvasEditor(o),
              }),
          o.kind === 'media' && writable.value && !presenting.value
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'ppt-media-select',
                  'aria-label': `选择媒体 ${o.name}`,
                  onPointerdown: (event: PointerEvent) =>
                    event.stopPropagation(),
                  onClick: () => {
                    selected.value = o.id
                    replaceResource(o)
                  },
                },
                '替换媒体'
              )
            : null,
          active &&
          writable.value &&
          !editingId.value &&
          inlineEdit.value?.object.id !== o.id
            ? h(
                'div',
                {
                  class: 'ppt-selection-outline',
                  style: {
                    '--selection-width': `${1 / scale.value}px`,
                  },
                },
                [
                  h(
                    'span',
                    {
                      class: 'ppt-selection-label',
                      style: {
                        transform: `scale(${1 / scale.value})`,
                        transformOrigin: 'bottom left',
                      },
                    },
                    o.name || o.kind
                  ),
                  h('button', {
                    class: 'ppt-resize-handle',
                    style: {
                      transform: `scale(${1 / scale.value})`,
                    },
                    'aria-label': '调整对象尺寸',
                    onPointerdown: (e: PointerEvent) => pointerDown(e, o, true),
                    onPointermove: pointerMove,
                    onPointerup: pointerUp,
                    onPointercancel: pointerCancel,
                  }),
                ]
              )
            : null,
        ]
      )
    }
  },
})
