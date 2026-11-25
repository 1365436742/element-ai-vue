import { h, defineComponent, Fragment } from 'vue'

import { icon } from './icons.js'

import { usePptEditor } from './context.js'
export const PptEditorAlerts = defineComponent({
  name: 'PptEditorAlerts',
  setup() {
    const workspace = usePptEditor()
    const { editor, state, textDraft, btn } = workspace
    return () =>
      h(Fragment, null, [
        textDraft.value
          ? h('div', { class: 'ppt-error-banner' }, [
              h('span', '未提交的文字已保留：'),
              h('input', {
                value: textDraft.value,
                readonly: true,
                'aria-label': '未提交文字草稿',
              }),
              btn('关闭', 'close', () => (textDraft.value = '')),
            ])
          : null,
        state.value.generation
          ? h('div', { class: 'ppt-generation-banner', role: 'status' }, [
              icon('spark'),
              h('div', [
                h(
                  'strong',
                  state.value.phase === 'error'
                    ? '生成已中断'
                    : '正在生成演示文稿'
                ),
                h('span', '内容实时呈现，完成后恢复编辑'),
              ]),
              state.value.phase === 'error'
                ? btn('保留草稿', 'check', () => editor.resolveDraft('accept'))
                : btn('停止生成', 'close', () => editor.cancelGeneration()),
              btn('放弃草稿', 'undo', () => editor.resolveDraft('discard')),
            ])
          : null,
        state.value.error && !state.value.generation
          ? h('div', { class: 'ppt-error-banner', role: 'alert' }, [
              icon('warning'),
              state.value.error,
              btn('返回文档', 'arrow', () => editor.resolveDraft('discard')),
            ])
          : null,
      ])
  },
})
