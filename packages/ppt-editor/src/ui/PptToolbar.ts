import { h, defineComponent } from 'vue'

import { icon } from './icons.js'

import { usePptEditor } from './context.js'
export const PptToolbar = defineComponent({
  name: 'PptToolbar',
  setup(_props, { slots }) {
    const workspace = usePptEditor()
    const {
      editor,
      state,
      pagePart,
      selected,
      modal,
      imageInput,
      writable,
      fail,
      add,
      tool,
    } = workspace
    return () =>
      h('nav', { class: 'ppt-toolbar', 'aria-label': '编辑工具' }, [
        h('div', { class: 'ppt-workspace-tabs' }, [
          h(
            'button',
            {
              class: { active: state.value.workspace === 'slides' },
              onClick: () => {
                editor.setWorkspace('slides')
                pagePart.value = ''
                selected.value = ''
              },
            },
            '幻灯片'
          ),
          h(
            'button',
            {
              class: { active: state.value.workspace === 'master' },
              onClick: () => {
                editor.setWorkspace('master')
                pagePart.value = ''
                selected.value = ''
              },
            },
            '母版'
          ),
        ]),
        h('span', { class: 'ppt-divider' }),
        tool(
          '撤销',
          'undo',
          () => editor.undo().catch(fail),
          !writable.value || !state.value.canUndo
        ),
        tool(
          '重做',
          'redo',
          () => editor.redo().catch(fail),
          !writable.value || !state.value.canRedo
        ),
        h('span', { class: 'ppt-divider' }),
        tool('文字', 'text', () => add('text'), !writable.value),
        tool('形状', 'square', () => add('shape'), !writable.value),
        tool('圆形', 'square', () => add('shape', 'ellipse'), !writable.value),
        tool('图片', 'image', () => imageInput.value?.click(), !writable.value),
        tool(
          '表格',
          'table',
          () => {
            modal.value = 'table'
          },
          !writable.value
        ),
        slots.default?.(workspace),
        h('div', { class: 'ppt-toolbar-spacer' }),
        h('span', { class: 'ppt-standard-badge' }, [
          icon('check', 13),
          '标准 OOXML',
        ]),
      ])
  },
})
