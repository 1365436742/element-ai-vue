import { h, defineComponent } from 'vue'
import type { Command, TextStyle } from '../types.js'

import { AssetInspector } from './AssetInspector.js'
import { TableInspector } from './TableInspector.js'
import { icon } from './icons.js'
import { usePptEditor } from './context.js'
export const PptObjectProperties = defineComponent({
  name: 'PptObjectProperties',
  setup() {
    const workspace = usePptEditor()
    const {
      editor,
      state,
      selected,
      inlineEdit,
      scene,
      object,
      writable,
      run,
      update,
      style,
      edit,
      setCell,
      replaceAsset,
      btn,
      tool,
      field,
      colorField,
    } = workspace
    return () => {
      const o = object.value
      if (!o) return null
      return h('div', { class: 'ppt-inspector-body' }, [
        h('div', { class: 'ppt-object-heading' }, [
          icon(
            o.kind === 'text' ? 'text' : o.kind === 'image' ? 'image' : 'square'
          ),
          h('strong', o.name || '未命名对象'),
        ]),
        h('section', { class: 'ppt-property-group' }, [
          h('h4', '位置与尺寸'),
          h('div', { class: 'ppt-field-grid' }, [
            field('X', o.x, (x) => void update({ x })),
            field('Y', o.y, (y) => void update({ y })),
            field('宽度', o.width, (width) => void update({ width }), 1),
            field('高度', o.height, (height) => void update({ height }), 1),
            o.kind === 'group'
              ? null
              : field(
                  '旋转',
                  o.rotation ?? 0,
                  (rotation) => void update({ rotation })
                ),
          ]),
        ]),
        o.kind === 'group'
          ? h(
              'p',
              { class: 'ppt-property-hint' },
              '拖动或缩放整个组合；双击可编辑组合内的文字，Alt + 单击可选择成员。'
            )
          : null,
        ['text', 'shape'].includes(o.kind)
          ? h('section', { class: 'ppt-property-group' }, [
              h('h4', '文字'),
              btn('编辑文字', 'text', () => edit(o), !writable.value),
              h('label', { class: 'ppt-field' }, [
                h('span', '字体'),
                h(
                  'select',
                  {
                    value: o.style?.fontFamily ?? 'Noto Sans SC',
                    disabled: !writable.value,
                    onChange: (e: Event) =>
                      void style({
                        fontFamily: (e.target as HTMLSelectElement).value,
                      }),
                  },
                  [
                    'Noto Sans SC',
                    'PingFang SC',
                    'Microsoft YaHei',
                    'Arial',
                    'Georgia',
                    'Times New Roman',
                  ].map((name) => h('option', { value: name }, name))
                ),
              ]),
              field(
                '字号',
                o.style?.fontSize ?? 24,
                (fontSize) => void style({ fontSize }),
                1,
                400
              ),
              h('div', { class: 'ppt-format-row' }, [
                h(
                  'button',
                  {
                    class: { active: o.style?.bold },
                    disabled: !writable.value,
                    onClick: () => void style({ bold: !o.style?.bold }),
                    'aria-label': '加粗',
                  },
                  h('b', 'B')
                ),
                h(
                  'button',
                  {
                    class: { active: o.style?.italic },
                    disabled: !writable.value,
                    onClick: () => void style({ italic: !o.style?.italic }),
                    'aria-label': '斜体',
                  },
                  h('i', 'I')
                ),
                h(
                  'button',
                  {
                    class: { active: o.style?.underline },
                    disabled: !writable.value,
                    onClick: () =>
                      void style({ underline: !o.style?.underline }),
                    'aria-label': '下划线',
                  },
                  h('u', 'U')
                ),
              ]),
              colorField(
                '文字颜色',
                o.style?.color ?? '#203038',
                (color) => void style({ color })
              ),
              h('label', { class: 'ppt-field' }, [
                h('span', '对齐'),
                h(
                  'select',
                  {
                    value: o.style?.align ?? 'left',
                    disabled: !writable.value,
                    onChange: (e: Event) =>
                      void style({
                        align: (e.target as HTMLSelectElement)
                          .value as TextStyle['align'],
                      }),
                  },
                  [
                    ['left', '左对齐'],
                    ['center', '居中'],
                    ['right', '右对齐'],
                  ].map(([value, label]) => h('option', { value }, label))
                ),
              ]),
            ])
          : null,
        ['image', 'media'].includes(o.kind)
          ? h(AssetInspector, {
              replace: (file: File | Blob) => replaceAsset(o, file),
              key: `${o.part}:${o.id}`,
              object: o,
              editable: writable.value,
              execute: (command: Command) => editor.execute(command),
            })
          : null,
        o.kind === 'table'
          ? h(TableInspector, {
              key: `${o.part}:${o.id}`,
              object: o,
              contentEditing: false,
              editable: writable.value && !inlineEdit.value,
              revision: state.value.revision,
              structure: async (
                axis: 'row' | 'column',
                action: 'insert' | 'delete',
                index: number
              ) => {
                await editor.execute({
                  type: 'table.structure',
                  ref: o,
                  axis,
                  action,
                  index,
                })
              },
              commit: (
                row: number,
                column: number,
                value: string,
                original: string,
                revision?: number
              ) => setCell(o, row, column, value, original, revision),
            })
          : null,
        state.value.workspace === 'master' && ['text', 'shape'].includes(o.kind)
          ? h('section', { class: 'ppt-property-group' }, [
              h('h4', '占位符'),
              h(
                'select',
                {
                  class: 'ppt-select',
                  value: o.placeholder?.split(':')[0] ?? '',
                  disabled: !writable.value,
                  onChange: (e: Event) =>
                    run({
                      type: 'placeholder.set',
                      ref: o,
                      placeholderType: (e.target as HTMLSelectElement).value,
                      index: Number(o.placeholder?.split(':')[1] ?? 0),
                    }),
                },
                [
                  ['', '普通对象'],
                  ['title', '标题'],
                  ['body', '正文'],
                  ['subTitle', '副标题'],
                  ['ftr', '页脚'],
                  ['sldNum', '页码'],
                  ['dt', '日期'],
                  ['pic', '图片'],
                ].map(([value, label]) =>
                  h('option', { value, disabled: !value }, label)
                )
              ),
              o.placeholder
                ? field(
                    '占位符编号',
                    Number(o.placeholder.split(':')[1]),
                    (index) =>
                      void run({
                        type: 'placeholder.set',
                        ref: o,
                        placeholderType: o.placeholder!.split(':')[0]!,
                        index,
                      }),
                    0
                  )
                : null,
            ])
          : null,
        o.kind === 'shape'
          ? h('section', { class: 'ppt-property-group' }, [
              h('h4', '外观'),
              colorField(
                '填充',
                o.fill ?? '#ffffff',
                (fill) => void update({ fill })
              ),
              colorField(
                '描边',
                o.stroke ?? '#ffffff',
                (stroke) => void update({ stroke })
              ),
            ])
          : null,
        h('section', { class: 'ppt-property-group' }, [
          h('h4', '排列'),
          h('div', { class: 'ppt-button-grid' }, [
            tool(
              '置于顶层',
              'layers',
              () =>
                run({
                  type: 'object.reorder',
                  ref: o,
                  direction: 'front',
                }),
              !writable.value
            ),
            tool(
              '置于底层',
              'layers',
              () =>
                run({
                  type: 'object.reorder',
                  ref: o,
                  direction: 'back',
                }),
              !writable.value
            ),
            tool(
              '水平居中',
              'align',
              () => update({ x: (scene.value.width - o.width) / 2 }),
              !writable.value
            ),
            tool(
              '删除对象',
              'trash',
              () => {
                void run({ type: 'object.delete', ref: o })
                selected.value = ''
              },
              !writable.value
            ),
          ]),
        ]),
      ])
    }
  },
})
