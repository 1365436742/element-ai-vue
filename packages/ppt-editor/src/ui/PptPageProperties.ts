import { h, defineComponent } from 'vue'

import { icon } from './icons.js'
import { usePptEditor } from './context.js'
export const PptPageProperties = defineComponent({
  name: 'PptPageProperties',
  setup() {
    const workspace = usePptEditor()
    const {
      editor,
      state,
      pagePart,
      selected,
      replacement,
      scene,
      page,
      writable,
      run,
      copyPage,
      deletePage,
      placeholder,
      btn,
      colorField,
    } = workspace
    return () => {
      return h('div', { class: 'ppt-inspector-body' }, [
        h('div', { class: 'ppt-ratio' }, [
          h('div', { class: 'ppt-ratio-preview' }, '16:9'),
          h('div', [
            h('strong', '宽屏演示文稿'),
            h(
              'small',
              `${Math.round(scene.value.width)} × ${Math.round(scene.value.height)} px`
            ),
          ]),
        ]),
        h('section', { class: 'ppt-property-group' }, [
          h('h4', '画布'),
          page.value
            ? h('label', { class: 'ppt-field' }, [
                h('span', '页面名称'),
                h('input', {
                  value: page.value.name,
                  disabled: !writable.value,
                  onChange: (e: Event) =>
                    run({
                      type: 'page.rename',
                      part: page.value!.part,
                      name: (e.target as HTMLInputElement).value,
                    }),
                }),
              ])
            : null,
          page.value
            ? colorField(
                '背景颜色',
                page.value.background,
                (color) =>
                  void run({
                    type: 'page.background',
                    part: page.value!.part,
                    color,
                  })
              )
            : null,
          h(
            'div',
            { class: 'ppt-swatches' },
            [
              '#ffffff',
              '#f7f4ed',
              '#172c35',
              '#173f3b',
              '#e9ecf0',
              '#f2d7c3',
            ].map((color) =>
              h('button', {
                style: { background: color },
                title: color,
                'aria-label': `背景 ${color}`,
                disabled: !writable.value,
                onClick: () =>
                  page.value &&
                  run({
                    type: 'page.background',
                    part: page.value.part,
                    color,
                  }),
              })
            )
          ),
        ]),
        state.value.workspace === 'slides'
          ? h('section', { class: 'ppt-property-group' }, [
              h('h4', '版式'),
              h(
                'select',
                {
                  class: 'ppt-select',
                  value: page.value?.layoutPart,
                  disabled: !writable.value,
                  onChange: (e: Event) =>
                    page.value &&
                    run({
                      type: 'layout.apply',
                      part: page.value.part,
                      layoutPart: (e.target as HTMLSelectElement).value,
                    }),
                },
                scene.value.layouts.map((layout) =>
                  h(
                    'option',
                    { value: layout.part },
                    layout.name || layout.part
                  )
                )
              ),
              btn(
                '重置版式',
                'undo',
                () =>
                  page.value &&
                  run({ type: 'layout.reset', part: page.value.part }),
                !writable.value
              ),
              btn('编辑母版与布局', 'layers', () => {
                editor.setWorkspace('master')
                pagePart.value = ''
                selected.value = ''
              }),
            ])
          : h('section', { class: 'ppt-property-group' }, [
              h('h4', '母版工作区'),
              h(
                'p',
                { class: 'ppt-help' },
                '在母版中添加元素，引用它的页面会同步显示。选择布局可单独编辑该版式。'
              ),
              btn(
                '新增母版',
                'plus',
                async () => {
                  const result = await run({ type: 'master.add' })
                  if (result?.part) pagePart.value = result.part
                },
                !writable.value
              ),
              btn(
                '新增布局',
                'grid',
                async () => {
                  const masterPart =
                    page.value?.masterPart ??
                    scene.value.masters.find((m) => m.part === page.value?.part)
                      ?.part ??
                    scene.value.masters[0]?.part
                  if (masterPart) {
                    const result = await run({
                      type: 'layout.add',
                      masterPart,
                    })
                    if (result?.part) pagePart.value = result.part
                  }
                },
                !writable.value
              ),
              btn('添加占位符', 'text', placeholder, !writable.value),
              btn('复制模板', 'copy', copyPage, !writable.value),
              h('label', { class: 'ppt-field' }, [
                h('span', '删除时迁移至'),
                h(
                  'select',
                  {
                    value: replacement.value,
                    onChange: (e: Event) =>
                      (replacement.value = (
                        e.target as HTMLSelectElement
                      ).value),
                  },
                  [
                    h('option', { value: '' }, '未引用时直接删除'),
                    ...(scene.value.masters.some(
                      (m) => m.part === page.value?.part
                    )
                      ? scene.value.masters
                      : scene.value.layouts
                    )
                      .filter((p) => p.part !== page.value?.part)
                      .map((p) => h('option', { value: p.part }, p.name)),
                  ]
                ),
              ]),
              btn('删除模板', 'trash', deletePage, !writable.value),
              colorField(
                '主题强调色',
                '#e78348',
                (color) =>
                  void run({
                    type: 'theme.update',
                    colors: { accent1: color },
                  })
              ),
            ]),
        h('div', { class: 'ppt-tip' }, [
          icon('pointer', 20),
          h('p', '选择画布上的元素调整属性。双击文字开始编辑。'),
        ]),
        scene.value.diagnostics.length
          ? h('details', { class: 'ppt-diagnostics' }, [
              h('summary', `${scene.value.diagnostics.length} 项兼容性提示`),
              ...scene.value.diagnostics.map((d) => h('p', d.message)),
            ])
          : null,
      ])
    }
  },
})
