import { PptCanvasObject } from './PptCanvasObject.js'
import { h, defineComponent } from 'vue'

import { paintLayer } from './paint.js'

import { usePptEditor } from './context.js'
export const PptCanvas = defineComponent({
  name: 'PptCanvas',
  setup(_props, { slots }) {
    const workspace = usePptEditor()
    const {
      state,
      selected,
      panel,
      mobile,
      pan,
      container,
      presenting,
      inlineEdit,
      inlineError,
      inlineInput,
      scene,
      pages,
      page,
      scale,
      writable,
      stepPresentation,
      commitText,
      canvasPointerDown,
      canvasPointerMove,
      canvasPointerEnd,
      btn,
    } = workspace
    return () =>
      h(
        'main',
        {
          class: 'ppt-canvas-area',
          ref: container,
          tabindex: 0,
          'aria-label': '幻灯片画布，可双指缩放和平移',
          onPointerdownCapture: canvasPointerDown,
          onPointermoveCapture: canvasPointerMove,
          onPointerupCapture: canvasPointerEnd,
          onPointercancelCapture: canvasPointerEnd,
          onClick: () => {
            panel.value = false
          },
        },
        [
          h('div', { class: 'ppt-canvas-label' }, [
            h(
              'span',
              state.value.workspace === 'master'
                ? 'MASTER WORKSPACE'
                : 'PRESENTATION'
            ),
            h('span', page.value?.name || '自由画布'),
          ]),
          h(
            'div',
            {
              class: 'ppt-stage-boundary',
              style: {
                width: `${scene.value.width * scale.value}px`,
                height: `${scene.value.height * scale.value}px`,
                transform: `translate(calc(-50% + ${pan.value.x}px), calc(-50% + ${pan.value.y}px))`,
              },
            },
            [
              page.value
                ? h(
                    'div',
                    {
                      class: 'ppt-slide ppt-editing-slide',
                      style: {
                        width: `${scene.value.width}px`,
                        height: `${scene.value.height}px`,
                        background: page.value.background,
                        transform: `scale(${scale.value})`,
                      },
                      onPointerdown: (event: PointerEvent) => {
                        if (event.target === event.currentTarget) {
                          selected.value = ''
                          void commitText()
                        }
                      },
                    },
                    [
                      paintLayer(
                        page.value.backgroundPaint,
                        scene.value.width,
                        scene.value.height
                      ),
                      ...page.value.objects.map((o) =>
                        h(PptCanvasObject, {
                          key: o.part + '-' + o.id,
                          object: o,
                        })
                      ),
                      ...((writable.value && page.value.groups) || [])
                        .filter((group) => group.id === selected.value)
                        .map((group) =>
                          h(PptCanvasObject, {
                            key: `group-${group.id}`,
                            object: group,
                          })
                        ),
                    ]
                  )
                : null,
            ]
          ),
          h(
            'div',
            { class: 'ppt-canvas-hint' },
            state.value.workspace === 'master'
              ? '母版对象会继承到关联页面'
              : writable.value
                ? mobile.value
                  ? '双击文字或单元格编辑 · 双指缩放与移动'
                  : '双击文字、单元格或图片编辑 · 空格拖动平移'
                : '只读预览'
          ),
          inlineError.value
            ? h('div', { class: 'ppt-inline-error', role: 'alert' }, [
                inlineError.value,
                btn('返回草稿', 'text', () => inlineInput.value?.focus()),
                btn('取消编辑', 'close', () => {
                  inlineEdit.value = undefined
                  inlineError.value = ''
                }),
              ])
            : null,
          slots.overlay?.(workspace),
          presenting.value
            ? h(
                'nav',
                {
                  class: 'ppt-presentation-controls',
                  'aria-label': '预览翻页',
                },
                [
                  btn(
                    '上一页',
                    'chevron-left',
                    () => stepPresentation(-1),
                    pages.value[0]?.part === page.value?.part
                  ),
                  h(
                    'span',
                    { 'aria-live': 'polite' },
                    `${pages.value.findIndex((p) => p.part === page.value?.part) + 1} / ${pages.value.length}`
                  ),
                  btn(
                    '下一页',
                    'chevron-right',
                    () => stepPresentation(1),
                    pages.value.at(-1)?.part === page.value?.part
                  ),
                  btn('退出预览', 'close', () => {
                    presenting.value = false
                  }),
                ]
              )
            : null,
        ]
      )
  },
})
