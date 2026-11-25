import { PptSlideItem } from './PptSlideItem.js'
import { h, defineComponent } from 'vue'

import { icon } from './icons.js'

import { usePptEditor } from './context.js'
export const PptSlideNavigator = defineComponent({
  name: 'PptSlideNavigator',
  setup(_props, { slots }) {
    const workspace = usePptEditor()
    const {
      state,
      pagePart,
      pagesOpen,
      scene,
      pages,
      page,
      writable,
      run,
      btn,
    } = workspace
    return () =>
      h(
        'aside',
        {
          class: ['ppt-sidebar', { open: pagesOpen.value }],
          'aria-label': '页面导航',
        },
        [
          slots.header?.(workspace),
          h('div', { class: 'ppt-sidebar-heading' }, [
            h(
              'span',
              state.value.workspace === 'master' ? '母版与布局' : '幻灯片'
            ),
            h('span', { class: 'ppt-count' }, String(pages.value.length)),
            btn(
              '关闭导航',
              'close',
              () => (pagesOpen.value = false),
              false,
              'ppt-icon-only ppt-mobile-only'
            ),
          ]),
          h(
            'div',
            { class: 'ppt-slide-list' },
            pages.value.map((slide, index) =>
              h(
                PptSlideItem,
                { key: slide.part, slide, index },
                slots.item ? { default: slots.item } : {}
              )
            )
          ),
          btn(
            '添加幻灯片',
            'plus',
            async () => {
              const result = await run({
                type: 'slide.add',
                after: page.value?.part,
              })
              if (result?.part) pagePart.value = result.part
            },
            !writable.value || state.value.workspace !== 'slides',
            'ppt-add-slide'
          ),
          slots.footer?.(workspace),
          h('div', { class: 'ppt-sidebar-bottom' }, [
            icon('file', 15),
            h(
              'span',
              scene.value.variant === 'strict'
                ? 'OOXML Strict'
                : 'OOXML Transitional'
            ),
          ]),
        ]
      )
  },
})
