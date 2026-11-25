import { h, defineComponent } from 'vue'

import { usePptEditor } from './context.js'
export const PptStatusbar = defineComponent({
  name: 'PptStatusbar',
  setup() {
    const workspace = usePptEditor()
    const {
      state,
      panel,
      pagesOpen,
      zoom,
      fileInput,
      scene,
      pages,
      page,
      scale,
      writable,
      fitCanvas,
      copyPage,
      deletePage,
      btn,
    } = workspace
    return () =>
      h('footer', { class: 'ppt-statusbar' }, [
        h('div', { class: 'ppt-footer-left' }, [
          btn(
            '打开',
            'upload',
            () => fileInput.value?.click(),
            !writable.value,
            'ppt-mobile-only ppt-icon-only'
          ),
          btn(
            '页面',
            'menu',
            () => (pagesOpen.value = !pagesOpen.value),
            false,
            'ppt-mobile-only'
          ),
          h(
            'span',
            `${pages.value.findIndex((p) => p.part === page.value?.part) + 1} / ${pages.value.length}`
          ),
          h(
            'span',
            { class: 'ppt-footer-muted' },
            state.value.workspace === 'master' ? '母版编辑' : '幻灯片'
          ),
          btn('复制页面', 'copy', copyPage, !writable.value, 'ppt-icon-only'),
          btn(
            '删除页面',
            'trash',
            deletePage,
            !writable.value ||
              (state.value.workspace === 'slides' &&
                scene.value.slides.length < 2),
            'ppt-icon-only'
          ),
        ]),
        h('div', { class: 'ppt-footer-right' }, [
          h('label', { class: 'ppt-zoom' }, [
            h('input', {
              type: 'range',
              min: 10,
              max: 300,
              value: Math.round(scale.value * 100),
              'aria-label': '画布缩放',
              onInput: (e: Event) =>
                (zoom.value =
                  Number((e.target as HTMLInputElement).value) / 100),
            }),
            h(
              'button',
              { onClick: fitCanvas, title: '适应画布' },
              `${Math.round(scale.value * 100)}%`
            ),
          ]),
          btn(
            '属性',
            'settings',
            () => (panel.value = !panel.value),
            false,
            'ppt-mobile-only'
          ),
        ]),
      ])
  },
})
