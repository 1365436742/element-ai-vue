import { h, defineComponent, Fragment } from 'vue'

import { icon } from './icons.js'

import { usePptEditor } from './context.js'
export const PptEditorOverlays = defineComponent({
  name: 'PptEditorOverlays',
  setup() {
    const workspace = usePptEditor()
    const {
      open,
      modal,
      tableRows,
      tableColumns,
      url,
      toast,
      writable,
      fail,
      addTable,
      btn,
      field,
    } = workspace
    return () =>
      h(Fragment, null, [
        modal.value === 'table'
          ? h('div', { class: 'ppt-dialog-backdrop' }, [
              h(
                'form',
                {
                  class: 'ppt-dialog',
                  role: 'dialog',
                  'aria-modal': 'true',
                  'aria-label': '插入表格',
                  onSubmit: (event: Event) => {
                    event.preventDefault()
                    void addTable()
                  },
                },
                [
                  h('div', { class: 'ppt-panel-heading' }, [
                    h('h3', '插入表格'),
                    btn('关闭', 'close', () => {
                      modal.value = undefined
                    }),
                  ]),
                  h('p', '创建可在 PowerPoint 中继续编辑的标准表格。'),
                  h('div', { class: 'ppt-field-grid' }, [
                    field(
                      '行数',
                      tableRows.value,
                      (value) => {
                        tableRows.value = value
                      },
                      1,
                      100
                    ),
                    field(
                      '列数',
                      tableColumns.value,
                      (value) => {
                        tableColumns.value = value
                      },
                      1,
                      50
                    ),
                  ]),
                  h(
                    'button',
                    {
                      type: 'submit',
                      class: 'ppt-button ppt-button-primary',
                      disabled: !writable.value,
                    },
                    '插入表格'
                  ),
                ]
              ),
            ])
          : null,
        modal.value === 'url'
          ? h(
              'div',
              {
                class: 'ppt-dialog-backdrop',
                onClick: (e: MouseEvent) => {
                  if (e.target === e.currentTarget) modal.value = undefined
                },
              },
              [
                h(
                  'form',
                  {
                    class: 'ppt-dialog',
                    onSubmit: async (e: Event) => {
                      e.preventDefault()
                      if (!url.value.trim()) return
                      modal.value = undefined
                      try {
                        await open(url.value.trim())
                      } catch (error) {
                        fail(error)
                      }
                    },
                  },
                  [
                    h('div', { class: 'ppt-panel-heading' }, [
                      h('h3', '从链接打开'),
                      btn(
                        '关闭',
                        'close',
                        () => (modal.value = undefined),
                        false,
                        'ppt-icon-only'
                      ),
                    ]),
                    h(
                      'p',
                      '输入可访问的 PPTX 或 PPT 文件链接。跨域文件需服务器允许 CORS。'
                    ),
                    h('input', {
                      type: 'url',
                      required: true,
                      placeholder: 'https://example.com/presentation.pptx',
                      value: url.value,
                      onInput: (e: Event) =>
                        (url.value = (e.target as HTMLInputElement).value),
                      'aria-label': '文件链接',
                    }),
                    h(
                      'button',
                      {
                        type: 'submit',
                        class: 'ppt-button ppt-button-primary',
                      },
                      '打开演示文稿'
                    ),
                  ]
                ),
              ]
            )
          : null,
        toast.value
          ? h('div', { class: 'ppt-toast', role: 'status' }, [
              icon('check', 16),
              toast.value,
            ])
          : null,
      ])
  },
})
