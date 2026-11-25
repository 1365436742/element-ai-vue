import {
  h,
  defineComponent,
  ref,
  onMounted,
  onBeforeUnmount,
  type PropType,
} from 'vue'
import type { ScenePage } from '../types.js'
import { SlidePreview } from './scene.js'

import { usePptEditor } from './context.js'
export const PptSlideItem = defineComponent({
  name: 'PptSlideItem',
  props: {
    slide: { type: Object as PropType<ScenePage>, required: true },
    index: { type: Number, required: true },
  },
  setup(props, { slots }) {
    const workspace = usePptEditor()
    const { state, scene, page, choose } = workspace
    const item = ref<HTMLElement>()
    const previewWidth = ref(152)
    let resize: ResizeObserver | undefined
    onMounted(() => {
      resize = new ResizeObserver(([entry]) => {
        // A hidden mobile drawer reports zero; retain its last usable size.
        if (entry && entry.contentRect.width > 0)
          previewWidth.value = entry.contentRect.width
      })
      if (item.value) resize.observe(item.value)
    })
    onBeforeUnmount(() => resize?.disconnect())
    return () => {
      const { slide, index } = props
      return h(
        'button',
        {
          ref: item,
          class: [
            'ppt-slide-item',
            { active: page.value?.part === slide.part },
          ],
          onClick: () => choose(slide),
          'aria-label': `${state.value.workspace === 'master' ? '母版布局' : '幻灯片'} ${index + 1}`,
          'aria-current': page.value?.part === slide.part ? 'page' : undefined,
        },
        slots.default?.({
          page: slide,
          index,
          active: page.value?.part === slide.part,
          select: () => choose(slide),
        }) ?? [
          h(
            'span',
            { class: 'ppt-slide-number' },
            String(index + 1).padStart(2, '0')
          ),
          h(SlidePreview, {
            page: slide,
            canvasWidth: scene.value.width,
            canvasHeight: scene.value.height,
            width: previewWidth.value,
          }),
          h(
            'span',
            { class: 'ppt-slide-caption' },
            slide.name || `幻灯片 ${index + 1}`
          ),
        ]
      )
    }
  },
})
