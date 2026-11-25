import { PptObjectProperties } from './PptObjectProperties.js'
import { PptPageProperties } from './PptPageProperties.js'
import { h, defineComponent, type VNode } from 'vue'

import { usePptEditor } from './context.js'
export const PptInspector = defineComponent({
  name: 'PptInspector',
  setup() {
    const workspace = usePptEditor()
    const { panel, object, btn } = workspace
    function inspector(): VNode {
      const o = object.value
      return h(
        'aside',
        {
          class: ['ppt-inspector', { open: panel.value }],
          'aria-label': '属性面板',
        },
        [
          h('div', { class: 'ppt-panel-heading' }, [
            h('div', [
              h('span', { class: 'ppt-eyebrow' }, 'DESIGN'),
              h('h3', o ? '对象属性' : '页面设计'),
            ]),
            btn(
              '关闭属性',
              'close',
              () => (panel.value = false),
              false,
              'ppt-mobile-only ppt-icon-only'
            ),
          ]),
          o ? h(PptObjectProperties) : h(PptPageProperties),
        ]
      )
    }
    return inspector
  },
})
