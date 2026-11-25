import { h, defineComponent } from 'vue'

import { usePptEditor } from './context.js'
export const PptHeader = defineComponent({
  name: 'PptHeader',
  setup(_props, { slots }) {
    const workspace = usePptEditor()
    const { state, modal, fileInput, scene, enterPresentation, download, btn } =
      workspace
    return () =>
      h('header', { class: 'ppt-header' }, [
        h('div', { class: 'ppt-brand' }, [
          h('div', { class: 'ppt-brand-mark' }, 'P'),
          h('div', [
            h(
              'div',
              { class: 'ppt-document-title' },
              scene.value.title === 'Untitled'
                ? '未命名演示文稿'
                : scene.value.title
            ),
            h('div', { class: 'ppt-document-meta' }, [
              h('span', {
                class: [
                  'ppt-status-dot',
                  { busy: state.value.phase !== 'ready' },
                ],
              }),
              state.value.phase === 'generating'
                ? '正在生成 · 编辑已锁定'
                : state.value.phase === 'loading'
                  ? '正在打开文件'
                  : state.value.phase === 'error'
                    ? '需要处理'
                    : state.value.connection === 'connected'
                      ? `${state.value.peers?.length ?? 1} 人在线`
                      : state.value.connection
                        ? '协作连接中'
                        : '本地编辑',
              h('span', { class: 'ppt-meta-divider' }, '/'),
              'PPTX',
            ]),
          ]),
        ]),
        h('div', { class: 'ppt-header-actions' }, [
          slots.actions?.(workspace) ?? slots.default?.(workspace),
          btn(
            '打开',
            'upload',
            () => fileInput.value?.click(),
            state.value.phase === 'generating',
            'ppt-desktop-only'
          ),
          btn(
            '链接',
            'link',
            () => (modal.value = 'url'),
            state.value.phase === 'generating',
            'ppt-desktop-only ppt-icon-only'
          ),
          btn(
            '预览',
            'play',
            () => enterPresentation(),
            false,
            'ppt-preview-button'
          ),
          btn(
            '导出 PPTX',
            'download',
            download,
            state.value.phase !== 'ready',
            'ppt-button-primary'
          ),
        ]),
      ])
  },
})
